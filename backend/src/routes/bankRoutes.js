const express = require('express');
const router = express.Router();
const bankController = require('../controllers/bankController');
const { protect } = require('../middleware/authMiddleware');

router.get('/banks', protect, bankController.getSupportedBanks);

router.post('/generate-qr', protect, bankController.generateQRCode);

router.post('/confirm', (req, res) => {
  try {
    const { orderId, amount, status } = req.body;
    
    console.log("Payment confirmation:", req.body);
    
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Thiếu thông tin đơn hàng"
      });
    }
    
    res.json({
      success: true,
      message: "Đã ghi nhận xác nhận thanh toán",
      data: {
        orderId,
        amount,
        status: "confirmed",
        confirmedAt: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('Payment confirmation error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;