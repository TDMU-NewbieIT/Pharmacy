module.exports = (roles = []) => {
  if (typeof roles === "string") {
    roles = [roles.toLowerCase()];
  } else {
    roles = roles.map((role) => role.toLowerCase());
  }

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Không có thông tin người dùng được xác thực.",
      });
    }

    const userRole = req.user.role ? req.user.role.toLowerCase() : "";

    if (roles.length === 0) {
      return next();
    }

    if (!roles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message:
          "Bạn không có quyền truy cập vào chức năng này (Lỗi 403 Forbidden).",
      });
    }

    next();
  };
};
