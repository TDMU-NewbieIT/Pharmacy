
const fs = require('fs');
const path = require('path');

async function testModel(apiKey, modelName) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: "Hello" }] }]
            })
        });
        const data = await response.json();
        if (response.ok) {
            console.log(`✅ ${modelName}: SUCCESS`);
            return true;
        } else {
            console.log(`❌ ${modelName}: FAILED (${response.status}) - ${data.error?.message || JSON.stringify(data)}`);
            return false;
        }
    } catch (e) {
        console.log(`❌ ${modelName}: NETWORK ERROR - ${e.message}`);
        return false;
    }
}

async function run() {
    const envPath = path.join(__dirname, '../frontend/.env.local');
    const envContent = fs.readFileSync(envPath, 'utf8');
    const match = envContent.match(/GEMINI_API_KEY=(.+)/);

    if (!match) {
        console.error("No API KEY found");
        return;
    }
    const apiKey = match[1].trim();

    const candidates = [
        "gemini-1.5-flash",
        "gemini-1.5-flash-latest",
        "gemini-1.5-pro",
        "gemini-pro",
        "gemini-2.0-flash-exp",
        "gemini-2.0-flash"
    ];

    console.log("Testing models...");
    for (const model of candidates) {
        await testModel(apiKey, model);
        // Small delay to avoid rate limit spikes
        await new Promise(r => setTimeout(r, 1000));
    }
}

run();
