const mongoose = require('mongoose');
require('dotenv').config();

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/pharmacy';

async function check() {
    try {
        await mongoose.connect(uri);
        const articles = await mongoose.connection.db.collection('articles').find().toArray();
        console.log('COUNT:', articles.length);
        articles.forEach(a => {
            console.log(`- TITLE: ${a.title}`);
            console.log(`  IMAGE: ${a.image}`);
        });
        await mongoose.disconnect();
    } catch (e) { console.error(e); }
}
check();
