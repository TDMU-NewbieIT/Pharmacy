class PaymentFactory {
  static createPaymentService(paymentMethod) {
    console.log(`Creating payment service for: ${paymentMethod}`);
    
    if (paymentMethod === 'vnpay') {
      return {
        createPayment: async (data) => {
          console.log('Mock VNPay create:', data);
          return {
            success: true,
            paymentUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?test=1',
            orderId: data.orderId || 'TEST123',
            amount: data.amount
          };
        },
        processCallback: async (data) => {
          console.log('Mock VNPay callback:', data);
          return {
            success: true,
            data: {
              orderId: 'TEST123',
              amount: 100000,
              responseCode: '00'
            }
          };
        }
      };
    }
    
    if (paymentMethod === 'momo') {
      return {
        createPayment: async (data) => {
          console.log('Mock MoMo create:', data);
          return {
            success: true,
            paymentUrl: 'https://test-payment.momo.vn',
            orderId: data.orderId || 'TEST456',
            amount: data.amount
          };
        }
      };
    }
    
    throw new Error('Payment method not supported');
  }
}

module.exports = PaymentFactory;