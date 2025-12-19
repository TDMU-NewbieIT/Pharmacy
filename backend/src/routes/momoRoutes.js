const express = require('express');
const router = express.Router();
const momoController = require('../controllers/MoMoController');
const { protect } = require('../middleware/authMiddleware');

console.log("=== MOMO ROUTES DEBUG ===");
console.log("momoController keys:", Object.keys(momoController));

router.get('/return', momoController.handleReturn);
router.get('/ipn', momoController.handleIPN);

router.use(protect);

router.post('/create', momoController.createPayment);
router.get('/query', momoController.queryTransaction);
router.post('/refund', momoController.refundTransaction);

router.get('/test', (req, res) => {
  res.json({ success: true, message: "MoMo routes working!" });
});

console.log("MoMo routes registered:");
console.log("  GET  /api/momo/return");
console.log("  GET  /api/momo/ipn");
console.log("  POST /api/momo/create");
console.log("  GET  /api/momo/query");
console.log("  POST /api/momo/refund");

module.exports = router;