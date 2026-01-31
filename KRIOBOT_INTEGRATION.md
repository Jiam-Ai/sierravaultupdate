# Krio Bot Integration Guide

## Overview
The Krio Bot is a multilingual voice assistant component that integrates seamlessly with both the registration page and authenticated dashboard. It supports English and Krio languages with text and voice modes.

## Architecture

### Components Created

1. **Hooks** (`/hooks/`)
   - `useSpeech.ts` - Web Speech API integration for voice recognition and synthesis
   - `useChat.ts` - API communication and message state management

2. **Components** (`/components/`)
   - `kriobot.tsx` - Main KrioBot UI component with modal support

### Key Files Modified

- `/app/register/page.tsx` - Added KrioBot modal integration
- `/app/dashboard/page.tsx` - Added floating voice assistant button
- `/middleware.ts` - Already configured for `/api/chat` route

## Feature Set

### Modes
- **Text Mode**: Type and send messages
- **Voice Mode**: Speak and receive responses

### Languages
- **English**: en-US locale
- **Krio**: en-SL locale (Sierra Leone)

### Features
- Real-time speech recognition
- Text-to-speech responses
- Markdown support for formatted responses
- Error handling and fallbacks
- Loading states and animations

## Usage in Register Page

```tsx
// Import
import { KrioBot } from "@/components/kriobot"

// State management
const [showKrioBot, setShowKrioBot] = useState(false)

// Toggle button
onClick={() => setShowKrioBot(!showKrioBot)}

// Modal implementation
{showKrioBot && (
  <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
    <div className="w-full max-w-xl h-96 rounded-2xl shadow-2xl">
      <KrioBot
        isOpen={true}
        onClose={() => setShowKrioBot(false)}
        defaultLanguage="english"
      />
    </div>
  </div>
)}
```

## Usage in Dashboard

```tsx
// Floating button + modal implementation
<button
  onClick={() => setShowVoiceBot(!showVoiceBot)}
  className="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-teal-600 hover:bg-teal-700 shadow-lg shadow-teal-600/20 text-white transition-all hover:scale-110 z-40"
  title="Voice Assistant (Krio/English)"
>
  <Mic className="h-6 w-6" />
</button>

{showVoiceBot && (
  <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-end md:items-center justify-center z-50 p-4">
    <div className="w-full max-w-2xl h-screen md:h-96 rounded-t-2xl md:rounded-2xl shadow-2xl">
      <KrioBot
        isOpen={true}
        onClose={() => setShowVoiceBot(false)}
        defaultLanguage="english"
      />
    </div>
  </div>
)}
```

## API Integration

### Endpoint
- **Route**: `/api/chat`
- **Method**: `POST`
- **Auth**: Protected (but `/api/chat` is whitelisted in middleware)

### Request
```json
{
  "prompt": "user question or message",
  "language": "english" | "krio"
}
```

### Response
```json
{
  "statusCode": 200,
  "status": true,
  "creator": "OMEGATECH",
  "results": "Assistant response text",
  "credit": "OMEGATECH",
  "timestamp": "2026-01-31T03:33:08.321Z",
  "attribution": "@Omegatech-01"
}
```

## Browser Compatibility

### Required APIs
- Web Speech Recognition API
- Web Speech Synthesis API
- Fetch API

### Browser Support
- Chrome/Edge: Full support
- Firefox: Full support (limited on some versions)
- Safari: Partial support
- Mobile browsers: Varies by platform

## Error Handling

The component gracefully handles:
- Speech recognition not supported
- Microphone access denied
- Network errors
- API failures
- Language switching during active recognition

## Styling

### Color Scheme
- Primary: `teal-600` (#0d9488)
- Secondary: `slate-800` (#1e293b)
- Accent: `teal-500` (#14b8a6)

### Responsive Design
- Mobile: Full-screen modal (bottom-aligned)
- Desktop: Centered modal with max-width-2xl
- Floating button: Fixed position on dashboard

## Props

### KrioBot Component
```typescript
interface KrioBotProps {
  onClose?: () => void              // Callback when closing bot
  defaultLanguage?: "english" | "krio"  // Default language (english)
  isOpen?: boolean                  // Control visibility (true)
}
```

## State Management

### useChat Hook
```typescript
{
  messages: Message[]       // Chat history
  isLoading: boolean        // Loading state
  error: string | null      // Error message
  sendMessage: Function     // Send message function
  clearMessages: Function   // Clear chat history
}
```

### useSpeech Hook
```typescript
{
  isListening: boolean      // Currently listening
  transcript: string        // Speech recognition result
  isSupported: boolean      // Browser support check
  error: string | null      // Error message
  language: "english" | "krio"
  startListening: Function  // Start voice input
  stopListening: Function   // Stop voice input
  resetTranscript: Function // Clear transcript
  speak: Function           // Text-to-speech output
}
```

## Performance Considerations

1. **Lazy Loading**: Component only renders when `isOpen={true}`
2. **Memoization**: Callbacks wrapped with `useCallback`
3. **API Caching**: Consider implementing response caching for repeated queries
4. **Audio Processing**: Browser handles speech processing natively

## Accessibility

- Keyboard navigation support
- ARIA labels for screen readers
- High contrast text colors
- Clear visual feedback for interactions
- Error messages in plain language

## Future Enhancements

1. **Conversation History**: Persist chats to database
2. **Advanced NLP**: Integration with more sophisticated AI models
3. **Multi-user Support**: User-specific conversation contexts
4. **Analytics**: Track popular questions and user engagement
5. **Custom Responses**: Admin panel for customizing bot behavior
6. **Internationalization**: Support for additional languages

## Testing

### Manual Testing Checklist
- [ ] Button toggle functionality
- [ ] Text mode message sending
- [ ] Voice input recognition
- [ ] Language switching
- [ ] Error handling
- [ ] Mobile responsiveness
- [ ] Browser compatibility

### Test Cases
1. Send text message and verify response
2. Use voice input in English and Krio
3. Switch languages mid-conversation
4. Test error scenarios (network, microphone)
5. Verify modal opening/closing
6. Check floating button on dashboard

## Troubleshooting

### Speech Recognition Not Working
- Verify browser support
- Check microphone permissions
- Clear browser cache
- Try a different browser

### API Returning Errors
- Check `/api/chat` endpoint status
- Verify middleware whitelist includes `/api/chat`
- Ensure proper error handling in response

### Modal Not Showing
- Check z-index conflicts
- Verify state management
- Check modal container CSS

## Deployment

1. Ensure `react-markdown` is installed: `npm install react-markdown`
2. Update middleware to whitelist `/api/chat`
3. Test on staging environment
4. Verify API endpoint availability
5. Test on mobile devices
6. Monitor for errors in production

---

**Version**: 1.0  
**Last Updated**: 2026-01-31  
**Maintainer**: SierraVault Development Team
