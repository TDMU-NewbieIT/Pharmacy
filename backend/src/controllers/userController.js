const User = require("../models/User");
const bcrypt = require("bcryptjs");

const {
  generateNextID,
  sendSMS,
  sendEmail,
} = require("../utils/utilityFunctions");

const OTP_EXPIRY_MINUTES = 10;
const OTP_EXPIRY_MS = OTP_EXPIRY_MINUTES * 60 * 1000;

exports.register = async (req, res) => {
  try {
    const { name, email, password, phone, gender, birthDate, address } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin!",
      });

    const exist = await User.findOne({ email });
    if (exist)
      return res.status(400).json({
        success: false,
        message: "Email đã tồn tại!",
      });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const customerID = await generateNextID("KH", "customerID");
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      customerID,
      role: "user",
      phone: phone || undefined,
      gender: gender || "",
      birthDate: birthDate || undefined,
      address: address || "",
    });

    req.session.userId = user._id;

    // Force save session before responding
    req.session.save((err) => {
      if (err) {
        console.error("Session save error:", err);
        return res.status(500).json({ success: false, message: "Lỗi lưu phiên đăng ký" });
      }

      res.json({
        success: true,
        message: "Đăng ký thành công!",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          customerID: user.customerID,
          role: user.role,
        },
      });
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({
        success: false,
        message: "Thiếu email hoặc mật khẩu",
      });

    const user = await User.findOne({ email }).select("+password");
    if (!user)
      return res.status(400).json({
        success: false,
        message: "Email không tồn tại!",
      });

    const isMatch = await user.matchPassword(password);
    if (!isMatch)
      return res.status(400).json({
        success: false,
        message: "Sai mật khẩu!",
      });

    req.session.userId = user._id;
    let userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    if (user.role === "user") {
      userResponse.customerID = user.customerID;
    }

    req.session.save((err) => {
      if (err) {
        console.error("Session save error:", err);
        return res.status(500).json({ success: false, message: "Lỗi lưu phiên đăng nhập" });
      }
      res.json({
        success: true,
        message: "Đăng nhập thành công!",
        user: userResponse,
      });
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};

exports.logout = async (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Logout error:", err);
      return res
        .status(500)
        .json({ success: false, message: "Lỗi đăng xuất." });
    }
    res.json({ success: true, message: "Đăng xuất thành công!" });
  });
};

