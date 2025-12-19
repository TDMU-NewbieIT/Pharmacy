const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
require('dotenv').config({ path: '.env.local' });

async function test() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const modelNames = ['gemini-1.5-flash', 'gemini-1.5-flash-8b', 'gemini-1.5-pro', 'gemini-pro', 'gemini-2.0-flash-exp'];
    const results = [];

    for (const name of modelNames) {
        try {
            console.log(`Testing ${name}...`);
            const model = genAI.getGenerativeModel({ model: name });
            const result = await model.generateContent("Hello");
            const text = result.response.text();
            results.push({ name, status: 'success', text: text.substring(0, 50) });
        } catch (e) {
            results.push({ name, status: 'error', error: e.message });
        }
    }

    fs.writeFileSync('model-results.json', JSON.stringify(results, null, 2));
    console.log('Results written to model-results.json');
}

test();
