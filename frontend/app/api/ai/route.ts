import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import util from 'util';
import path from 'path';

// --- CONFIGURATION ---
const DEFAULT_PROVIDER = 'ollama'; // Switched to 'ollama' due to HF stability issues
const DEFAULT_HF_MODEL = 'Qwen/Qwen2.5-1.5B-Instruct';
const DEFAULT_OLLAMA_MODEL = 'qwen2.5:7b'; // Auto-detected from user system
const DEFAULT_OLLAMA_URL = 'http://127.0.0.1:11434';

const execPromise = util.promisify(exec);

// --- PROVIDER HANDLERS ---

const FALLBACK_HF_KEY = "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";

async function generateHuggingFace(query: string, apiKey: string) {
    // Force use of fallback key if Env var is missing or empty
    const validKey = apiKey || FALLBACK_HF_KEY;
    if (!validKey) throw new Error("Missing HUGGINGFACE_API_KEY");

    // Standard Message API (OpenAI Compatible)
    const response = await fetch("https://router.huggingface.co/hf-inference/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${validKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: DEFAULT_HF_MODEL,
            messages: [{ role: "user", content: query }],
            max_tokens: 1024
        })
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`Hugging Face API Error: ${response.status}. (Service unstable, recommend swapping to Ollama)`);
    }

    const result = await response.json();
    return result.choices?.[0]?.message?.content || JSON.stringify(result);
}

async function generateOllama(query: string, baseUrl: string) {
    const response = await fetch(`${baseUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model: DEFAULT_OLLAMA_MODEL,
            prompt: query,
            stream: false
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        let errorMsg = `Ollama API Error: ${response.status}`;
        try {
            // Ollama returns JSON error: { "error": "model 'mistral' not found, try pulling it first" }
            const jsonErr = JSON.parse(errorText);
            if (jsonErr.error) errorMsg += ` - ${jsonErr.error}`;
        } catch (e) {
            errorMsg += ` - ${errorText}`;
        }
        throw new Error(errorMsg);
    }

    const result = await response.json();
    return result.response;
}

async function generateGeminiLegacy(query: string) {
    // Wrapper Workaround: Execute standalone script to bypass Next.js fetch/env issues
    const wrapperPath = path.join(process.cwd(), 'gemini-wrapper.js');
    const modelsToTry = ['gemini-1.5-flash-latest', 'gemini-1.5-pro-latest'];

    // Escape quotes in query for command line
    const safeQuery = query.replace(/"/g, '\\"');

    for (const modelName of modelsToTry) {
        try {
            const { stdout } = await execPromise(`node "${wrapperPath}" "${modelName}" "${safeQuery}"`, {
                env: process.env
            });
            const result = JSON.parse(stdout);
            if (result.success && result.text) return result.text;
        } catch (e: any) {
            console.error(`Gemini Legacy (${modelName}) failed:`, e.message);
        }
    }
    throw new Error("All Gemini models failed.");
}

// --- MAIN ROUTE ---

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { query, conversationId } = body;

        // 1. Determine Provider
        // Access env var directly or default to 'ollama'
        const provider = process.env.AI_PROVIDER || DEFAULT_PROVIDER;
        console.log(`[AI API] Using Provider: ${provider.toUpperCase()}`);

        let responseText = "";
        let usedProvider = provider;

        try {
            switch (provider.toLowerCase()) {
                case 'huggingface':
                    responseText = await generateHuggingFace(query, process.env.HUGGINGFACE_API_KEY || "");
                    break;
                case 'ollama':
                    responseText = await generateOllama(query, process.env.OLLAMA_BASE_URL || DEFAULT_OLLAMA_URL);
                    break;
                case 'gemini':
                    responseText = await generateGeminiLegacy(query);
                    break;
                default:
                    throw new Error(`Unknown provider: ${provider}`);
            }
        } catch (e: any) {
            console.error(`[AI API] Primary Provider (${provider}) Failed:`, e.message);
            // Fallback to extraction if AI fails
            // DIRECT FAIL - No Smart Fallback
            return NextResponse.json({
                success: false,
                error: `Chi tiết lỗi: ${e.message}`,
                isAIError: true
            }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            data: {
                response: responseText,
                provider: usedProvider,
                conversationId: conversationId || `conv_${Date.now()}`,
                timestamp: new Date().toISOString()
            }
        });

    } catch (error: any) {
        console.error('[AI API] GLOBAL ERROR:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
