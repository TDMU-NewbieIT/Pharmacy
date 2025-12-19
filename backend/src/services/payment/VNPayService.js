const crypto = require('crypto');
const qs = require('qs');
const axios = require('axios');

class VNPayService {
  constructor(config) {
    this.config = {
      tmnCode: config.tmnCode || 'DEMO123',
      secretKey: config.secretKey || 'DEMO456',
      vnpUrl: config.vnpUrl || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
      returnUrl: config.returnUrl || 'http://localhost:5000/api/payment/vnpay-return',
      apiUrl: config.apiUrl || 'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction',
    };
  }

  async createPayment(orderData) {
    try {
      this.validateOrderData(orderData);

      const {
        amount,
        orderId,
        orderInfo,
        bankCode,
        language = 'vn',
        ipAddr = '127.0.0.1'
      } = orderData;

      const vnp_Params = {
        vnp_Version: '2.1.0',
        vnp_Command: 'pay',
        vnp_TmnCode: this.config.tmnCode,
        vnp_Locale: language,
        vnp_CurrCode: 'VND',
        vnp_TxnRef: orderId || this.generateOrderId('VNP'),
        vnp_OrderInfo: orderInfo,
        vnp_OrderType: 'billpayment',
        vnp_Amount: amount * 100,
        vnp_ReturnUrl: this.config.returnUrl,
        vnp_IpAddr: ipAddr,
        vnp_CreateDate: this.getCurrentDate(),
      };

      if (bankCode) {
        vnp_Params.vnp_BankCode = bankCode;
      }

      const sortedParams = this.sortObject(vnp_Params);
      const signData = qs.stringify(sortedParams, { encode: false });
      const hmac = crypto.createHmac('sha512', this.config.secretKey);
      const signature = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
      
      sortedParams.vnp_SecureHash = signature;

      const paymentUrl = `${this.config.vnpUrl}?${qs.stringify(sortedParams, { encode: false })}`;

      return {
        success: true,
        paymentUrl,
        orderId: vnp_Params.vnp_TxnRef,
        amount: amount,
        method: 'VNPay'
      };

    } catch (error) {
      console.error('VNPay Service Error - Create Payment:', error);
      throw new Error(`VNPay Error: ${error.message}`);
    }
  }

  async verifyPayment(paymentData) {
    try {
      const vnp_Params = { ...paymentData };
      const secureHash = vnp_Params['vnp_SecureHash'];
      
      delete vnp_Params['vnp_SecureHash'];
      delete vnp_Params['vnp_SecureHashType'];
      
      const sortedParams = this.sortObject(vnp_Params);
      const signData = qs.stringify(sortedParams, { encode: false });
      const hmac = crypto.createHmac('sha512', this.config.secretKey);
      const checkSum = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

      if (secureHash !== checkSum) {
        return {
          isValid: false,
          error: 'Chữ ký không hợp lệ'
        };
      }

      const responseCode = vnp_Params['vnp_ResponseCode'];
      const isSuccess = responseCode === '00';

      return {
        isValid: true,
        isSuccess,
        transactionId: vnp_Params['vnp_TransactionNo'],
        orderId: vnp_Params['vnp_TxnRef'],
        amount: vnp_Params['vnp_Amount'] ? vnp_Params['vnp_Amount'] / 100 : 0,
        bankCode: vnp_Params['vnp_BankCode'],
        payDate: vnp_Params['vnp_PayDate'],
        responseCode,
        message: this.getVNPayErrorMessage(responseCode)
      };

    } catch (error) {
      console.error('VNPay Service Error - Verify Payment:', error);
      return {
        isValid: false,
        error: error.message
      };
    }
  }

  async processCallback(callbackData) {
    const verification = await this.verifyPayment(callbackData);
    
    if (!verification.isValid) {
      throw new Error(`Xác thực VNPay thất bại: ${verification.error}`);
    }

    return {
      success: verification.isSuccess,
      data: {
        orderId: verification.orderId,
        transactionId: verification.transactionId,
        amount: verification.amount,
        bankCode: verification.bankCode,
        payDate: verification.payDate,
        responseCode: verification.responseCode,
        message: verification.message
      }
    };
  }

  // Helper methods
  validateOrderData(orderData) {
    if (!orderData.amount || orderData.amount <= 0) {
      throw new Error('Số tiền không hợp lệ');
    }
    if (!orderData.orderInfo) {
      throw new Error('Thiếu thông tin đơn hàng');
    }
    return true;
  }

  generateOrderId(prefix = '') {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}${timestamp}${random}`;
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
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}${month}${day}${hours}${minutes}${seconds}`;
  }

  getVNPayErrorMessage(code) {
    const errorMap = {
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

    return errorMap[code] || `Lỗi không xác định (Code: ${code})`;
  }
}

module.exports = VNPayService;