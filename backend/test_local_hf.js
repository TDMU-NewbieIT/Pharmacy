const fetch = require('node-fetch');

async function testLocalApi() {
    console.log("Testing Local API for Hugging Face...");
    try {
        const response = await fetch("http://localhost:3000/api/ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                query: "Hello AI, are you Hugging Face?",
                conversationId: "test-conv"
            })
        });

        const data = await response.json();
        console.log("Status:", response.status);
        if (data.success) {
            console.log("✅ API Success!");
            console.log("Provider:", data.data.provider);
            console.log("Response:", data.data.response.substring(0, 100) + "...");
        } else {
            console.log("❌ API Failed:", data.error);
        }
    } catch (error) {
        console.error("❌ Network Error:", error.message);
    }
}

testLocalApi();
