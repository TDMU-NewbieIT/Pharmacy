const User = require("../models/User");
const bcrypt = require("bcryptjs");
const { generateNextID } = require("../utils/utilityFunctions");

exports.getUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const searchTerm = req.query.search || "";
    const roleFilter = req.query.role;

    const searchCondition = searchTerm
      ? {
        $or: [
          { name: { $regex: searchTerm, $options: "i" } },
          { email: { $regex: searchTerm, $options: "i" } },
          { code: { $regex: searchTerm, $options: "i" } },
        ],
      }
      : {};

    let filter = { ...searchCondition };
    if (roleFilter) {
      filter.role = roleFilter;
    }

    const totalCount = await User.countDocuments(filter);

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      success: true,
      message: "Lấy danh sách người dùng thành công.",
      data: users,
      totalPages,
      totalCount,
      currentPage: page,
    });
  } catch (err) {
    console.error("Get Users error:", err);
    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};

exports.createUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role = "employee",
      phone,
      birthDate,
      gender,
      address,
      code,
    } = req.body;

    const callerRole = req.user.role;

    if (callerRole === 'employee' && (role === 'admin' || role === 'employee')) {
      return res.status(403).json({
        success: false,
        message: "Nhân viên chỉ được phép tạo tài khoản Khách hàng (role: user)."
      });
    }

    if (!name || !email || !password)
      return res.status(400).json({
        success: false,
        message: "Thiếu thông tin bắt buộc!"
      });

    const exist = await User.findOne({ email });
    if (exist)
      return res.status(400).json({
        success: false,
        message: "Email đã tồn tại!"
      });

    let userData = {
      name,
      email,
      password,
      role,
      phone,
      birthDate,
      gender,
      address,
    };

    const salt = await bcrypt.genSalt(10);
    userData.password = await bcrypt.hash(password, salt);

    if (role === "admin") {
      const adminID = code || await generateNextID("AD", "adminID");
      userData.adminID = adminID;
      userData.code = adminID;
    } else if (role === "employee") {
      const employeeID = code || await generateNextID("NV", "employeeID");
      userData.employeeID = employeeID;
      userData.code = employeeID;
    } else if (role === "user") {
      const customerID = code || await generateNextID("KH", "customerID");
      userData.customerID = customerID;
      userData.code = customerID;
    }

    const user = await User.create(userData);


    const userWithoutPassword = user.toObject();
    delete userWithoutPassword.password;

    res.status(201).json({
      success: true,
      message: "Thêm người dùng thành công.",
      data: userWithoutPassword,
    });
  } catch (err) {
    console.error("Create User error:", err);

    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      let errorMessage = `Dữ liệu bị trùng lặp cho trường: ${field}. Vui lòng thử lại.`;
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }

    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const userToUpdate = await User.findById(id);

    if (!userToUpdate) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }
    const callerRole = req.user.role;

    if (callerRole === 'employee') {
      if (userToUpdate.role !== 'user') {
        return res.status(403).json({
          success: false,
          message: "Nhân viên chỉ được phép cập nhật tài khoản khách hàng."
        });
      }

      if (updateData.role && updateData.role !== userToUpdate.role) {
        return res.status(403).json({
          success: false,
          message: "Nhân viên không được phép thay đổi vai trò của tài khoản."
        });
      }
    }

    if (updateData.password && updateData.password.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(updateData.password, salt);
    } else {
      delete updateData.password;
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Cập nhật thành công',
      data: updatedUser
    });
  } catch (error) {
    console.error('Update User error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server: ' + error.message
    });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const userToDelete = await User.findById(id);

    if (!userToDelete) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }
    const callerRole = req.user.role;

    if (req.user && req.user.id.toString() === id) {
      return res.status(400).json({
        success: false,
        message: 'Không thể xóa tài khoản của chính mình'
      });
    }

    if (callerRole === 'employee' && userToDelete.role !== 'user') {
      return res.status(403).json({
        success: false,
        message: "Nhân viên chỉ được phép xóa tài khoản Khách hàng (role: user)."
      });
    }
    const deletedUser = await User.findByIdAndDelete(id);

    if (!deletedUser) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Xóa người dùng thành công'
    });
  } catch (error) {
    console.error('Delete User error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server: ' + error.message
    });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Lấy thông tin người dùng thành công',
      data: user
    });
  } catch (error) {
    console.error('Get User By Id error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID người dùng không hợp lệ'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Lỗi server: ' + error.message
    });
  }
};

exports.getUserStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const adminCount = await User.countDocuments({ role: 'admin' });
    const employeeCount = await User.countDocuments({ role: 'employee' });
    const maleCount = await User.countDocuments({ gender: 'male' });
    const femaleCount = await User.countDocuments({ gender: 'female' });
    const otherCount = totalUsers - maleCount - femaleCount;

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        adminCount,
        employeeCount,
        maleCount,
        femaleCount,
        otherCount
      }
    });
  } catch (error) {
    console.error('Get Stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server: ' + error.message
    });
  }
};

exports.batchDeleteUsers = async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ success: false, message: "Danh sách ID không hợp lệ" });
    }

    const filteredIds = ids.filter(id => id.toString() !== req.user.id.toString());

    const result = await User.deleteMany({ _id: { $in: filteredIds } });
    res.json({ success: true, message: `Đã xóa thành công ${result.deletedCount} người dùng` });
  } catch (err) {
    console.error("Batch Delete Users error:", err);
    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};

exports.batchUpdateUsers = async (req, res) => {
  try {
    const { ids, updates } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ success: false, message: "Danh sách ID không hợp lệ" });
    }

    const result = await User.updateMany(
      { _id: { $in: ids } },
      { $set: updates }
    );
    res.json({ success: true, message: `Đã cập nhật thành công ${result.modifiedCount} người dùng` });
  } catch (err) {
    console.error("Batch Update Users error:", err);
    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};