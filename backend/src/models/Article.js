const mongoose = require("mongoose");

const sectionSchema = new mongoose.Schema({
    type: { type: String, enum: ["text", "image", "heading"], required: true },
    content: { type: String, required: true }, // For text/heading: value; For image: URL
    caption: { type: String }, // Optional caption for images
});

const articleSchema = new mongoose.Schema({
    title: { type: String, required: true },
    slug: { type: String, unique: true },
    category: { type: String, required: true },
    desc: { type: String, required: true },
    image: { type: String, required: true }, // Main thumbnail
    sections: [sectionSchema], // Structured long content
    author: { type: String, default: "Dược sĩ Benzen" },
    views: { type: Number, default: 0 },
    comments: {
        type: [
            {
                name: String,
                phone: String,
                text: String,
                rating: { type: Number, default: 5 },
                createdAt: { type: Date, default: Date.now },
            },
        ],
        default: [],
    },
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Article", articleSchema);
