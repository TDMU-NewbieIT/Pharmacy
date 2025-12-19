const mongoose = require("mongoose");

const pharmacySchema = new mongoose.Schema({
    name: { type: String, required: true },
    address: { type: String, required: true },
    phone: { type: String },
    hours: { type: String, default: "08:00 - 22:00" },
    city: { type: String, required: true },
    district: { type: String },
    coordinates: {
        lat: Number,
        lng: Number,
    },
    mapUrl: { type: String }, // For iframe or direct link
});

module.exports = mongoose.model("Pharmacy", pharmacySchema);
