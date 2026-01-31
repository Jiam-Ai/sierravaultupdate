"use client"

import { useState, useEffect } from "react"
import { Mic, MicOff, Send, Volume2, Loader } from "lucide-react"
import { useChat } from "@/hooks/useChat"
import { useSpeech } from "@/hooks/useSpeech"
import ReactMarkdown from "react-markdown"

interface KrioBotProps {
  onClose?: () => void
  defaultLanguage?: "english" | "krio"
  isOpen?: boolean
}

export function KrioBot({
  onClose,
  defaultLanguage = "english",
  isOpen = true,
}: KrioBotProps) {
  const { messages, isLoading, error, sendMessage, clearMessages } = useChat()
  const { isListening, transcript, startListening, stopListening, speak, resetTranscript } = useSpeech()

  const [language, setLanguage] = useState<"english" | "krio">(defaultLanguage)
  const [mode, setMode] = useState<"text" | "voice">("text")
  const [userInput, setUserInput] = useState("")
  const [localError, setLocalError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSendText = async () => {
    if (!userInput.trim()) return
    setLocalError(null)
    await sendMessage(userInput, language)
    setUserInput("")
  }

  const handleVoiceToggle = () => {
    if (isListening) {
      stopListening()
      if (transcript.trim()) {
        sendMessage(transcript, language)
        resetTranscript()
      }
    } else {
      resetTranscript()
      startListening(language)
    }
  }

  const handleSpeak = (text: string) => {
    speak(text, language)
  }

  const handleClear = () => {
    clearMessages()
    resetTranscript()
    setUserInput("")
    setLocalError(null)
  }

  return (
    <div className="w-full h-full flex flex-col bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl border border-teal-500/30 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-teal-500/20 bg-slate-900/80 backdrop-blur">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse" />
            <h2 className="text-sm font-semibold text-teal-300">Jiam Voice Assistant</h2>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-200 transition-colors text-lg"
            >
              ✕
            </button>
          )}
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          {/* Mode Selection */}
          <div className="flex gap-1 bg-slate-800/50 rounded-lg p-1 border border-slate-700">
            {(["text", "voice"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-2 py-1 rounded text-xs font-medium transition-all ${
                  mode === m
                    ? "bg-teal-600 text-white shadow-lg shadow-teal-600/20"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {m === "text" ? "📝" : "🎤"} {m === "text" ? "Text" : "Voice"}
              </button>
            ))}
          </div>

          {/* Language Selection */}
          <div className="flex gap-1 bg-slate-800/50 rounded-lg p-1 border border-slate-700 ml-auto">
            {(["english", "krio"] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`px-2 py-1 rounded text-xs font-medium transition-all ${
                  language === lang
                    ? "bg-teal-600 text-white shadow-lg shadow-teal-600/20"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {lang === "english" ? "EN" : "KR"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-slate-400">
              <div className="text-3xl mb-2">👋</div>
              <p className="text-sm font-medium">Welcome to Jiam</p>
              <p className="text-xs mt-1">
                Chat in {language === "english" ? "English" : "Krio"}
              </p>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-xs rounded-lg px-4 py-2 text-sm ${
                msg.role === "user"
                  ? "bg-teal-600 text-white rounded-br-none"
                  : "bg-slate-800 text-slate-100 border border-slate-700 rounded-bl-none"
              }`}
            >
              {msg.role === "assistant" ? (
                <>
                  <div className="prose prose-invert prose-sm max-w-none">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                  <button
                    onClick={() => handleSpeak(msg.content)}
                    className="mt-2 inline-flex items-center gap-1 text-xs text-teal-300 hover:text-teal-200 transition-colors"
                  >
                    <Volume2 className="h-3 w-3" />
                    Speak
                  </button>
                </>
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-800 border border-slate-700 rounded-lg rounded-bl-none px-4 py-2">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce [animation-delay:150ms]" />
                <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        )}

        {(error || localError) && (
          <div className="bg-red-900/30 border border-red-700/50 rounded-lg px-3 py-2 text-xs text-red-200">
            ⚠️ {error || localError}
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-slate-700/50 bg-slate-900/50 backdrop-blur">
        {mode === "text" && (
          <div className="flex gap-2">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && !isLoading && userInput.trim()) {
                  handleSendText()
                }
              }}
              placeholder={`Ask in ${language === "english" ? "English" : "Krio"}...`}
              className="flex-1 bg-slate-800 text-white rounded-lg px-3 py-2 text-sm border border-slate-600 focus:border-teal-500 focus:outline-none placeholder:text-slate-500 transition-colors"
            />
            <button
              onClick={handleSendText}
              disabled={isLoading || !userInput.trim()}
              className="bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-1"
            >
              {isLoading ? (
                <Loader className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        )}

        {mode === "voice" && (
          <div className="space-y-2">
            {transcript && (
              <div className="bg-slate-800 rounded-lg p-3 text-sm text-slate-200 border border-slate-600 min-h-[40px]">
                {transcript}
              </div>
            )}
            <div className="flex gap-2">
              <button
                onClick={handleVoiceToggle}
                disabled={isLoading}
                className={`flex-1 py-2 px-4 rounded-lg font-medium text-sm transition-all flex items-center justify-center gap-2 ${
                  isListening
                    ? "bg-red-600 hover:bg-red-700 text-white"
                    : "bg-teal-600 hover:bg-teal-700 text-white disabled:opacity-50"
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    Stop
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    Listen
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-2 mt-2">
          <button
            onClick={handleClear}
            className="flex-1 text-xs text-slate-400 hover:text-slate-200 py-1 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  )
}
