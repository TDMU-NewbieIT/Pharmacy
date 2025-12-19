const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
require('dotenv').config({ path: '.env.local' });

async function test() {
    // PASSING v1 AS API VERSION
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Actually, the SDK doesn't have a direct option in constructor for v1 in this version sometimes?
    // Let's check the constructor options.

    const modelNames = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro'];
    const results = [];

    for (const name of modelNames) {
        try {
            console.log(`Testing ${name}...`);
            // Try to force name or something?
            const model = genAI.getGenerativeModel({ model: name });
            const result = await model.generateContent("Hello");
            results.push({ name, status: 'success', text: result.response.text() });
        } catch (e) {
            results.push({ name, status: 'error', error: e.message });
        }
    }

    fs.writeFileSync('model-results-v1.json', JSON.stringify(results, null, 2));
}

test();
