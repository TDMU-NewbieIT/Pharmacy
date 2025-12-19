const Cart = require('../models/Cart');
const Product = require('../models/Product');

exports.addToCart = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ success: false, message: "Vui lòng đăng nhập lại." });
    }

    const { _id, quantity = 1 } = req.body;
    const userId = req.user._id;

    if (!_id) {
      return res.status(400).json({ success: false, message: "Thiếu ID sản phẩm" });
    }

    const product = await Product.findById(_id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Sản phẩm không tồn tại" });
    }

    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = new Cart({ user: userId, items: [] });
    }


    const existingItem = cart.items.find(
      (item) => item._id.toString() === _id
    );

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({
        _id: product._id,
        name: product.name,
        price: product.price,
        image: product.image || '',
        quantity: quantity
      });
    }

    await cart.save();

    const updatedCart = await Cart.findOne({ user: userId })
      .populate({ path: 'items._id', select: 'name price image discount' });

    if (!updatedCart) {
      throw new Error("Không thể tải lại giỏ hàng sau khi cập nhật.");
    }

    const items = updatedCart.items.map(item => {
      const product = item._id || {}; // Populated product
      const price = product.price || item.price || 0;
      const discount = product.discount || 0;
      // Calculate discounted price if discount exists
      const discountedPrice = discount > 0 ? price * (1 - discount / 100) : null;

      return {
        _id: product._id || item._id,
        name: product.name || item.name,
        price: price,
        discountedPrice: discountedPrice, // Return calculated price
        image: product.image || item.image,
        quantity: item.quantity
      };
    });

    const total = items.reduce((sum, item) => sum + item.quantity, 0);

    return res.status(200).json({
      success: true,
      items,
      total,
      message: "Thêm vào giỏ hàng thành công"
    });
  } catch (error) {
    console.error("LỖI CHI TIẾT addToCart:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ nội bộ (Server Error)"
    });
  }
};
exports.getCart = async (req, res) => {
  try {
    const userId = req.user._id;
    let cart = await Cart.findOne({ user: userId }).populate({
      path: 'items._id',
      select: 'name price image discount'
    });

    if (!cart) {
      cart = await Cart.create({ user: userId, items: [] });
    }

    const items = cart.items.map(item => {
      const product = item._id || {};
      const price = product.price || item.price || 0;
      const discount = product.discount || 0 || item._id?.discount; // Try nested populated if structure differs

      // Calculate discounted price
      const discountedPrice = discount > 0 ? price * (1 - discount / 100) : null;

      return {
        _id: item._id?._id || item._id,
        name: item.name || item._id?.name || 'Unknown Product',
        price: price,
        discountedPrice: discountedPrice,
        image: item.image || item._id?.image || '',
        quantity: item.quantity
      };
    }).filter(item => item._id);

    const total = items.reduce((sum, item) => sum + item.quantity, 0);

    return res.status(200).json({
      success: true,
      items,
      total,
      message: "Lấy giỏ hàng thành công"
    });
  } catch (error) {
    console.error("Lỗi getCart:", error);
    res.status(500).json({ success: false, message: "Lỗi Server" });
  }
};

exports.removeFromCart = async (req, res) => {
  try {
    const { _id } = req.body;
    const userId = req.user._id;

    const cart = await Cart.findOne({ user: userId });
    if (!cart) return res.status(404).json({ success: false, message: "Giỏ hàng không tồn tại" });

    cart.items = cart.items.filter(item => item._id.toString() !== _id);
    await cart.save();

    // Re-calculate totals
    const total = cart.items.reduce((sum, item) => sum + item.quantity, 0);

    return res.json({
      success: true,
      items: cart.items, // Return raw items, frontend can handle or we could re-populate
      total,
      message: "Đã xóa sản phẩm"
    });
  } catch (error) {
    console.error("Lỗi removeFromCart:", error);
    res.status(500).json({ success: false, message: "Lỗi Server" });
  }
};

exports.updateQuantity = async (req, res) => {
  try {
    const { _id, quantity } = req.body;
    const userId = req.user._id;
    const newQty = Number(quantity);

    if (!_id || isNaN(newQty) || newQty < 0) {
      return res.status(400).json({ success: false, message: "Dữ liệu không hợp lệ" });
    }

    const cart = await Cart.findOne({ user: userId });
    if (!cart) return res.status(404).json({ success: false, message: "Giỏ hàng không tồn tại" });

    const itemIndex = cart.items.findIndex(item => item._id.toString() === _id);

    if (itemIndex > -1) {
      if (newQty === 0) {
        cart.items.splice(itemIndex, 1);
      } else {
        cart.items[itemIndex].quantity = newQty;
      }
      await cart.save();
    } else {
      return res.status(404).json({ success: false, message: "Sản phẩm không có trong giỏ" });
    }

    const total = cart.items.reduce((sum, item) => sum + item.quantity, 0);

    return res.json({
      success: true,
      items: cart.items,
      total,
      message: "Cập nhật thành công"
    });

  } catch (error) {
    console.error("Lỗi updateQuantity:", error);
    res.status(500).json({ success: false, message: "Lỗi Server" });
  }
};