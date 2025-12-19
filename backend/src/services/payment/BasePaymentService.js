class BasePaymentService {
  constructor() {
    if (new.target === BasePaymentService) {
      throw new Error("Cannot instantiate abstract class");
    }
  }

  async createPayment(orderData) {
    throw new Error("Method 'createPayment()' must be implemented");
  }

  async verifyPayment(paymentData) {
    throw new Error("Method 'verifyPayment()' must be implemented");
  }

  async processCallback(callbackData) {
    throw new Error("Method 'processCallback()' must be implemented");
  }

  formatAmount(amount) {
    return Number(amount);
  }

  generateOrderId(prefix = '') {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}${timestamp}${random}`;
  }

  validateOrderData(orderData) {
    const requiredFields = ['amount', 'orderId', 'orderInfo'];
    const missingFields = [];
    
    requiredFields.forEach(field => {
      if (!orderData[field]) {
        missingFields.push(field);
      }
    });

    if (missingFields.length > 0) {
      throw new Error(`Thiếu thông tin bắt buộc: ${missingFields.join(', ')}`);
    }

    if (orderData.amount <= 0) {
      throw new Error('Số tiền phải lớn hơn 0');
    }

    return true;
  }

  getErrorMessage(code) {
    return `Lỗi không xác định (Code: ${code})`;
  }
}

module.exports = BasePaymentService;