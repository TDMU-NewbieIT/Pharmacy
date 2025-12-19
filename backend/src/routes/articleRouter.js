const express = require("express");
const router = express.Router();
const Article = require("../models/Article");

// Get all articles
router.get("/", async (req, res) => {
    try {
        const { category } = req.query;
        const filter = category ? { category } : {};
        const articles = await Article.find(filter).sort({ createdAt: -1 });
        res.json(articles);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get article by ID
router.get("/:id", async (req, res) => {
    try {
        const article = await Article.findById(req.params.id);
        if (!article) return res.status(404).json({ message: "Không tìm thấy bài viết" });
        res.json(article);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Add comment to article
router.post("/:id/comment", async (req, res) => {
    try {
        const { name, phone, text, rating } = req.body;
        const article = await Article.findById(req.params.id);
        if (!article) return res.status(404).json({ message: "Không tìm thấy bài viết" });

        article.comments.push({ name, phone, text, rating });
        await article.save();
        res.status(201).json(article);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
