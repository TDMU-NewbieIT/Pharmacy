const fetch = require('node-fetch');

async function testKey() {
    const apiKey = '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';
    console.log("Testing API Key:", apiKey.substring(0, 8) + "...");

    try {
        const response = await fetch("https://api-inference.huggingface.co/models/gpt2", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                inputs: "Hello",
                parameters: { max_new_tokens: 5 }
            })
        });

        if (response.status === 200) {
            console.log("✅ API Key is VALID. GPT2 responded.");
            const data = await response.json();
            console.log("Response:", JSON.stringify(data));
        } else {
            console.log(`❌ FAILED. Status: ${response.status}`);
            const text = await response.text();
            console.log("FULL ERROR:", text);
        }
    } catch (error) {
        console.error("❌ Network Error:", error.message);
    }
}

testKey();
