// routes/products.js
const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const upload = require("../middleware/upload");

// GET all products
router.get("/", async (req, res) => {
  try {
    const { q, page = 1, limit = 100, sort, category, brand, minPrice, maxPrice } = req.query;

    let query = {};

    // Text search
    if (q) {
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { desc: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
        { brand: { $regex: q, $options: 'i' } }
      ];
    }

    // Apply filters
    if (category) {
      query.category = category;
    }

    if (brand) {
      query.brand = brand;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Build sort options
    let sortOptions = {};
    switch (sort) {
      case 'price-asc':
        sortOptions.price = 1;
        break;
      case 'price-desc':
        sortOptions.price = -1;
        break;
      case 'name-asc':
        sortOptions.name = 1;
        break;
      case 'name-desc':
        sortOptions.name = -1;
        break;
      case 'newest':
        sortOptions.createdAt = -1;
        break;
      default:
        sortOptions.createdAt = -1;
    }

    const products = await Product.find(query)
      .sort(sortOptions)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Product.countDocuments(query);

    res.json({
      products,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET product by ID (multiple endpoints for compatibility)
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product)
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Alternative endpoint for product by ID
router.get("/id/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product)
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create new product
router.post("/", upload.single("image"), async (req, res) => {
  try {
    const product = new Product({
      name: req.body.name,
      desc: req.body.desc,
      price: req.body.price,
      discount: req.body.discount,
      unit: req.body.unit,
      category: req.body.category,
      brand: req.body.brand,
      ingredients: req.body.ingredients ? JSON.parse(req.body.ingredients) : [],
      usage: req.body.usage,
      doctorAdvice: req.body.doctorAdvice,
      indicators: req.body.indicators ? JSON.parse(req.body.indicators) : [],
      quantity: req.body.quantity,
      image: req.file ? `/uploads/${req.file.filename}` : null,
    });

    const saved = await product.save();
    res.json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT update product
router.put("/:id", upload.single("image"), async (req, res) => {
  try {
    const updates = {
      name: req.body.name,
      desc: req.body.desc,
      price: req.body.price,
      discount: req.body.discount,
      unit: req.body.unit,
      category: req.body.category,
      brand: req.body.brand,
      ingredients: req.body.ingredients ? JSON.parse(req.body.ingredients) : [],
      usage: req.body.usage,
      doctorAdvice: req.body.doctorAdvice,
      indicators: req.body.indicators ? JSON.parse(req.body.indicators) : [],
      quantity: req.body.quantity,
    };

    if (req.file) updates.image = `/uploads/${req.file.filename}`;

    const updated = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE product
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted)
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    res.json({ message: "Đã xóa thành công" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// BATCH DELETE products
router.delete("/admin/batch", async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ message: "Danh sách ID không hợp lệ" });
    }
    const result = await Product.deleteMany({ _id: { $in: ids } });
    res.json({ message: `Đã xóa thành công ${result.deletedCount} sản phẩm` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// BATCH UPDATE products
router.post("/admin/batch", async (req, res) => {
  try {
    const { ids, updates } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ message: "Danh sách ID không hợp lệ" });
    }
    const result = await Product.updateMany(
      { _id: { $in: ids } },
      { $set: updates }
    );
    res.json({ message: `Đã cập nhật thành công ${result.modifiedCount} sản phẩm` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST add comment to product
router.post("/:id/comments", async (req, res) => {
  try {
    const { name, phone, text } = req.body;
    if (!text || !text.trim())
      return res
        .status(400)
        .json({ message: "Nội dung bình luận không được để trống" });

    const product = await Product.findById(req.params.id);
    if (!product)
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });

    const comment = {
      name: name || "Khách",
      phone: phone || "",
      text: text.trim(),
      createdAt: new Date(),
    };
    product.comments = product.comments || [];
    product.comments.push(comment);
    await product.save();

    res.status(201).json({ success: true, comment });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET product reviews
router.get("/:id/reviews", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product)
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });

    res.json(product.comments || []);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST add review to product
router.post("/:id/reviews", async (req, res) => {
  try {
    const { name, phone, email, rating, title, text } = req.body;

    if (!text || !text.trim())
      return res
        .status(400)
        .json({ message: "Nội dung đánh giá không được để trống" });

    if (!rating || rating < 1 || rating > 5)
      return res
        .status(400)
        .json({ message: "Vui lòng chọn số sao từ 1 đến 5" });

    const product = await Product.findById(req.params.id);
    if (!product)
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });

    const review = {
      name: name || "Khách",
      phone: phone || "",
      email: email || "",
      rating: Number(rating),
      title: title || "",
      text: text.trim(),
      createdAt: new Date(),
    };

    product.reviews = product.reviews || [];
    product.reviews.push(review);
    await product.save();

    res.status(201).json({ success: true, review });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET filter options (categories and brands)
router.get("/filters/options", async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    const brands = await Product.distinct('brand');

    res.json({
      categories: categories.filter(c => c && c.trim() !== ''),
      brands: brands.filter(b => b && b.trim() !== '')
    });

  } catch (error) {
    console.error('Error fetching filters:', error);
    res.status(500).json({ error: 'Lỗi lấy bộ lọc' });
  }
});

// GET search suggestions
router.get("/search/suggestions", async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return res.json([]);
    }

    const products = await Product.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } }
      ]
    })
      .select('name category price image unit')
      .limit(10);

    res.json(products);
  } catch (error) {
    console.error('Error fetching suggestions:', error);
    res.status(500).json({ error: 'Lỗi lấy gợi ý' });
  }
});

module.exports = router;