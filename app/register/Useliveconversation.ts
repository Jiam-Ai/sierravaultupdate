'use client'

import { useState, useCallback, useRef } from 'react'

interface LiveMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

/**
 * useLiveConversation Hook
 * Manages real-time voice conversation with Google Generative AI
 * Supports both Web Speech APIs and Google API integration
 */

export const useLiveConversation = () => {
  const [isActive, setIsActive] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [messages, setMessages] = useState<LiveMessage[]>([])
  const [error, setError] = useState<string | null>(null)
  const [language, setLanguage] = useState<'english' | 'krio'>('english')
  const [isLoading, setIsLoading] = useState(false)

  const mediaStreamRef = useRef<MediaStream | null>(null)
  const recognitionRef = useRef<any>(null)
  const conversationIdRef = useRef(Date.now().toString())
  const sendMessageRef = useRef<(content: string, lang: 'english' | 'krio') => Promise<void>>(
    async () => {}
  )

  /**
   * Send message via backend API with Google integration
   */
  const sendMessage = useCallback(
    async (content: string, lang: 'english' | 'krio' = language) => {
      if (!content.trim()) return

      const userMessage: LiveMessage = {
        id: Date.now().toString(),
        role: 'user',
        content,
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, userMessage])
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: content, language: lang }),
        })

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          const errorMsg = errorData.error || 'API error: ' + response.status
          throw new Error(errorMsg)
        }

        const data = await response.json()

        let displayText = ''
        if (data.results) {
          displayText = data.results
        } else if (data.result?.text) {
          displayText = data.result.text
        } else if (data.text) {
          displayText = data.text
        } else if (data.content) {
          displayText = data.content
        } else if (typeof data === 'string') {
          displayText = data
        } else {
          displayText = JSON.stringify(data, null, 2)
        }

        const assistantMessage: LiveMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: displayText,
          timestamp: new Date(),
        }

        setMessages((prev) => [...prev, assistantMessage])

        // Speak the response if speech synthesis is available
        if ('speechSynthesis' in window && displayText) {
          window.speechSynthesis.cancel()
          const utterance = new SpeechSynthesisUtterance(displayText)
          utterance.lang = lang === 'krio' ? 'en-SL' : 'en-US'
          utterance.rate = 0.9
          utterance.pitch = 1.0
          window.speechSynthesis.speak(utterance)
        }
      } catch (err: any) {
        const errorMsg = err.message || 'Failed to send message'
        setError(errorMsg)
        console.error('Send message error:', err)
      } finally {
        setIsLoading(false)
      }
    },
    [language]
  )

  // Update ref for use in startListening callback
  sendMessageRef.current = sendMessage

  /**
   * Start listening for voice input using Web Speech API
   */
  const startListening = useCallback(
    (lang: 'english' | 'krio' = 'english') => {
      try {
        const SpeechRecognition =
          (window as any).SpeechRecognition ||
          (window as any).webkitSpeechRecognition

        if (!SpeechRecognition) {
          setError('Speech Recognition not supported in your browser')
          return
        }

        const recognition = new SpeechRecognition()
        recognitionRef.current = recognition

        recognition.lang = lang === 'krio' ? 'en-SL' : 'en-US'
        recognition.continuous = false
        recognition.interimResults = true

        recognition.onstart = () => {
          setIsListening(true)
          setLanguage(lang)
          setError(null)
        }

        recognition.onresult = (event: any) => {
          let transcript = ''

          for (let i = event.results.length - 1; i >= 0; i--) {
            transcript += event.results[i][0].transcript
          }

          if (event.results[event.results.length - 1].isFinal && transcript.trim()) {
            sendMessageRef.current(transcript.trim(), lang)
          }
        }

        recognition.onerror = (event: any) => {
          const errMsg = 'Speech error: ' + (event.error || 'Unknown error')
          setError(errMsg)
          setIsListening(false)
        }

        recognition.onend = () => {
          setIsListening(false)
        }

        recognition.start()
      } catch (err: any) {
        const errorMsg = err.message || 'Failed to start speech recognition'
        setError(errorMsg)
        console.error('Start listening error:', err)
        setIsListening(false)
      }
    },
    []
  )

  /**
   * Stop listening
   */
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (err) {
        console.error('Stop listening error:', err)
      }
      setIsListening(false)
    }
  }, [])

  /**
   * Start live conversation
   */
  const startConversation = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Media devices not supported in your browser')
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaStreamRef.current = stream

      setIsActive(true)
      conversationIdRef.current = Date.now().toString()
      setMessages([])
      setError(null)
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to start conversation'
      setError(errorMsg)
      console.error('Start conversation error:', err)
    }
  }, [])

  /**
   * Stop live conversation
   */
  const stopConversation = useCallback(() => {
    stopListening()

    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop())
      } catch (err) {
        console.error('Stop conversation error:', err)
      }
      mediaStreamRef.current = null
    }

    setIsActive(false)
  }, [stopListening])

  /**
   * Clear conversation history
   */
  const clearMessages = useCallback(() => {
    setMessages([])
    setError(null)
  }, [])

  /**
   * Toggle language between English and Krio
   */
  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'english' ? 'krio' : 'english'))
  }, [])

  return {
    isActive,
    isListening,
    messages,
    error,
    language,
    isLoading,
    startConversation,
    stopConversation,
    startListening,
    stopListening,
    sendMessage,
    clearMessages,
    setLanguage,
    toggleLanguage,
  }
}
