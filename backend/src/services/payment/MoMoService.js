const crypto = require('crypto');
const axios = require('axios');

class MoMoService {
  constructor(config) {
    this.config = {
      partnerCode: config.partnerCode || 'MOMO',
      accessKey: config.accessKey || 'F8BBA842ECF85',
      secretKey: config.secretKey || 'K951B6PE1waDMi640xX08PD3vg6EkVlz',
      endpoint: config.endpoint || 'https://test-payment.momo.vn/v2/gateway/api/create',
      ipnUrl: config.ipnUrl || 'http://localhost:5000/api/payment/momo-ipn',
      redirectUrl: config.redirectUrl || 'http://localhost:3000/payment/return',
      env: config.env || 'sandbox'
    };
  }

  async createPayment(orderData) {
    try {
      this.validateOrderData(orderData);

      const {
        amount,
        orderId,
        orderInfo,
        redirectUrl,
        requestType = 'captureWallet',
        lang = 'vi'
      } = orderData;

      const requestId = orderId || this.generateOrderId('MOMO');
      const orderIdMomo = orderId || this.generateOrderId('MOMO');
      const extraData = '';
      const orderGroupId = '';
      const autoCapture = true;

      const rawSignature = `accessKey=${this.config.accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${this.config.ipnUrl}&orderId=${orderIdMomo}&orderInfo=${orderInfo}&partnerCode=${this.config.partnerCode}&redirectUrl=${redirectUrl || this.config.redirectUrl}&requestId=${requestId}&requestType=${requestType}`;
      
      const signature = crypto
        .createHmac('sha256', this.config.secretKey)
        .update(rawSignature)
        .digest('hex');

      const requestBody = {
        partnerCode: this.config.partnerCode,
        partnerName: "Test",
        storeId: "MomoTestStore",
        requestId,
        amount,
        orderId: orderIdMomo,
        orderInfo: orderInfo || `Thanh toán đơn hàng ${orderIdMomo}`,
        redirectUrl: redirectUrl || this.config.redirectUrl,
        ipnUrl: this.config.ipnUrl,
        lang,
        requestType,
        autoCapture,
        extraData,
        orderGroupId,
        signature
      };

      const response = await axios.post(this.config.endpoint, requestBody, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000
      });

      if (response.data.resultCode === 0) {
        return {
          success: true,
          paymentUrl: response.data.payUrl,
          deeplink: response.data.deeplink,
          qrCodeUrl: response.data.qrCodeUrl,
          orderId: orderIdMomo,
          requestId,
          amount,
          method: 'MoMo'
        };
      } else {
        throw new Error(`MoMo Error: ${response.data.message} (Code: ${response.data.resultCode})`);
      }

    } catch (error) {
      console.error('MoMo Service Error - Create Payment:', error);
      throw new Error(`MoMo Error: ${error.message}`);
    }
  }

  async verifyPayment(paymentData) {
    try {
      const {
        partnerCode,
        orderId,
        requestId,
        amount,
        orderInfo,
        orderType,
        transId,
        resultCode,
        message,
        payType,
        responseTime,
        extraData,
        signature
      } = paymentData;

      const rawSignature = `accessKey=${this.config.accessKey}&amount=${amount}&extraData=${extraData}&orderId=${orderId}&orderInfo=${orderInfo}&orderType=${orderType}&partnerCode=${partnerCode}&payType=${payType}&requestId=${requestId}&responseTime=${responseTime}&resultCode=${resultCode}&transId=${transId}`;

      const expectedSignature = crypto
        .createHmac('sha256', this.config.secretKey)
        .update(rawSignature)
        .digest('hex');

      if (signature !== expectedSignature) {
        return {
          isValid: false,
          error: 'Chữ ký IPN không hợp lệ'
        };
      }

      return {
        isValid: true,
        isSuccess: resultCode === 0,
        transactionId: transId,
        orderId,
        requestId,
        amount,
        resultCode,
        message,
        payType,
        responseTime,
        extraData
      };

    } catch (error) {
      console.error('MoMo Service Error - Verify Payment:', error);
      return {
        isValid: false,
        error: error.message
      };
    }
  }
  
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
}

module.exports = MoMoService;