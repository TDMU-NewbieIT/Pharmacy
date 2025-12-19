const OrderService = require('../services/order/OrderService');

class OrderController {
  async getAllOrdersByAdmin(req, res) {
    try {
      const result = await OrderService.getAllOrders(req.query);
      res.json({ success: true, message: 'Lấy danh sách đơn hàng quản trị thành công', data: result.orders, pagination: result.pagination });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message || 'Lỗi hệ thống' });
    }
  }

  async createOrderByAdmin(req, res) {
    try {
      const adminId = req.user?.orderId;
      if (!adminId) return res.status(401).json({ success: false, message: 'Không xác định được người tạo đơn hàng' });
      const order = await OrderService.createOrderByAdmin(req.body, adminId);
      res.status(201).json({ success: true, message: 'Tạo đơn hàng thành công', data: order });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message || 'Không thể tạo đơn hàng' });
    }
  }

  async updateOrderStatusByAdmin(req, res) {
    try {
      const order = await OrderService.updateOrderStatusByAdmin(req.params.orderId, req.body, req.user?.orderId);
      res.json({ success: true, message: 'Cập nhật trạng thái đơn hàng thành công', data: order });
    } catch (err) {
      const statusCode = String(err.message).includes('Không tìm thấy') ? 404 : 400;
      res.status(statusCode).json({ success: false, message: err.message || 'Lỗi cập nhật' });
    }
  }

  async batchUpdateOrdersByAdmin(req, res) {
    try {
      const { orderIds, updates } = req.body;
      const result = await OrderService.batchUpdateOrdersByAdmin(orderIds, updates, req.user?.orderId);
      res.json({ success: true, message: 'Cập nhật hàng loạt thành công', data: result });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message || 'Lỗi cập nhật hàng loạt' });
    }
  }

  async deleteOrderByAdmin(req, res) {
    try {
      const result = await OrderService.deleteOrderByAdmin(req.params.orderId, req.user?.orderId, req.body.reason || '');
      res.json({ success: true, message: result.message, data: result.data });
    } catch (err) {
      let status = 500;
      if (String(err.message).includes('Không tìm thấy')) status = 404;
      if (String(err.message).includes('Không thể')) status = 400;
      res.status(status).json({ success: false, message: err.message || 'Lỗi xóa' });
    }
  }

  async getOrderStats(req, res) {
    try {
      const stats = await OrderService.getOrderStats(req.query.timeRange, req.query.includeDeleted === 'true');
      res.json({ success: true, message: 'Lấy thống kê thành công', data: stats });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message || 'Lỗi thống kê' });
    }
  }

  async exportOrders(req, res) {
    try {
      const { format = 'csv' } = req.query;
      const data = await OrderService.exportOrders(req.query, format);

      if (format === 'xlsx') {
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=orders-${Date.now()}.xlsx`);
        res.send(data);
      } else {
        // CSV
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename=orders-${Date.now()}.csv`);
        res.send(data);
      }
    } catch (err) {
      console.error("Export Error:", err);
      res.status(500).json({ success: false, message: err.message || 'Lỗi export' });
    }
  }

  async createOrder(req, res) {
    try {
      const userId = req.user?.orderId || req.session?.userId;
      if (!userId) return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để đặt hàng' });
      const order = await OrderService.createOrder(req.body, userId);
      res.status(201).json({ success: true, message: 'Tạo đơn hàng thành công', data: order });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message || 'Lỗi tạo đơn' });
    }
  }

  async getOrder(req, res) {
    try {
      const userId = req.user?.orderId || req.session?.userId;
      if (!userId) return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập' });
      const order = await OrderService.getOrderById(req.params.orderId, userId);
      res.json({ success: true, message: 'Lấy thông tin đơn hàng thành công', data: order });
    } catch (err) {
      res.status(404).json({ success: false, message: err.message || 'Không tìm thấy' });
    }
  }

  async getUserOrders(req, res) {
    try {
      const userId = req.user?.orderId || req.session?.userId;
      if (!userId) return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập' });
      const result = await OrderService.getOrdersByUser(userId, req.query);
      res.json({ success: true, message: 'Lấy danh sách OK', data: result.orders, pagination: result.pagination });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message || 'Lỗi' });
    }
  }

  async cancelOrder(req, res) {
    try {
      const userId = req.user?.orderId || req.session?.userId;
      if (!userId) return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập' });
      const order = await OrderService.cancelOrder(req.params.orderId, userId, req.body.reason || '');
      res.json({ success: true, message: 'Hủy đơn thành công', data: order });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message || 'Hủy thất bại' });
    }
  }
}

module.exports = new OrderController();
