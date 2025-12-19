const express = require('express');
const router = express.Router();

const VNPayController = require('../controllers/VNPayController');

const authMiddleware = require('../middleware/authMiddleware');

router.post('/vnpay/create', authMiddleware.protect, VNPayController.createPayment);
router.get('/vnpay/status/:orderId', authMiddleware.protect, VNPayController.checkPaymentStatus);
router.get('/vnpay/banks', authMiddleware.protect, VNPayController.getBanks);
router.post('/vnpay/cancel/:orderId', authMiddleware.protect, VNPayController.cancelOrder);
router.get('/vnpay/history', authMiddleware.protect, VNPayController.getPaymentHistory);

router.get('/vnpay-return', VNPayController.handleReturn);
router.get('/vnpay-ipn', VNPayController.handleIPN);

module.exports = router;