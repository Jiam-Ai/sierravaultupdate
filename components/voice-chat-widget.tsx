'use client'

import { useState, useEffect } from 'react'
import { Mic, MicOff, Send, X, Volume2, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useLiveConversation } from '@/app/register/Useliveconversation'
import { useSpeech } from '@/hooks/useSpeech'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export function VoiceChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [isEnabled, setIsEnabled] = useState(false)
  const [userInput, setUserInput] = useState('')
  const [displayMessages, setDisplayMessages] = useState<Message[]>([])

  // Speech hook for microphone input
  const {
    isListening: isMicListening,
    transcript,
    startListening: startMicListening,
    stopListening: stopMicListening,
    resetTranscript: resetMicTranscript,
    speak,
  } = useSpeech()

  // Live conversation hook for AI responses
  const {
    isActive: conversationActive,
    isListening: isConversationListening,
    messages: conversationMessages,
    error,
    language,
    startConversation,
    stopConversation,
    sendMessage,
    toggleLanguage,
    isLoading,
  } = useLiveConversation()

  // Sync conversation messages to display
  useEffect(() => {
    if (conversationMessages.length > 0) {
      setDisplayMessages(
        conversationMessages.map((msg) => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp,
        }))
      )
    }
  }, [conversationMessages])

  // Auto-capture speech transcript and send
  useEffect(() => {
    if (transcript && isMicListening === false && isEnabled) {
      setUserInput(transcript)
    }
  }, [transcript, isMicListening, isEnabled])

  /**
   * Toggle voice chat on/off
   */
  const handleToggleVoiceChat = async () => {
    if (!isEnabled) {
      setIsEnabled(true)
      await startConversation()
    } else {
      setIsEnabled(false)
      await stopConversation()
      setUserInput('')
      resetMicTranscript()
    }
  }

  /**
   * Start listening with microphone
   */
  const handleStartListening = () => {
    if (isEnabled) {
      startMicListening()
    }
  }

  /**
   * Send message via AI
   */
  const handleSendMessage = async () => {
    if (!userInput.trim() || !isEnabled) return

    const messageContent = userInput
    setUserInput('')
    resetMicTranscript()

    try {
      // Send to AI and get response
      await sendMessage(messageContent, language)

      // Auto-speak the response if it exists
      if (displayMessages.length > 0) {
        const lastMessage = displayMessages[displayMessages.length - 1]
        if (lastMessage.role === 'assistant') {
          setTimeout(() => {
            speak(lastMessage.content)
          }, 500)
        }
      }
    } catch (err) {
      console.error('Error sending message:', err)
    }
  }

  /**
   * Stop listening
   */
  const handleStopListening = () => {
    stopMicListening()
  }

  /**
   * Clear conversation
   */
  const handleClearConversation = () => {
    setDisplayMessages([])
    setUserInput('')
    resetMicTranscript()
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 shadow-lg hover:bg-blue-700 transition-colors"
        title="Open Voice Chat"
      >
        <Mic className="h-6 w-6 text-white" />
      </button>
    )
  }

  return (
    <Card className="fixed bottom-6 right-6 z-50 w-96 max-h-[600px] flex flex-col bg-background border-primary/20 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b p-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Voice Chat Assistant</h2>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setIsOpen(false)
            if (isEnabled) handleToggleVoiceChat()
          }}
          className="h-8 w-8 p-0"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {displayMessages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center text-muted-foreground">
            <div>
              <p className="text-sm">Turn on voice chat to start</p>
              <p className="text-xs mt-1">Click the button below to begin</p>
            </div>
          </div>
        ) : (
          displayMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs rounded-lg px-3 py-2 text-sm ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-muted text-foreground'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-muted text-foreground rounded-lg px-3 py-2">
              <div className="flex gap-1">
                <div className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" />
                <div className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce delay-100" />
                <div className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce delay-200" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t p-4 space-y-3">
        {error && (
          <div className="text-xs text-destructive bg-destructive/10 p-2 rounded">
            {error}
          </div>
        )}

        {/* Language Toggle */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            Language: <span className="font-semibold text-foreground">{language.toUpperCase()}</span>
          </span>
          {isEnabled && (
            <Button
              variant="outline"
              size="sm"
              onClick={toggleLanguage}
              className="h-6 text-xs"
            >
              Switch
            </Button>
          )}
        </div>

        {/* Input Field */}
        <div className="flex gap-2">
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSendMessage()
              }
            }}
            placeholder={isEnabled ? 'Type or say something...' : 'Enable chat first...'}
            disabled={!isEnabled}
            className="flex-1 px-3 py-2 rounded border border-input bg-background text-sm disabled:opacity-50"
          />
          <Button
            variant="outline"
            size="icon"
            onClick={handleSendMessage}
            disabled={!isEnabled || !userInput.trim()}
            className="h-10 w-10"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>

        {/* Control Buttons */}
        <div className="flex gap-2">
          {/* Mic Button */}
          <Button
            variant={isMicListening ? 'default' : 'outline'}
            size="sm"
            onClick={
              isMicListening ? handleStopListening : handleStartListening
            }
            disabled={!isEnabled}
            className="flex-1 gap-2"
          >
            {isMicListening ? (
              <>
                <MicOff className="h-4 w-4" />
                Stop Listening
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" />
                Speak
              </>
            )}
          </Button>

          {/* Speaker Button */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              if (displayMessages.length > 0) {
                const lastMessage = displayMessages[displayMessages.length - 1]
                if (lastMessage.role === 'assistant') {
                  speak(lastMessage.content)
                }
              }
            }}
            disabled={!isEnabled}
            className="h-10 w-10"
          >
            <Volume2 className="h-4 w-4" />
          </Button>

          {/* Clear Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleClearConversation}
            className="flex-1"
          >
            Clear
          </Button>
        </div>

        {/* Main Toggle */}
        <Button
          variant={isEnabled ? 'default' : 'outline'}
          onClick={handleToggleVoiceChat}
          className={`w-full gap-2 ${
            isEnabled
              ? 'bg-blue-600 hover:bg-blue-700'
              : 'bg-muted hover:bg-muted-foreground/10'
          }`}
        >
          {isEnabled ? (
            <>
              <MicOff className="h-4 w-4" />
              Turn Off Voice Chat
            </>
          ) : (
            <>
              <Mic className="h-4 w-4" />
              Turn On Voice Chat
            </>
          )}
        </Button>
      </div>
    </Card>
  )
}
