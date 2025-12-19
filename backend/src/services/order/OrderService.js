const Order = require("../../models/Order");
const Counter = require("../../models/Counter");
const mongoose = require("mongoose");
const { Parser } = require("json2csv");
const ExcelJS = require("exceljs");

class OrderService {
  async getAllOrders(filters = {}) {
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 10;
    const skip = (page - 1) * limit;
    const query = {};

    if (!filters.includeDeleted) query.isDeleted = false;
    if (filters.status) query.status = filters.status;
    if (filters.paymentStatus) query["payment.status"] = filters.paymentStatus;
    if (filters.userId && mongoose.Types.ObjectId.isValid(filters.userId))
      query.user = filters.userId;
    if (filters.search) {
      const regex = new RegExp(filters.search, "i");
      query.$or = [
        { recipientName: regex },
        { orderId: regex },
        { "user.name": regex },
        { "user.email": regex },
      ];
    }
    if (filters.startDate || filters.endDate) {
      query.createdAt = {};
      if (filters.startDate) query.createdAt.$gte = new Date(filters.startDate);
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setDate(end.getDate() + 1);
        query.createdAt.$lt = end;
      }
    }

    const [orders, totalItems] = await Promise.all([
      Order.find(query)
        .skip(skip)
        .limit(limit)
        .populate({
          path: "user",
          select: "name email phone code",
          match: { isDeleted: false },
        })
        .populate({
          path: "deletedBy",
          select: "name email role",
          match: { isDeleted: false },
        })
        .populate({
          path: "createdByAdmin",
          select: "name email role",
          match: { isDeleted: false },
        })
        .sort({ createdAt: -1 })
        .lean(),
      Order.countDocuments(query),
    ]);

