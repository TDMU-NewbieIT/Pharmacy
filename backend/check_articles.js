const mongoose = require('mongoose');
require('dotenv').config();

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/pharmacy';
console.log('Connecting to:', uri);

async function checkArticles() {
    try {
        await mongoose.connect(uri);
        console.log('Connected!');

        // Find existing model or create new one
        const Article = mongoose.models.Article || mongoose.model('Article', new mongoose.Schema({ strict: false }));

        const count = await Article.countDocuments();
        console.log('Total articles found:', count);

        if (count > 0) {
            const articles = await Article.find().sort({ createdAt: -1 }).limit(10);
            articles.forEach((a, i) => {
                console.log(`Article ${i + 1}:`);
                console.log(`- Title: ${a.title}`);
                console.log(`- Image: ${a.image || 'MISSING'}`);
                console.log(`- Category: ${a.category}`);
                console.log(`- Sections Count: ${a.sections ? a.sections.length : 0}`);
            });
        }

        await mongoose.disconnect();
        console.log('Disconnected.');
    } catch (err) {
        console.error('ERROR:', err);
    }
}

checkArticles();
