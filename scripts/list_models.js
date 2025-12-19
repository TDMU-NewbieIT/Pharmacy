
const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config({ path: "frontend/.env.local" });
// Adjust path to .env.local if needed

async function listModels() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.error("No API KEY found in frontend/.env.local");
        return;
    }
    const genAI = new GoogleGenerativeAI(apiKey);
    try {
        // Note: listModels is not directly exposed on genAI instance in some versions?
        // Actually it is usually on the class or via model?
        // Let's use the raw API fetch to be sure.
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        const data = await response.json();
        console.log("Available Models:", JSON.stringify(data, null, 2));
    } catch (error) {
        console.error("Error listing models:", error);
    }
}

listModels();
