export async function POST(request: Request) {
  try {
    const { prompt, language } = await request.json()

    if (!prompt) {
      return new Response(JSON.stringify({ error: "Missing prompt" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    // Get API key from environment variables
    const googleApiKey = process.env.NEXT_PUBLIC_GOOGLE_API_KEY || process.env.GOOGLE_API_KEY
    
    if (!googleApiKey) {
      console.warn("No Google API key found, falling back to public API")
    }

    // Try Google Generative AI first if API key is available
    if (googleApiKey) {
      try {
        const googleResponse = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: prompt,
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 1024,
              },
            }),
          }
        )

        if (googleResponse.ok) {
          const googleData = await googleResponse.json()
          const content = googleData.candidates?.[0]?.content?.parts?.[0]?.text || ''
          
          if (content) {
            return new Response(
              JSON.stringify({
                status: 'success',
                results: content,
                source: 'google-generative-ai',
                language: language || 'english',
              }),
              {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              }
            )
          }
        }
      } catch (googleErr) {
        console.error('Google API Error:', googleErr)
        // Fall through to backup API
      }
    }

    // Fallback: Use the public API
    const backupResponse = await fetch(
      `https://omegatech-api.dixonomega.tech/api/ai/gpt?question=${encodeURIComponent(prompt)}`,
      {
        method: "GET",
        headers: {
          "Accept": "application/json",
        },
      }
    )

    if (!backupResponse.ok) {
      const errorText = await backupResponse.text()
      console.error("Backup API Error:", backupResponse.status, errorText)
      return new Response(
        JSON.stringify({
          error: `API returned ${backupResponse.status}`,
          details: errorText,
        }),
        {
          status: backupResponse.status,
          headers: { "Content-Type": "application/json" },
        }
      )
    }

    const data = await backupResponse.json()
    
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  } catch (error: any) {
    console.error("Chat API Error:", error)
    return new Response(
      JSON.stringify({
        error: "Failed to process request",
        message: error?.message || "Unknown error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    )
  }
}
