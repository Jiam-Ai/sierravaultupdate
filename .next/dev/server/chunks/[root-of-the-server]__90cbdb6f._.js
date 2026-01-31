module.exports = [
"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[project]/app/api/chat/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "POST",
    ()=>POST
]);
async function POST(request) {
    try {
        const { prompt, language } = await request.json();
        if (!prompt) {
            return new Response(JSON.stringify({
                error: "Missing prompt"
            }), {
                status: 400,
                headers: {
                    "Content-Type": "application/json"
                }
            });
        }
        // Get API key from environment variables
        const googleApiKey = ("TURBOPACK compile-time value", "AIzaSyDA9CsCA_TA4X-hAEIhdfoVqrwqJK2v0Ko") || process.env.GOOGLE_API_KEY;
        if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
        ;
        // Try Google Generative AI first if API key is available
        if ("TURBOPACK compile-time truthy", 1) {
            try {
                const googleResponse = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        contents: [
                            {
                                parts: [
                                    {
                                        text: prompt
                                    }
                                ]
                            }
                        ],
                        generationConfig: {
                            temperature: 0.7,
                            topK: 40,
                            topP: 0.95,
                            maxOutputTokens: 1024
                        }
                    })
                });
                if (googleResponse.ok) {
                    const googleData = await googleResponse.json();
                    const content = googleData.candidates?.[0]?.content?.parts?.[0]?.text || '';
                    if (content) {
                        return new Response(JSON.stringify({
                            status: 'success',
                            results: content,
                            source: 'google-generative-ai',
                            language: language || 'english'
                        }), {
                            status: 200,
                            headers: {
                                'Content-Type': 'application/json'
                            }
                        });
                    }
                }
            } catch (googleErr) {
                console.error('Google API Error:', googleErr);
            // Fall through to backup API
            }
        }
        // Fallback: Use the public API
        const backupResponse = await fetch(`https://omegatech-api.dixonomega.tech/api/ai/gpt?question=${encodeURIComponent(prompt)}`, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            }
        });
        if (!backupResponse.ok) {
            const errorText = await backupResponse.text();
            console.error("Backup API Error:", backupResponse.status, errorText);
            return new Response(JSON.stringify({
                error: `API returned ${backupResponse.status}`,
                details: errorText
            }), {
                status: backupResponse.status,
                headers: {
                    "Content-Type": "application/json"
                }
            });
        }
        const data = await backupResponse.json();
        return new Response(JSON.stringify(data), {
            status: 200,
            headers: {
                "Content-Type": "application/json"
            }
        });
    } catch (error) {
        console.error("Chat API Error:", error);
        return new Response(JSON.stringify({
            error: "Failed to process request",
            message: error?.message || "Unknown error"
        }), {
            status: 500,
            headers: {
                "Content-Type": "application/json"
            }
        });
    }
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__90cbdb6f._.js.map