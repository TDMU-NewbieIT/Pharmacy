const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/OrderController');
const { protect, admin } = require('../middleware/authMiddleware');

router.use(protect);

const adminRoutes = express.Router();
adminRoutes.use(admin);

adminRoutes.get('/', OrderController.getAllOrdersByAdmin);
adminRoutes.get('/stats', OrderController.getOrderStats);
adminRoutes.get('/export', OrderController.exportOrders);
adminRoutes.post('/', OrderController.createOrderByAdmin);
adminRoutes.post('/batch', OrderController.batchUpdateOrdersByAdmin);
adminRoutes.put('/:orderId', OrderController.updateOrderStatusByAdmin);
adminRoutes.delete('/:orderId', OrderController.deleteOrderByAdmin);

router.use('/admin', adminRoutes);

router.post('/', OrderController.createOrder);
router.get('/', OrderController.getUserOrders);
router.get('/:orderId', OrderController.getOrder);
router.put('/:orderId/cancel', OrderController.cancelOrder);

module.exports = router;