    return {
      orders: Array.isArray(orders) ? orders : [],
      pagination: {
        page,
        limit,
        totalPages: Math.max(1, Math.ceil((totalItems || 0) / limit)),
        totalItems: totalItems || 0,
      },
    };
  }

  async exportOrders(filters = {}, format = 'csv') {
    const query = {};
    if (!filters.includeDeleted) query.isDeleted = false;
    if (filters.status) query.status = filters.status;
    if (filters.paymentStatus) query["payment.status"] = filters.paymentStatus;
    if (filters.search) {
      const regex = new RegExp(filters.search, "i");
      query.$or = [{ recipientName: regex }, { orderId: regex }];
    }
    if (filters.startDate || filters.endDate) {
      query.createdAt = {};
      if (filters.startDate) query.createdAt.$gte = new Date(filters.startDate);
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setDate(end.getDate() + 1);
        query.createdAt.$lt = end;
      }
    }

    const orders = await Order.find(query)
      .populate("user", "name email phone")
      .sort({ createdAt: -1 })
      .lean();

    if (!orders || orders.length === 0) return format === 'xlsx' ? null : "";

    const dataToExport = orders.map((o) => ({
      orderId: o.orderId || o._id,
      customer: o.recipientName || o.user?.name || "N/A",
      email: o.user?.email || "N/A",
      phone: o.recipientPhone || "N/A",
      total: o.finalAmount || 0,
      status: o.status,
      paymentStatus: o.payment?.status,
      paymentMethod: o.paymentMethod,
      address: o.shippingAddress?.address || "",
      createdAt: o.createdAt
        ? new Date(o.createdAt).toLocaleString("vi-VN")
        : "",
    }));

    if (format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Danh sách đơn hàng');

      // Define columns (headers will be initially at Row 1)
      worksheet.columns = [
        { header: 'Mã ĐH', key: 'orderId', width: 15 },
        { header: 'Khách hàng', key: 'customer', width: 25 },
        { header: 'Email', key: 'email', width: 25 },
        { header: 'SĐT', key: 'phone', width: 15 },
        { header: 'Tổng tiền', key: 'total', width: 15 },
        { header: 'Trạng thái', key: 'status', width: 15 },
        { header: 'TT Thanh toán', key: 'paymentStatus', width: 15 },
        { header: 'PT Thanh toán', key: 'paymentMethod', width: 15 },
        { header: 'Địa chỉ', key: 'address', width: 30 },
        { header: 'Ngày tạo', key: 'createdAt', width: 20 },
      ];

      // Insert Title Row at the top (shifts headers to Row 2)
      worksheet.insertRow(1, ['DANH SÁCH ĐƠN HÀNG']);

      // Merge Title Cells
      worksheet.mergeCells('A1:J1');

      // Style Title
      const titleCell = worksheet.getCell('A1');
      titleCell.font = { name: 'Arial', family: 4, size: 16, bold: true };
      titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

      // Style Header Row (now Row 2)
      const headerRow = worksheet.getRow(2);
      headerRow.font = { bold: true };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

      // Add Data Rows
      worksheet.addRows(dataToExport);

      // Return buffer
      return await workbook.xlsx.writeBuffer();
    }

    const fields = Object.keys(dataToExport[0]);
    const parser = new Parser({ fields, delimiter: ";", withBOM: true }); // Enable BOM for Excel CSV support
    return parser.parse(dataToExport);
  }


  async updateOrderStatusByAdmin(orderId, updateData = {}, adminId = null) {
    if (!mongoose.Types.ObjectId.isValid(orderId))
      throw new Error("Mã đơn hàng không hợp lệ");
    const current = await Order.findById(orderId).lean();
    if (!current) throw new Error("Không tìm thấy đơn hàng");
    if (current.isDeleted)
      throw new Error("Không thể cập nhật đơn hàng đã bị xóa");

    if (
      updateData.status === "SHIPPED" &&
      current.payment?.status !== "SUCCESS" &&
      current.paymentMethod !== "cod"
    ) {
      throw new Error(
        "Không thể vận chuyển đơn hàng chưa thanh toán (trừ COD)."
      );
    }

    const setFields = {};
    const pushLogs = [];

    if (updateData.status && updateData.status !== current.status) {
      setFields.status = updateData.status;
      pushLogs.push({
        actor: adminId || null,
        field: "status",
        from: current.status,
        to: updateData.status,
        note: "Admin cập nhật trạng thái",
        createdAt: new Date(),
      });
    }

    if (
      updateData.payment?.status &&
      updateData.payment.status !== current.payment?.status
    ) {
      setFields["payment.status"] = updateData.payment.status;
      if (updateData.payment.status === "SUCCESS" && !current.payment?.paidAt)
        setFields["payment.paidAt"] = new Date();
      pushLogs.push({
        actor: adminId || null,
        field: "payment.status",
        from: current.payment?.status,
        to: updateData.payment.status,
        note: "Admin cập nhật thanh toán",
        createdAt: new Date(),
      });
      if (!setFields.status)
        setFields.status =
          updateData.payment.status === "SUCCESS" ? "PAID" : current.status;
    }

    if (updateData.payment?.transactionId) {
      setFields["payment.transactionId"] = updateData.payment.transactionId;
      pushLogs.push({
        actor: adminId || null,
        field: "payment.transactionId",
        from: current.payment?.transactionId || null,
        to: updateData.payment.transactionId,
        note: "Thêm transactionId",
        createdAt: new Date(),
      });
    }

    setFields.lastUpdatedBy = adminId || null;

    const updateQuery = {};
    if (Object.keys(setFields).length) updateQuery.$set = setFields;
    if (pushLogs.length) updateQuery.$push = { logs: { $each: pushLogs } };

    if (Object.keys(updateQuery).length === 0)
      return await Order.findById(orderId);

    const updated = await Order.findByIdAndUpdate(orderId, updateQuery, {
      new: true,
    });
    if (!updated) throw new Error("Cập nhật thất bại");
    return updated;
  }

  async batchUpdateOrdersByAdmin(orderIds, updateData = {}, adminId = null) {
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      throw new Error("Danh sách mã đơn hàng không hợp lệ");
    }

    const results = {
      success: [],
      failed: []
    };

    for (const orderId of orderIds) {
      try {
        await this.updateOrderStatusByAdmin(orderId, updateData, adminId);
        results.success.push(orderId);
      } catch (err) {
        results.failed.push({ orderId, reason: err.message });
      }
    }

    return results;
  }

  async deleteOrderByAdmin(orderId, adminId, reason = "") {
    if (!mongoose.Types.ObjectId.isValid(orderId))
      throw new Error("Mã đơn hàng không hợp lệ");
    const order = await Order.findById(orderId);
    if (!order) throw new Error("Không tìm thấy đơn hàng");
    if (order.isDeleted) throw new Error("Đơn hàng đã bị xóa");

    const canDelete = this.checkDeleteConditions(order);
    if (!canDelete.allowed)
      throw new Error(`Không thể xóa đơn hàng: ${canDelete.reason}`);
    await order.softDelete(adminId, reason);
    return {
      success: true,
      message: "Đã xóa đơn hàng",
      data: { orderId, displayId: order.orderId, deletedAt: order.deletedAt },
    };
  }

  async restoreOrder(orderId, adminId, notes = "") {
    if (!mongoose.Types.ObjectId.isValid(orderId))
      throw new Error("Mã đơn hàng không hợp lệ");
    const order = await Order.findById(orderId);
    if (!order) throw new Error("Không tìm thấy đơn hàng");
    if (!order.isDeleted) throw new Error("Đơn hàng chưa bị xóa");
    await order.restore(adminId, notes);
    return { success: true, message: "Đã khôi phục đơn hàng", data: order };
  }


  async generateOrderId() {
    // Atomic increment
    let counter = await Counter.findById('orderId');

    // If counter missing, initialize it clearly from existing orders
    if (!counter) {
      const latestOrder = await Order.findOne({ orderId: { $regex: /^DH\d+$/ } }).sort({ orderId: -1 });
      let currentMax = 0;
      if (latestOrder && latestOrder.orderId) {
        currentMax = parseInt(latestOrder.orderId.replace('DH', ''), 10);
      }

      counter = await Counter.create({ _id: 'orderId', seq: currentMax });
    }

    // Now increment safely
    counter = await Counter.findOneAndUpdate(
      { _id: 'orderId' },
      { $inc: { seq: 1 } },
      { new: true }
    );

    // Format: DH000001
    return "DH" + counter.seq.toString().padStart(6, "0");
  }

  async createOrder(orderData, userId) {
    if (!orderData.items || orderData.items.length === 0)
      throw new Error("Đơn hàng không có sản phẩm.");
    if (
      orderData.totalAmount === undefined ||
      orderData.finalAmount === undefined
    )
      throw new Error("Thiếu thông tin tổng tiền.");

    // Use atomic counter instead of countDocuments
    const customOrderId = await this.generateOrderId();

    const newOrder = new Order({
      ...orderData,
      user: userId,
      orderId: customOrderId,
      isDeleted: false,
    });
    const saved = await newOrder.save();
    return saved;
  }

  async createOrderByAdmin(orderData, adminId) {
    if (!orderData.recipientName || !orderData.recipientName.trim())
      throw new Error("Tên người nhận là bắt buộc");
    if (!orderData.finalAmount || orderData.finalAmount <= 0)
      throw new Error("Tổng tiền phải lớn hơn 0");

    // Use atomic counter instead of countDocuments
    const customOrderId = await this.generateOrderId();

    const newOrder = new Order({
      orderId: customOrderId,
      recipientName: orderData.recipientName.trim(),
      recipientPhone: orderData.recipientPhone || "",
      recipientEmail: orderData.recipientEmail || "",
      shippingAddress: orderData.shippingAddress || { address: "" },
      finalAmount: orderData.finalAmount,
      totalAmount: orderData.totalAmount || orderData.finalAmount,
      shippingFee: orderData.shippingFee || 0,
      items: orderData.items || [],
      status: orderData.status || "PENDING_PAYMENT",
      payment: {
        status: orderData.payment?.status || "PENDING",
        method: orderData.payment?.method || "transfer",
      },
      paymentMethod: orderData.paymentMethod || "transfer",
      note: orderData.note || "",
      createdByAdmin: adminId,
      adminNotes: orderData.adminNotes || "Đơn hàng được tạo bởi Admin",
      isDeleted: false,
    });
    if (orderData.userId && mongoose.Types.ObjectId.isValid(orderData.userId))
      newOrder.user = orderData.userId;
    const saved = await newOrder.save();
    saved.logs = saved.logs || [];
    saved.logs.push({
      actor: adminId || null,
      field: "createdByAdmin",
      from: null,
      to: adminId,
      note: "Đơn hàng được tạo bởi Admin",
      createdAt: new Date(),
    });
    await saved.save();
    return saved;
  }

  checkDeleteConditions(order) {
    const reasons = [];
    const details = {
      status: order.status,
      paymentStatus: order.payment?.status,
      ageInDays: 0,
    };
    if (order.createdAt)
      details.ageInDays = Math.floor(
        (new Date() - new Date(order.createdAt)) / (1000 * 60 * 60 * 24)
      );
    if (order.status === "DELIVERED")
      reasons.push("Đơn hàng đã được giao thành công");
    if (order.status === "SHIPPED") reasons.push("Đơn hàng đang vận chuyển");
    if (order.payment?.status === "SUCCESS")
      reasons.push("Đơn hàng đã thanh toán (cần hoàn tiền trước)");
    return {
      allowed: reasons.length === 0,
      reason: reasons.join(", "),
      details,
    };
  }

  getDateRangeFilter(timeRange) {
    const now = new Date();
    let startDate = new Date();
    switch (timeRange) {
      case "today":
        startDate.setHours(0, 0, 0, 0);
        break;
      case "week":
        startDate.setDate(now.getDate() - 7);
        break;
      case "month":
        startDate.setMonth(now.getMonth() - 1);
        break;
      case "year":
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        return null;
    }
    return { $gte: startDate, $lte: now };
  }

  async getOrderStats(timeRange, includeDeleted = false) {
    const matchStage = {};
    if (!includeDeleted) matchStage.isDeleted = false;
    if (timeRange) {
      const dateFilter = this.getDateRangeFilter(timeRange);
      if (dateFilter) matchStage.createdAt = dateFilter;
    }

    const statusAgg = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalAmount: { $sum: "$finalAmount" },
        },
      },
      { $project: { _id: 0, status: "$_id", count: 1, totalAmount: 1 } },
    ]);

    const paymentAgg = await Order.aggregate([
      { $match: matchStage },
      { $group: { _id: "$payment.status", count: { $sum: 1 } } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]);

    const stats = {
      totalOrders: 0,
      totalRevenue: 0,
      statusCounts: {},
      statusRevenue: {},
      paymentCounts: {},
    };
    let totalOrders = 0;
    let totalRevenue = 0;

    statusAgg.forEach((item) => {
      stats.statusCounts[item.status] = item.count || 0;
      stats.statusRevenue[item.status] = item.totalAmount || 0;
      totalOrders += item.count || 0;
      totalRevenue += item.totalAmount || 0;
    });

    paymentAgg.forEach((item) => {
      stats.paymentCounts[item.status] = item.count || 0;
    });

    stats.totalOrders = totalOrders;
    stats.totalRevenue = totalRevenue;

    if (includeDeleted) {
      const deleted = await Order.aggregate([
        { $match: { isDeleted: true } },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            totalAmount: { $sum: "$finalAmount" },
          },
        },
      ]);
      stats.deletedOrders = deleted[0]?.count || 0;
      stats.deletedRevenue = deleted[0]?.totalAmount || 0;
    }

    return stats;
  }

  async getOrderById(orderId, userId) {
    if (!mongoose.Types.ObjectId.isValid(orderId))
      throw new Error("Mã đơn hàng không hợp lệ");
    const order = await Order.findOne({
      _id: orderId,
      user: userId,
      isDeleted: false,
    }).populate([
      { path: "user", select: "name email phone" },
      { path: "createdByAdmin", select: "name email" },
    ]);
    if (!order)
      throw new Error(
        "Không tìm thấy đơn hàng hoặc bạn không có quyền truy cập."
      );
    return order;
  }

  async getOrdersByUser(userId, filters = {}) {
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 10;
    const skip = (page - 1) * limit;
    const query = { user: userId, isDeleted: false };
    const [orders, totalItems] = await Promise.all([
      Order.find(query).skip(skip).limit(limit).sort({ createdAt: -1 }),
      Order.countDocuments(query),
    ]);
    return {
      orders,
      pagination: {
        page,
        limit,
        totalPages: Math.max(1, Math.ceil((totalItems || 0) / limit)),
        totalItems: totalItems || 0,
      },
    };
  }

  async cancelOrder(orderId, userId, reason) {
    if (!mongoose.Types.ObjectId.isValid(orderId))
      throw new Error("Mã đơn hàng không hợp lệ");
    const order = await Order.findOneAndUpdate(
      {
        _id: orderId,
        user: userId,
        status: { $in: ["PENDING_PAYMENT", "PAID", "PROCESSING"] },
        isDeleted: false,
      },
      {
        $set: {
          status: "CANCELLED",
          cancelReason: reason || "Người dùng tự hủy.",
          cancelledAt: new Date(),
        },
        $push: {
          logs: {
            actor: userId || null,
            field: "status",
            from: undefined,
            to: "CANCELLED",
            note: `User hủy đơn: ${reason}`,
            createdAt: new Date(),
          },
        },
      },
      { new: true }
    );
    if (!order)
      throw new Error(
        "Đơn hàng không tồn tại, không thuộc về bạn, hoặc không thể hủy ở trạng thái hiện tại."
      );
    return order;
  }

  async updatePaymentStatus(orderId, status, paymentData = {}) {
    if (!mongoose.Types.ObjectId.isValid(orderId)) return false;
    const current = await Order.findById(orderId).lean();
    if (!current) return false;
    if (current.isDeleted) return false;
    if (status === current.payment?.status) return current;
    const setFields = { "payment.status": status };
    if (paymentData.transactionId)
      setFields["payment.transactionId"] = paymentData.transactionId;
    if (status === "SUCCESS") {
      setFields["payment.paidAt"] = new Date();
      setFields.status = "PAID";
    }
    const pushLogs = [
      {
        actor: null,
        field: "payment.status",
        from: current.payment?.status,
        to: status,
        note: "Payment webhook update",
        createdAt: new Date(),
      },
    ];
    const updated = await Order.findByIdAndUpdate(
      orderId,
      { $set: setFields, $push: { logs: { $each: pushLogs } } },
      { new: true }
    );
    return updated;
  }
}

module.exports = new OrderService();
