const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: '.env.local' });

async function verify() {
    const key = process.env.GEMINI_API_KEY;
    console.log("Key Prefix:", key ? key.substring(0, 5) : "MISSING");
    const genAI = new GoogleGenerativeAI(key);
    const models = [
        'gemini-1.5-flash-latest',
        'gemini-1.5-pro-latest',
        'gemini-pro',
        'gemini-2.0-flash-exp'
    ];

    for (const name of models) {
        try {
            console.log(`Verifying ${name}...`);
            const model = genAI.getGenerativeModel({ model: name });
            const result = await model.generateContent("Test");
            console.log(`✅ ${name}: Success`);
        } catch (e) {
            console.log(`❌ ${name}: ${e.message.split(' ')[0]} ${e.message.split(' ')[1]}`); // Short error
        }
    }
}

verify();
