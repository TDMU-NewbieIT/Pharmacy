const express = require("express");
const router = express.Router();
const Pharmacy = require("../models/Pharmacy");

// Get all pharmacies
router.get("/", async (req, res) => {
    try {
        const { city, district, q } = req.query;
        let query = {};

        if (city) query.city = city;
        if (district) query.district = district;
        if (q) {
            query.$or = [
                { name: { $regex: q, $options: "i" } },
                { address: { $regex: q, $options: "i" } },
            ];
        }

        const pharmacies = await Pharmacy.find(query);
        res.json(pharmacies);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
