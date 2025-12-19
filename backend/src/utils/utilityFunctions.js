const User = require("../models/User"); 
const twilio = require("twilio");
const nodemailer = require("nodemailer");

const generateNextID = async (prefix, field) => {
  const lastUser = await User.findOne({ [field]: { $regex: `^${prefix}` } }).sort({
    createdAt: -1,
  });

  let newNumber = 1;
  if (lastUser && lastUser[field]) {
    const match = lastUser[field].match(new RegExp(`${prefix}(\\d+)`));
    if (match && match[1]) {
      newNumber = parseInt(match[1]) + 1;
    }
  }

  return prefix + String(newNumber).padStart(3, "0");
};

const sendSMS = async (phone, otp) => {
  const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );

  const smsBody = `[Nha thuoc Benzen]: Ma OTP cua ban la ${otp}. Ma nay het han sau 5 phut. KHONG CHIA SE MA NAY.`;

  await client.messages.create({
    body: smsBody,
    from: process.env.TWILIO_PHONE_NUMBER,
    to: phone,
  });
};

const sendEmail = async ({ to, subject, html }) => {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        throw new Error("Email credentials are not fully configured in .env.");
    }

    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || "smtp.gmail.com",
        port: process.env.EMAIL_PORT || 465,
        secure: process.env.EMAIL_PORT === '465' || process.env.EMAIL_PORT === undefined || process.env.EMAIL_PORT === 465, // Sử dụng SSL nếu là 465
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        },
    });

    try {
        await transporter.sendMail({
            from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
            to,
            subject,
            html,
        });
    } catch (error) {
        console.error("Nodemailer Error:", error);
        throw new Error(`Email failed: ${error.message}`);
    }
};

module.exports = {
  generateNextID,
  sendSMS,
  sendEmail,
};