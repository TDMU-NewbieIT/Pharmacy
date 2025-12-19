const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: '.env.local' });

async function test() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const modelNames = ['gemini-1.5-flash', 'gemini-1.5-flash-8b', 'gemini-1.5-pro', 'gemini-pro', 'gemini-2.0-flash-exp'];

    for (const name of modelNames) {
        try {
            console.log(`Testing ${name}...`);
            const model = genAI.getGenerativeModel({ model: name });
            const result = await model.generateContent("Hello");
            console.log(`✅ ${name} Success: ${result.response.text().substring(0, 20)}`);
        } catch (e) {
            console.log(`❌ ${name} Failed: ${e.message.substring(0, 100)}`);
        }
    }
}

test();