exports.forgot = async (req, res) => {
  try {
    const { email, phone, method } = req.body;

    if (!email && !phone)
      return res.status(400).json({
        success: false,
        message: "Nhập email hoặc số điện thoại!",
      });

    const user = email
      ? await User.findOne({ email })
      : await User.findOne({ phone });

    if (!user)
      return res.status(400).json({
        success: false,
        message: "Người dùng không tồn tại!",
      });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetToken = otp;

    user.resetTokenExpire = Date.now() + OTP_EXPIRY_MS;
    await user.save();

    if (method === "sms") {
      if (!user.phone)
        return res.status(400).json({
          success: false,
          message: "Người dùng chưa có số điện thoại!",
        });
      await sendSMS(user.phone, otp);
      return res.json({ success: true, message: "OTP đã gửi qua SMS!" });
    } else {
      const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; padding: 20px;">
          <div style="text-align: center; padding-bottom: 20px; border-bottom: 1px solid #eee;">
            <h2 style="color: #333;">Yêu cầu Khôi phục Mật khẩu</h2>
          </div>
          <div style="padding-top: 20px;">
            <p>Xin chào,</p>
            <p>Bạn đã yêu cầu khôi phục mật khẩu cho tài khoản của mình. Vui lòng sử dụng mã OTP dưới đây để xác nhận:</p>
            <div style="text-align: center; margin: 30px 0;">
              <p style="font-size: 18px; color: #555; margin-bottom: 10px;">Mã OTP của bạn là:</p>
              <div style="display: inline-block; padding: 10px 20px; background-color: #f0f0f0; border-radius: 5px; font-size: 24px; font-weight: bold; color: #007bff; letter-spacing: 5px;">
                ${otp}
              </div>
            </div>
            <p style="color: #dc3545; font-weight: bold;">Lưu ý: Mã này chỉ có hiệu lực trong vòng ${OTP_EXPIRY_MINUTES} phút.</p>
            <p>Nếu bạn không yêu cầu khôi phục mật khẩu, vui lòng bỏ qua email này hoặc liên hệ với bộ phận hỗ trợ của chúng tôi.</p>
          </div>
          <div style="border-top: 1px solid #eee; margin-top: 30px; padding-top: 15px; text-align: center; font-size: 12px; color: #777;">
            <p>Trân trọng!</p>
            <p>Đội ngũ nhân viên hỗ trợ Nhà Thuốc Benzen!</p>
          </div>
        </div>
      `;
      await sendEmail({
        to: email,
        subject: "Mã OTP khôi phục mật khẩu của bạn",
        html: htmlContent,
      });

      return res.json({ success: true, message: "OTP đã gửi qua email!" });
    }
  } catch (err) {
    console.error("Forgot error:", err);
    const message = err.message.includes("failed")
      ? `Lỗi gửi dịch vụ: ${err.message}`
      : "Lỗi server!";
    res.status(500).json({ success: false, message: message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, phone, otp, newPassword } = req.body;

    if ((!email && !phone) || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Thiếu dữ liệu: email/sđt, OTP hoặc mật khẩu mới.",
      });
    }

    const findQuery = email ? { email } : { phone };
    const user = await User.findOne(findQuery).select("+password");

    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "Tài khoản không tồn tại!" });
    }

    const resetTokenDB = user.resetToken;
    const resetExpireDB = user.resetTokenExpire;

    if (!resetTokenDB || !resetExpireDB) {
      return res.status(400).json({
        success: false,
        message: "Mã OTP không tồn tại. Vui lòng yêu cầu mã mới.",
      });
    }

    const trimmedOtp = otp.toString().trim();
    const isTokenMatch = resetTokenDB.toString().trim() === trimmedOtp;
    let isExpired = false;

    if (
      resetExpireDB &&
      typeof resetExpireDB.getTime === "function" &&
      !isNaN(resetExpireDB.getTime())
    ) {
      isExpired = resetExpireDB < Date.now();
    }

    if (isExpired) {
      user.resetToken = undefined;
      user.resetTokenExpire = undefined;
      await user.save();
      return res.status(400).json({
        success: false,
        message: "OTP đã hết hạn! Vui lòng yêu cầu mã mới.",
      });
    }

    if (!isTokenMatch) {
      return res.status(400).json({
        success: false,
        message: "OTP không hợp lệ! Vui lòng kiểm tra lại.",
      });
    }

    user.password = newPassword;

    user.resetToken = undefined;
    user.resetTokenExpire = undefined;
    await user.save();

    return res.json({
      success: true,
      message: "Đặt lại mật khẩu thành công!",
    });
  } catch (err) {
    console.error("Reset Password error:", err);
    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};
exports.me = async (req, res) => {
  try {
    if (!req.session.userId)
      return res.status(401).json({
        success: false,
        message: "Bạn chưa đăng nhập!",
      });

    const user = await User.findById(req.session.userId).select("-password");

    if (!user) {
      req.session.userId = null;
      return res.status(401).json({
        success: false,
        message: "Tài khoản không tồn tại!",
      });
    }

    let userToSend = user.toObject();
    if (userToSend.role !== "user") {
      delete userToSend.customerID;
    }

    res.json({ success: true, user: userToSend });
  } catch (err) {
    console.error("Me error:", err);
    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};

exports.protect = async (req, res, next) => {
  try {
    if (!req.session.userId)
      return res.status(401).json({
        success: false,
        message: "Bạn cần đăng nhập trước!",
      });

    const user = await User.findById(req.session.userId).select("-password");

    if (!user) {
      req.session.userId = null;
      return res.status(401).json({
        success: false,
        message: "Tài khoản không tồn tại!",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error("Protect error:", err);
    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};

exports.syncGoogleUserSession = async (req, res) => {
  const { email, name, googleId } = req.body;

  if (!email || !name) {
    return res.status(400).json({
      success: false,
      message: "Thiếu dữ liệu người dùng Google.",
    });
  }

  try {
    let user = await User.findOne({ email });

    if (user) {
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      const customerID = await generateNextID("KH", "customerID");
      const salt = await bcrypt.genSalt(10);
      const temporaryPassword = Math.random().toString(36).slice(-8);
      const hashedPassword = await bcrypt.hash(temporaryPassword, salt);

      user = await User.create({
        email,
        name,
        googleId,
        password: hashedPassword,
        customerID,
        role: "user",
      });
    }

    req.session.userId = user._id;

    let userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    if (user.role === "user") {
      userResponse.customerID = user.customerID;
    }

    // Set session
    req.session.userId = user._id;

    res.status(200).json({
      success: true,
      message: "Đồng bộ hóa Google thành công và thiết lập session.",
      user: userResponse,
    });
  } catch (error) {
    console.error("Lỗi đồng bộ hóa Google User:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi Server trong quá trình đồng bộ hóa người dùng Google.",
    });
  }
};

exports.syncGitHubUserSession = async (req, res) => {
  const { email, name, githubId } = req.body;

  if (!email || !name) {
    return res.status(400).json({
      success: false,
      message: "Thiếu dữ liệu người dùng GitHub.",
    });
  }

  try {
    let user = await User.findOne({ email });

    if (user) {
      if (!user.githubId) {
        user.githubId = githubId;
        await user.save();
      }
    } else {
      const customerID = await generateNextID("KH", "customerID");
      const lowerEmail = email.toLowerCase();
      const salt = await bcrypt.genSalt(10);
      const temporaryPassword = Math.random().toString(36).slice(-8);
      const hashedPassword = await bcrypt.hash(temporaryPassword, salt);

      user = await User.create({
        email: lowerEmail,
        name,
        githubId,
        password: hashedPassword,
        customerID,
        role: "user",
      });
    }

    req.session.userId = user._id;

    let userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    if (user.role === "user") {
      userResponse.customerID = user.customerID;
    }

    // Set session
    req.session.userId = user._id;

    res.status(200).json({
      success: true,
      message: "Đồng bộ hóa GitHub thành công và thiết lập session.",
      user: userResponse,
    });
  } catch (err) {
    console.error("GitHub login error:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đồng bộ hóa GitHub user.",
    });
  }
};

exports.updateAvatar = async (req, res) => {
  try {
    const userId = req.session.userId; // Fix: Use session ID, not params

    if (!userId) {
      return res.status(401).json({ message: "Chưa đăng nhập!" });
    }

    let image = req.file
      ? `${process.env.BASE_URL || 'http://localhost:5000'}/uploads/avatars/${req.file.filename}`
      : undefined;

    if (req.body.deleteAvatar === "true") {
      image = "";
    }

    // Only update if image is defined
    const updateData = {};
    if (image !== undefined) updateData.image = image;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        message: "Không tìm thấy người dùng.",
      });
    }

    // Prepare response (hide password/sensitive data if needed)
    let userResponse = updatedUser.toObject();
    delete userResponse.password;

    res.status(200).json({
      success: true,
      message: "Cập nhật ảnh đại diện thành công.",
      user: userResponse,
    });
  } catch (error) {
    console.error("Lỗi khi cập nhật avatar:", error);
    res.status(500).json({
      message: "Lỗi Server khi xử lý file.",
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
    }

    const { name, phone, address, gender, birthDate } = req.body;
    const user = await User.findById(req.session.userId);

    if (!user) {
      return res.status(404).json({ success: false, message: "Người dùng không tồn tại!" });
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (address !== undefined) user.address = address;
    if (gender !== undefined) user.gender = gender;
    if (birthDate !== undefined) user.birthDate = birthDate;

    await user.save();

    let userResponse = user.toObject();
    if (userResponse.role !== "user") {
      delete userResponse.customerID;
    }

    res.json({
      success: true,
      message: "Cập nhật thông tin thành công!",
      user: userResponse,
    });
  } catch (err) {
    console.error("Update Profile Error:", err);
    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};

exports.changePassword = async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ success: false, message: "Bạn chưa đăng nhập!" });
    }

    const { currentPassword, newPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: "Vui lòng nhập đầy đủ thông tin!" });
    }

    const user = await User.findById(req.session.userId).select("+password");

    if (!user) {
      return res.status(404).json({ success: false, message: "Người dùng không tồn tại!" });
    }

    // Check if user has password (oauth users might not)
    if (!user.password) {
      return res.status(400).json({ success: false, message: "Tài khoản liên kết mạng xã hội không có mật khẩu để thay đổi. Hãy sử dụng chức năng 'Quên mật khẩu' nếu muốn thiết lập." });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Mật khẩu hiện tại không đúng!" });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: "Đổi mật khẩu thành công!",
    });
  } catch (err) {
    console.error("Change Password Error:", err);
    res.status(500).json({ success: false, message: "Lỗi server!" });
  }
};
