const nodemailer = require('nodemailer');
const User = require('../../models/User');

class NotificationService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS
      }
    });
  }

  async sendEmail({ to, subject, template, data }) {
    try {
      const html = this.generateEmailTemplate(template, data);

      await this.transporter.sendMail({
        from: `"Benzen Pharmacy" <${process.env.MAIL_USER}>`,
        to,
        subject,
        html,
        text: this.stripHtml(html)
      });

      console.log(`[Notification] Email sent to ${to}`);
      return true;

    } catch (error) {
      console.error('[Notification Error] Send Email:', error);
      return false;
    }
  }

  async sendSMS(phone, message) {
    console.log(`[Notification] SMS to ${phone}: ${message}`);
    return true;
  }

  async sendInAppNotification({ userId, title, message, type, referenceId }) {
    try {
      console.log(`[Notification] In-app to user ${userId}: ${title}`);
      return true;

    } catch (error) {
      console.error('[Notification Error] In-App:', error);
      return false;
    }
  }

  generateEmailTemplate(template, data) {
    const templates = {
      'order-update': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2>${data.title}</h2>
          <p>${data.message}</p>
          <hr>
          <h3>Thông tin đơn hàng:</h3>
          <p><strong>Mã đơn hàng:</strong> ${data.order.orderCode}</p>
          <p><strong>Tổng tiền:</strong> ${data.order.finalAmount.toLocaleString()}đ</p>
          <p><strong>Trạng thái:</strong> ${data.order.deliveryStatus}</p>
          <hr>
          <p>Cảm ơn bạn đã mua sắm tại Benzen Pharmacy!</p>
        </div>
      `,
      'payment-confirmation': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2>Xác nhận thanh toán</h2>
          <p>Đơn hàng ${data.order.orderCode} đã được thanh toán thành công.</p>
          <hr>
          <h3>Chi tiết thanh toán:</h3>
          <p><strong>Số tiền:</strong> ${data.order.finalAmount.toLocaleString()}đ</p>
          <p><strong>Phương thức:</strong> ${data.order.paymentMethod}</p>
          <p><strong>Mã giao dịch:</strong> ${data.paymentData.transactionId}</p>
          <hr>
          <p>Chúng tôi sẽ liên hệ với bạn sớm nhất để giao hàng.</p>
        </div>
      `
    };

    return templates[template] || '<p>Thông báo từ Benzen Pharmacy</p>';
  }

  stripHtml(html) {
    return html.replace(/<[^>]*>/g, '');
  }
}

module.exports = NotificationService;