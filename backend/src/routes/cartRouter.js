const express = require("express");
const router = express.Router();
const CartController = require("../controllers/CartController");
const { requireAuth } = require("../middleware/authMiddleware");

// Lấy giỏ hàng
router.get("/", requireAuth, CartController.getCart);

// Thêm sản phẩm vào giỏ hàng
router.post("/", requireAuth, CartController.addToCart);

// Xóa sản phẩm khỏi giỏ hàng
router.post("/remove", requireAuth, CartController.removeFromCart);

// Cập nhật số lượng
router.post("/update-quantity", requireAuth, CartController.updateQuantity);
// router.post("/update-quantity", requireAuth, CartController.updateQuantity);

// Cập nhật số lượng (legacy PUT)
router.put("/:productId", requireAuth, async (req, res) => {
  // Map PUT request to updateQuantity controller logic if needed, 
  // or just redirect to the POST /update-quantity method
  req.body._id = req.params.productId;
  return CartController.updateQuantity(req, res);
});

module.exports = router;