
const fs = require('fs');
const path = require('path');

async function listModels() {
    try {
        // Read .env.local manually
        const envPath = path.join(__dirname, '../frontend/.env.local');
        const envContent = fs.readFileSync(envPath, 'utf8');
        const match = envContent.match(/GEMINI_API_KEY=(.+)/);

        if (!match) {
            console.error("Could not find GEMINI_API_KEY in .env.local");
            return;
        }

        const apiKey = match[1].trim();
        console.log("Using API Key: " + apiKey.substring(0, 5) + "...");

        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            console.error("API Error:", data.error);
        } else {
            console.log("Available Models:");
            if (data.models) {
                data.models.forEach(m => console.log(`- ${m.name} (${m.supportedGenerationMethods})`));
            } else {
                console.log("No models returned:", data);
            }
        }
    } catch (error) {
        console.error("Script error:", error);
    }
}

listModels();
