const mongoose = require('mongoose');
require('dotenv').config();

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/pharmacy';

async function checkProducts() {
    try {
        await mongoose.connect(uri);
        const Product = mongoose.model('Product', new mongoose.Schema({ strict: false }));
        const products = await Product.find().limit(5);
        console.log(JSON.stringify(products, null, 2));

        const categories = await Product.distinct('category');
        console.log('Categories:', categories);

        const brands = await Product.distinct('brand');
        console.log('Brands:', brands);

        await mongoose.disconnect();
    } catch (err) {
        console.error(err);
    }
}

checkProducts();
