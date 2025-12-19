const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
require('dotenv').config({ path: '.env.local' });

async function test() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const tests = [
        { model: 'gemini-1.5-flash', version: 'v1' },
        { model: 'gemini-1.5-flash', version: 'v1beta' },
        { model: 'gemini-2.0-flash-exp', version: 'v1beta' }
    ];

    const results = [];

    for (const t of tests) {
        try {
            console.log(`Testing ${t.model} on ${t.version}...`);
            const model = genAI.getGenerativeModel({ model: t.model }, { apiVersion: t.version });
            const result = await model.generateContent("Hi");
            results.push({ ...t, status: 'success', text: result.response.text().substring(0, 20) });
        } catch (e) {
            results.push({ ...t, status: 'error', code: e.status, message: e.message });
        }
    }

    fs.writeFileSync('detailed-results.json', JSON.stringify(results, null, 2));
}

test();
