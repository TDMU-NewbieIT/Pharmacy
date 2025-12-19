const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  id: Number,
  name: String,
  desc: String,
  image: String,
  price: Number,
  unit: String,
  discount: {
    type: Number,
    default: 0,
  },

  usage: { type: String },
  doctorAdvice: { type: String },
  indicators: { type: [String], default: [] },
  ingredients: { type: [String], default: [] },
  category: { type: String },
  brand: { type: String },

  comments: {
    type: [
      {
        name: String,
        phone: String,
        text: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    default: [],
  },
});

module.exports = mongoose.model("Product", productSchema);
