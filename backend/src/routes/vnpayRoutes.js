const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware'); 
const VNPayController = require('../controllers/VNPayController');

router.get('/vnpay-return', VNPayController.handleReturn);
router.get('/vnpay-ipn', VNPayController.handleIPN);

router.post('/create', requireAuth, VNPayController.createPayment);
router.get('/status/:orderId', requireAuth, VNPayController.checkPaymentStatus);
router.get('/banks', requireAuth, VNPayController.getBanks);
router.post('/cancel/:orderId', requireAuth, VNPayController.cancelOrder);
router.get('/history', requireAuth, VNPayController.getPaymentHistory);

module.exports = router;