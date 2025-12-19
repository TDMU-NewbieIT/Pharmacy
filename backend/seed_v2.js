const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/pharmacy';

async function seedData() {
    try {
        console.log('Connecting to:', uri);
        await mongoose.connect(uri);
        const Product = mongoose.model('Product', new mongoose.Schema({
            name: String,
            category: String,
            brand: String,
            discount: Number
        }, { strict: false }));

        const products = await Product.find();
        console.log(`Found ${products.length} products.`);

        const mapping = [
            { keywords: ['Vitamin', 'Omega', 'Sâm', 'Bổ', 'Ceb', 'Siro'], category: 'Thực phẩm chức năng', brand: 'Benzen Health' },
            { keywords: ['Kem', 'Sữa rửa mặt', 'Serum', 'Mỹ phẩm', 'Son'], category: 'Dược mỹ phẩm', brand: 'Benzen Beauty' },
            { keywords: ['Bàn chải', 'Kem đánh răng', 'Dầu gội', 'Xà phòng'], category: 'Chăm sóc cá nhân', brand: 'Benzen Care' },
        ];

        let updatedCount = 0;
        for (const p of products) {
            let matched = false;
            for (const item of mapping) {
                if (item.keywords.some(k => p.name.toLowerCase().includes(k.toLowerCase()))) {
                    p.category = item.category;
                    p.brand = item.brand;
                    matched = true;
                    break;
                }
            }
            if (!matched) {
                p.category = 'Khác';
                p.brand = 'Thương hiệu Việt';
            }

            // Random discount for promotions page testing
            if (updatedCount % 3 === 0) {
                p.discount = 15;
            }

            await p.save();
            updatedCount++;
        }

        console.log(`Success: Updated ${updatedCount} products.`);
        await mongoose.disconnect();
    } catch (err) {
        console.error('Error:', err);
    }
}

seedData();
