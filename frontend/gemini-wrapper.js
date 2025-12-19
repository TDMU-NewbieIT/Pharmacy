const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: '.env.local' });

async function generate() {
    const modelName = process.argv[2];
    const prompt = process.argv[3];

    if (!modelName || !prompt) {
        console.error("Usage: node gemini-wrapper.js <model> <prompt>");
        process.exit(1);
    }

    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // Use verified working model name logic
        // force gemini-1.5-flash-latest if passed

        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        const response = result.response.text();

        console.log(JSON.stringify({ success: true, text: response }));
    } catch (e) {
        console.log(JSON.stringify({ success: false, error: e.message }));
    }
}

generate();
