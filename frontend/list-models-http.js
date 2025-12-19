const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: '.env.local' });

async function listModels() {
    console.log("Checking API key...");
    if (!process.env.GEMINI_API_KEY) {
        console.error("❌ GEMINI_API_KEY is missing in .env.local");
        return;
    }
    console.log("Key found (ends with " + process.env.GEMINI_API_KEY.slice(-4) + ")");

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    try {
        // We need to use the model manager to list models
        // NOTE: The SDK structure might be slightly different depending on version.
        // Usually it's genAI.listModels() directly or via a manager.

        console.log("Fetching model list...");
        // In newer SDKs, listModels is not directly on genAI, but let's try standard approach or fallback
        // The GoogleGenerativeAI class usually doesn't expose listModels directly in the node SDK.
        // Pass. We'll try to use the REST API manually if SDK fails, but let's try a direct request first using fetch.

        const apiKey = process.env.GEMINI_API_KEY;
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.models) {
            console.log("\n✅ AVAILABLE MODELS:");
            data.models.forEach(m => {
                if (m.supportedGenerationMethods.includes('generateContent')) {
                    console.log(`- ${m.name.replace('models/', '')}`);
                }
            });
        } else {
            console.log("❌ Failed to list models via HTTP:", JSON.stringify(data, null, 2));
        }

    } catch (error) {
        console.error("❌ Error:", error.message);
    }
}

listModels();
