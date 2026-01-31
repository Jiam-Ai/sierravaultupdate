'use client'

/**
 * Integrated Hooks Usage Example
 * Shows how to use useAuth, useSpeech, useLiveConversation, and useWebRTC together
 */

import { useAuth } from './useauth'
import { useSpeech } from '@/hooks/useSpeech'
import { useLiveConversation } from './Useliveconversation'
import { useWebRTC } from './usewebrtc'

/**
 * Complete Voice Chat Component with Authentication
 * Combines all hooks for full-featured voice conversation
 */
export function useIntegratedVoiceChat() {
  // Authentication
  const { currentUser, login, signup, logout, loading: authLoading } = useAuth()

  // Speech (standalone voice input/output)
  const {
    isListening: speechListening,
    transcript: speechTranscript,
    startListening: startSpeechListening,
    stopListening: stopSpeechListening,
    resetTranscript: resetSpeechTranscript,
    speak,
  } = useSpeech()

  // Live Conversation (voice chat with AI)
  const {
    isActive: conversationActive,
    isListening: conversationListening,
    messages,
    error: conversationError,
    language,
    startConversation,
    stopConversation,
    startListening: startConversationListening,
    sendMessage,
    toggleLanguage,
  } = useLiveConversation()

  // WebRTC (peer-to-peer calls)
  const {
    callState,
    initiateCall,
    answerCall,
    endCall,
  } = useWebRTC(currentUser)

  /**
   * Start authenticated voice chat session
   */
  const startAuthenticatedVoiceChat = async (username: string, password: string) => {
    // 1. Login user
    const loginResult = await login(username, password)
    if (!loginResult.success) {
      return { success: false, error: loginResult.message }
    }

    // 2. Start conversation
    await startConversation()

    // 3. Start listening
    startConversationListening(language)

    return { success: true }
  }

  /**
   * Send voice message through authenticated chat
   */
  const sendVoiceMessage = async (audioText: string) => {
    if (!currentUser) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      await sendMessage(audioText, language)
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * Initiate authenticated peer call
   */
  const makeAuthenticatedCall = async (targetUsername: string) => {
    if (!currentUser) {
      return { success: false, error: 'User not authenticated' }
    }

    try {
      await initiateCall(targetUsername)
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  return {
    // Auth state
    currentUser,
    authLoading,
    login,
    signup,
    logout,

    // Speech state
    speechListening,
    speechTranscript,
    startSpeechListening,
    stopSpeechListening,
    resetSpeechTranscript,

    // Conversation state
    conversationActive,
    conversationListening,
    messages,
    conversationError,
    language,
    toggleLanguage,

    // Call state
    callState,

    // Integrated functions
    startAuthenticatedVoiceChat,
    sendVoiceMessage,
    makeAuthenticatedCall,
    startConversationListening,
    stopConversation,
    endCall,
    answerCall,
  }
}

/**
 * Example Component Usage
 * 
 * export function VoiceChatApp() {
 *   const {
 *     currentUser,
 *     conversationActive,
 *     conversationListening,
 *     messages,
 *     language,
 *     startAuthenticatedVoiceChat,
 *     sendVoiceMessage,
 *     toggleLanguage,
 *     logout,
 *   } = useIntegratedVoiceChat()
 * 
 *   return (
 *     <div className="voice-chat">
 *       {!currentUser ? (
 *         <LoginForm onSubmit={startAuthenticatedVoiceChat} />
 *       ) : (
 *         <>
 *           <Header user={currentUser} onLogout={logout} />
 *           <LanguageSwitcher current={language} onSwitch={toggleLanguage} />
 *           <ChatMessages messages={messages} />
 *           <VoiceControls
 *             isListening={conversationListening}
 *             isActive={conversationActive}
 *             onSpeak={() => startConversationListening(language)}
 *             onSendText={(text) => sendVoiceMessage(text)}
 *           />
 *         </>
 *       )}
 *     </div>
 *   )
 * }
 */
