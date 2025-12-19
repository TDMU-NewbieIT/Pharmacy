const User = require("../models/User");

const requireAuth = async (req, res, next) => {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Vui lòng đăng nhập để truy cập.",
      });
    } 

    const user = await User.findById(userId).select("-password");

    if (!user) {
      req.session.destroy();
      return res.status(401).json({
        success: false,
        message: "Người dùng không tồn tại. Phiên làm việc bị hủy.",
      });
    }

    req.user = user;
    next(); 
  } catch (error) {
    console.error("requireAuth middleware error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Lỗi server trong xác thực session." });
  }
};

const protect = async (req, res, next) => {
  try {
    const userId = req.session.userId;

    if (userId) {
      const user = await User.findById(userId).select("-password");
      if (user) {
        req.user = user; 
      }
    }
    next();
  } catch (error) {
    console.error("protect middleware error:", error);
    next();
  }
};

const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    return res
      .status(403)
      .json({ success: false, message: "Không có quyền truy cập." });
  }
};

module.exports = {
  protect,
  requireAuth,
  admin,
};
