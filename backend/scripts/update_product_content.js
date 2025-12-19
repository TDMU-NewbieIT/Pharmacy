
const mongoose = require('mongoose');
const Product = require('../src/models/Product');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const PRODUCTS_DATA = [
    {
        name: "Panadol",
        indicators: ["Giảm đau đầu, đau cơ", "Hạ sốt"],
        usage: "Uống 1-2 viên mỗi 4-6 giờ",
        ingredients: ["Paracetamol 500mg"]
    },
    {
        name: "Vitamin C",
        indicators: ["Tăng đề kháng", "Chống oxy hóa"],
        usage: "1 viên/ngày",
        ingredients: ["Vitamin C 1000mg"]
    },
    {
        name: "Berberin",
        indicators: ["Điều trị tiêu chảy", "Viêm ruột"],
        usage: "2-4 viên/lần",
        ingredients: ["Berberin"]
    }
];

const updateProducts = async () => {
    try {
        console.log("Connecting to MongoDB...", process.env.MONGO_URI);
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected.");

        const products = await Product.find();
        console.log(`Found ${products.length} products.`);

        for (const p of products) {
            // Find matching data (fuzzy match)
            const match = PRODUCTS_DATA.find(d => p.name.includes(d.name));
            if (match) {
                p.indicators = match.indicators;
                p.usage = match.usage;
                p.ingredients = match.ingredients;
                await p.save();
                console.log(`Updated ${p.name}`);
            } else if (!p.indicators || p.indicators.length === 0) {
                // Default
                p.indicators = ["Hỗ trợ điều trị và tăng cường sức khỏe"];
                await p.save();
                console.log(`Updated default for ${p.name}`);
            }
        }

        console.log("Done.");
        process.exit(0);
    } catch (error) {
        console.error("Error:", error);
        process.exit(1);
    }
};

updateProducts();
