const crypto = require('crypto');
const qs = require('qs');
const moment = require('moment');

const Order = require('../models/Order');
const Cart = require('../models/Cart');

class VNPayController {
  constructor() {
    this.config = {
      tmnCode: process.env.VNPAY_TMN_CODE || 'DEMO123',
      secretKey: process.env.VNPAY_HASH_SECRET || 'DEMO456', 
      vnpUrl: process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
      returnUrl: process.env.VNPAY_RETURN_URL || 'http://localhost:5000/api/payment/vnpay/return'
    };

    this.CLIENT_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
  }

  async createPayment(req, res) {
    const orderRequestData = req.body;
    const userId = req.user._id;

    const amount = orderRequestData.finalAmount; 
    const vnp_Amount = amount * 100;

    let newOrder;
    
    try {
      if (!amount || amount <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Số tiền không hợp lệ'
        });
      }

      newOrder = new Order({
        user: userId,
        orderId: '', 
        finalAmount: amount, 
        status: 'PENDING_PAYMENT',
        payment: { method: 'vnpay', status: 'PENDING' },
        ...orderRequestData, 
      });

      await newOrder.save();

      const vnp_TxnRef = newOrder._id.toString(); 
      newOrder.orderId = vnp_TxnRef;
      await newOrder.save();

      const vnp_Params = {
        vnp_Version: '2.1.0',
        vnp_Command: 'pay',
        vnp_TmnCode: this.config.tmnCode,
        vnp_Locale: 'vn', 
        vnp_CurrCode: 'VND',
        vnp_TxnRef: vnp_TxnRef, 
        vnp_OrderInfo: `Thanh toán đơn hàng ${vnp_TxnRef}`,
        vnp_OrderType: 'billpayment', 
        vnp_Amount: vnp_Amount, 
        vnp_ReturnUrl: this.config.returnUrl,
        vnp_IpAddr: req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1',
        vnp_CreateDate: this.getCurrentDate(),
      };

      if (orderRequestData.bankCode) {
        vnp_Params.vnp_BankCode = orderRequestData.bankCode;
      }

      const sortedParams = this.sortObject(vnp_Params);
      const signData = qs.stringify(sortedParams, { encode: false });
      
      const hmac = crypto.createHmac('sha512', this.config.secretKey);
      const signature = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
      
      sortedParams.vnp_SecureHash = signature;

      const paymentUrl = `${this.config.vnpUrl}?${qs.stringify(sortedParams, { encode: true })}`;

      await Cart.deleteOne({ user: userId }); 

      res.json({
        success: true,
        message: 'Tạo thanh toán VNPay thành công',
        data: {
          paymentUrl,
          orderId: vnp_TxnRef,
          amount: amount
        }
      });

    } catch (error) {
      console.error('VNPay create error:', error.message);
      try {
        if (newOrder && newOrder._id) await Order.findByIdAndDelete(newOrder._id);
      } catch(e) {}

      res.status(500).json({
        success: false,
        message: `Lỗi Server hoặc cấu hình VNPay: ${error.message}`
      });
    }
  }

  async handleReturn(req, res) {
    try {
      const vnp_Params = req.query;
      const secureHash = vnp_Params['vnp_SecureHash'];
      const vnp_TxnRef = vnp_Params['vnp_TxnRef'];
      const responseCode = vnp_Params['vnp_ResponseCode'];
      
      delete vnp_Params['vnp_SecureHash'];
      delete vnp_Params['vnp_SecureHashType'];
      
      const sortedParams = this.sortObject(vnp_Params);
      const signData = qs.stringify(sortedParams, { encode: false });
      const hmac = crypto.createHmac('sha512', this.config.secretKey);
      const checkSum = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
      
      const order = await Order.findOne({ orderId: vnp_TxnRef });

      if (!order) {
        return res.redirect(`${this.CLIENT_URL}/payment/failed?method=vnpay&reason=Order not found (Ref: ${vnp_TxnRef})`);
      }
      
      if (secureHash === checkSum) {
        if (responseCode === '00') {
          await Order.findOneAndUpdate(
            { orderId: vnp_TxnRef }, 
            { status: 'PAID', 'payment.status': 'SUCCESS', 'payment.transactionId': vnp_Params['vnp_TransactionNo'], 'payment.paidAt': new Date() }
          );
          const amount = vnp_Params['vnp_Amount'] / 100;
          return res.redirect(`${this.CLIENT_URL}/payment/success?orderId=${vnp_TxnRef}&method=vnpay&amount=${amount}`);
        } else {
          const errorMessage = this.getVNPayErrorMessage(responseCode);
          await Order.findOneAndUpdate(
            { orderId: vnp_TxnRef }, 
            { status: 'PENDING_PAYMENT', 'payment.status': 'FAILED' }
          );
          return res.redirect(`${this.CLIENT_URL}/payment/failed?method=vnpay&reason=${encodeURIComponent(errorMessage)}`);
        }
      } else {
        return res.redirect(`${this.CLIENT_URL}/payment/failed?method=vnpay&reason=Invalid signature (Hash Mismatch)`);
      }
    } catch (error) {
      console.error('VNPay return error:', error);
      return res.redirect(`${this.CLIENT_URL}/payment/failed?method=vnpay&reason=${encodeURIComponent(error.message)}`);
    }
  }

  sortObject(obj) {
    return Object.keys(obj)
      .sort()
      .reduce((result, key) => {
        result[key] = obj[key];
        return result;
      }, {});
  }

  getCurrentDate() {
    return moment().format('YYYYMMDDHHmmss');
  }

  getVNPayErrorMessage(code) {
    const errors = {
      '00': 'Giao dịch thành công',
      '07': 'Trừ tiền thành công. Giao dịch bị nghi ngờ',
      '09': 'Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking',
      '10': 'Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần',
      '11': 'Đã hết hạn chờ thanh toán',
      '12': 'Thẻ/Tài khoản bị khóa',
      '13': 'Sai mật khẩu xác thực (OTP)',
      '24': 'Khách hàng hủy giao dịch',
      '51': 'Tài khoản không đủ số dư',
      '65': 'Đã vượt quá hạn mức giao dịch trong ngày',
      '75': 'Ngân hàng thanh toán đang bảo trì',
      '79': 'Nhập sai mật khẩu quá số lần quy định',
      '99': 'Lỗi khác'
    };
    return errors[code] || `Lỗi không xác định (Code: ${code})`;
  }
}

module.exports = new VNPayController();