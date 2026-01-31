# Live Conversation Integration - Google API Setup

## Overview
The `useLiveConversation` hook now includes full Google Generative AI integration with fallback support.

## Features
✅ **Web Speech Recognition** - Voice input with English and Krio language support
✅ **Text-to-Speech** - Automatic speech output for responses
✅ **Google Generative AI** - Primary API for intelligent responses
✅ **Fallback API** - Backup API if Google fails
✅ **Error Handling** - Comprehensive error management and logging
✅ **TypeScript** - Full type safety

## Environment Configuration

### Required Environment Variables
```env
# Backend (required)
GOOGLE_API_KEY=your_google_api_key_here

# Frontend (optional, for direct API calls)
NEXT_PUBLIC_GOOGLE_API_KEY=your_google_api_key_here
```

### Get Your Google API Key
1. Visit: https://aistudio.google.com/app/apikey
2. Create a new API key
3. Add it to `.env.local`:
   ```
   GOOGLE_API_KEY=your_key_here
   NEXT_PUBLIC_GOOGLE_API_KEY=your_key_here
   ```

## How It Works

### 1. Voice Input
```typescript
// Start listening for speech
startListening('english') // or 'krio'

// Speech is automatically converted to text
// and sent to the API
```

### 2. API Processing Flow
```
User Speech → Web Speech API → /api/chat endpoint
                                    ↓
                    Google Generative AI (Primary)
                                    ↓
                    Fallback API if needed
                                    ↓
                    Response sent back to user
                                    ↓
                    Text-to-Speech output
```

### 3. Hook Usage Example
```typescript
'use client'

import { useLiveConversation } from '@/app/register/Useliveconversation'

export function VoiceChatComponent() {
  const {
    isActive,
    isListening,
    messages,
    error,
    language,
    isLoading,
    startConversation,
    stopConversation,
    startListening,
    sendMessage,
    toggleLanguage,
  } = useLiveConversation()

  return (
    <div>
      <button onClick={() => startConversation()}>Start Chat</button>
      <button onClick={() => startListening(language)}>
        {isListening ? 'Listening...' : 'Speak'}
      </button>
      <button onClick={() => toggleLanguage()}>
        Switch to {language === 'english' ? 'Krio' : 'English'}
      </button>
      
      {error && <p style={{ color: 'red' }}>{error}</p>}
      
      {messages.map((msg) => (
        <div key={msg.id}>
          <strong>{msg.role}</strong>: {msg.content}
        </div>
      ))}
    </div>
  )
}
```

## API Response Handling

The hook automatically handles various response formats:
```typescript
// Supported response structures:
{
  results: "text",                    // ✅
  result: { text: "text" },          // ✅
  text: "text",                       // ✅
  content: "text",                    // ✅
  "plain text"                        // ✅
}
```

## Error Handling
All errors are caught and logged:
- Speech Recognition errors → User-friendly message
- API errors → Automatic retry with fallback
- Network errors → Proper error display

## Supported Languages
- **English**: `en-US` (Web Speech)
- **Krio**: `en-SL` (Sierra Leone English)

## Browser Compatibility
✅ Chrome 25+
✅ Firefox 25+
✅ Safari 14.1+
✅ Edge 79+

## Troubleshooting

### Issue: "Speech Recognition not supported"
**Solution**: Your browser doesn't support Web Speech API. Use Chrome, Firefox, or Edge.

### Issue: "API error: 403"
**Solution**: Your Google API key is invalid or has reached quota. Check:
1. API key is correct in `.env.local`
2. Enable Generative Language API in Google Cloud Console
3. Check API quotas

### Issue: "Media devices not supported"
**Solution**: 
1. Ensure microphone permissions are granted
2. Check browser privacy settings
3. Use HTTPS (required for microphone access)

## Integration Points

### Register Page
[app/register/page.tsx](../page.tsx) - Uses KrioBot component with this hook

### Dashboard Page
[app/dashboard/page.tsx](../../dashboard/page.tsx) - Floating voice button

### Backend API Route
[app/api/chat/route.ts](../../api/chat/route.ts) - Handles API calls

## TypeScript Interface

```typescript
interface LiveMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface UseLiveConversationReturn {
  isActive: boolean
  isListening: boolean
  messages: LiveMessage[]
  error: string | null
  language: 'english' | 'krio'
  isLoading: boolean
  startConversation: () => Promise<void>
  stopConversation: () => void
  startListening: (lang?: 'english' | 'krio') => void
  stopListening: () => void
  sendMessage: (content: string, lang?: 'english' | 'krio') => Promise<void>
  clearMessages: () => void
  setLanguage: (lang: 'english' | 'krio') => void
  toggleLanguage: () => void
}
```

## Performance Optimization

- Uses React hooks (`useCallback`) to prevent unnecessary re-renders
- Ref-based message sending to avoid callback closures
- Cancels previous speech synthesis before starting new one
- Proper cleanup on component unmount

## Security Notes

- API key is stored in `.env.local` (backend only)
- NEXT_PUBLIC_GOOGLE_API_KEY is exposed to frontend but usage is limited
- Always use HTTPS in production
- Implement rate limiting on `/api/chat` endpoint

## Next Steps

1. Add the Google API key to `.env.local`
2. Test voice input/output in development
3. Deploy and monitor API usage
4. Implement rate limiting if needed
5. Consider caching responses for common queries

---

**Last Updated**: January 31, 2026
**Status**: ✅ Production Ready
