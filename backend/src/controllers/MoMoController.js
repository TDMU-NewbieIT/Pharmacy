const crypto = require('crypto');
const axios = require('axios');

const config = {
  partnerCode: process.env.MOMO_PARTNER_CODE || 'MOMO',
  accessKey: process.env.MOMO_ACCESS_KEY || 'F8BBA842ECF85',
  secretKey: process.env.MOMO_SECRET_KEY || 'K951B6PE1waDMi640xX08PD3vg6EkVlz',
  endpoint: process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create',
  returnUrl: process.env.MOMO_RETURN_URL || 'http://localhost:5000/api/momo/return',
  ipnUrl: process.env.MOMO_IPN_URL || 'http://localhost:5000/api/momo/ipn'
};

const createPayment = async (req, res) => {
  try {
    const { amount, orderId, orderInfo } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Số tiền không hợp lệ'
      });
    }

    const requestId = orderId || 'MOMO' + Date.now();
    const orderInfoText = orderInfo || 'Thanh toán đơn hàng';
 
    const rawSignature = `accessKey=${config.accessKey}&amount=${amount}&extraData=&ipnUrl=${config.ipnUrl}&orderId=${requestId}&orderInfo=${orderInfoText}&partnerCode=${config.partnerCode}&redirectUrl=${config.returnUrl}&requestId=${requestId}&requestType=captureWallet`;
    
    const signature = crypto.createHmac('sha256', config.secretKey)
      .update(rawSignature)
      .digest('hex');

    const paymentData = {
      partnerCode: config.partnerCode,
      partnerName: "Test Merchant",
      storeId: config.partnerCode,
      requestId: requestId,
      amount: amount,
      orderId: requestId,
      orderInfo: orderInfoText,
      redirectUrl: config.returnUrl,
      ipnUrl: config.ipnUrl,
      lang: 'vi',
      requestType: 'captureWallet',
      extraData: '',
      signature: signature
    };

    const response = await axios.post(config.endpoint, paymentData);
    
    res.json({
      success: true,
      message: 'Tạo thanh toán MoMo thành công',
      data: {
        ...response.data,
        paymentUrl: response.data.payUrl
      }
    });

  } catch (error) {
    console.error('MoMo create error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const handleReturn = async (req, res) => {
  try {
    const result = req.query;
    
    console.log('MoMo return:', result);
    
    if (result.resultCode == 0) {
      return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/success?orderId=${result.orderId}&method=momo&amount=${result.amount}`);
    } else {
      return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/failed?method=momo&reason=${encodeURIComponent(result.message || 'Unknown error')}`);
    }
  } catch (error) {
    console.error('MoMo return error:', error);
    return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/failed?method=momo&reason=${encodeURIComponent(error.message)}`);
  }
};

const handleIPN = async (req, res) => {
  try {
    const result = req.body;
    
    console.log('MoMo IPN:', result);

    res.status(200).json({
      message: 'IPN received successfully',
      resultCode: 0
    });
  } catch (error) {
    console.error('MoMo IPN error:', error);
    res.status(500).json({
      message: 'IPN error',
      resultCode: 99
    });
  }
};

const queryTransaction = async (req, res) => {
  res.json({ success: true, message: 'Query MoMo transaction endpoint' });
};

const refundTransaction = async (req, res) => {
  res.json({ success: true, message: 'Refund MoMo transaction endpoint' });
};

module.exports = {
  config,
  createPayment,
  handleReturn,
  handleIPN,
  queryTransaction,
  refundTransaction
};