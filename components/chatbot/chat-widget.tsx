// components/chat-widget.tsx
"use client"

import { useState, useRef, useEffect } from "react"
import {
  MessageSquare,
  X,
  Send,
  ShieldCheck,
  FileText,
  Lock,
  ChevronDown,
  Sparkles
} from "lucide-react"
import { cn } from "@/lib/utils"   // delete cn() calls if you don't have this helper
import ReactMarkdown from "react-markdown"

type Role = "user" | "assistant"
interface Message {
  id: string
  role: Role
  content: string
}

const SUGGESTIONS = [
  { label: "Verify a Deed", icon: ShieldCheck, prompt: "How do I verify a land deed on SierraVault?" },
  { label: "Upload Docs", icon: FileText, prompt: "What file formats can I upload?" },
  { label: "Security Info", icon: Lock, prompt: "How does blockchain protect documents?" },
]

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome-1",
      role: "assistant",
      content: "Hello! I'm **Jiam**, your SierraVault support. 🛡️\nI help secure your birth certificates, land deeds, diplomas & more with 256-bit AES + Solana blockchain.\nHow can I assist you?"
    }
  ])

  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isTyping])

  const handleSend = async (textOverride?: string) => {
    const text = textOverride || input
    if (!text.trim()) return

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: text }
    setMessages(prev => [...prev, userMsg])
    setInput("")
    setIsTyping(true)

    try {
      // Shortened prompt to avoid URI Too Long
      const conversation = messages.slice(-6).map(m => 
        `${m.role === "user" ? "User" : "Jiam"}: ${m.content.slice(0, 300)}`
      ).join("\n\n")

      const prompt = `You are Jiam — SierraVault support bot.
Facts:
- 256-bit AES encryption + Solana blockchain verification
- AI scans documents, extracts text, checks authenticity
- Instant shareable verification links
- Free to start, built for Sierra Leone
- Tagline: Your Documents. Always Safe. Always Verifiable.

Recent chat:
${conversation}

User: ${text}

Reply concisely, helpfully. Use **bold** for emphasis.`

      // Call our backend API route instead (avoids CORS issues)
      console.log("→ Sending to backend API...")

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
        cache: "no-store",
      })

      console.log("← Status:", res.status, res.statusText)

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        console.error("API error:", errorData)
        throw new Error(errorData.error || `API failed with status ${res.status}`)
      }

      const data = await res.json()
      console.log("← Response data:", data)

      // Try to parse JSON response and extract text content
      let displayText = ""
      try {
        // Check various possible response structures
        if (data.results) {
          displayText = data.results
        } else if (data.result?.text) {
          displayText = data.result.text
        } else if (data.text) {
          displayText = data.text
        } else if (data.content) {
          displayText = data.content
        } else {
          displayText = JSON.stringify(data, null, 2)
        }
      } catch (e) {
        displayText = String(data)
      }

      console.log("← Display text:", displayText.substring(0, 100))

      setMessages(prev => [
        ...prev,
        { id: Date.now().toString(), role: "assistant", content: displayText || "Empty reply from API." }
      ])
    } catch (err: any) {
      console.error("Fetch failed:", err)
      setMessages(prev => [
        ...prev,
        {
          id: Date.now().toString(),
          role: "assistant",
          content: `Error: ${err.message || "unknown"}. Check console for details and try again.`
        }
      ])
    } finally {
      setIsTyping(false)
    }
  }

  const renderContent = (text: string) => {
    return (
      <ReactMarkdown
        components={{
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
          strong: ({ children }) => <strong className="text-teal-300 font-bold">{children}</strong>,
          em: ({ children }) => <em className="italic text-slate-300">{children}</em>,
          code: ({ children }) => (
            <code className="bg-slate-700/50 text-teal-300 px-2 py-1 rounded text-xs font-mono">{children}</code>
          ),
          pre: ({ children }) => (
            <pre className="bg-slate-900 border border-slate-600 rounded p-3 overflow-x-auto my-2 text-xs">
              {children}
            </pre>
          ),
          ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>,
          li: ({ children }) => <li className="text-slate-100">{children}</li>,
          h1: ({ children }) => <h1 className="text-lg font-bold text-teal-300 mb-2">{children}</h1>,
          h2: ({ children }) => <h2 className="text-base font-bold text-teal-300 mb-2">{children}</h2>,
          h3: ({ children }) => <h3 className="text-sm font-bold text-teal-300 mb-1">{children}</h3>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-teal-500 pl-3 italic text-slate-400 my-2">
              {children}
            </blockquote>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    )
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95",
          isOpen ? "bg-red-500 rotate-90" : "bg-teal-500 text-slate-900"
        )}
      >
        {isOpen ? <X className="h-6 w-6 text-white" /> : <MessageSquare className="h-6 w-6" />}
      </button>

      <div
        className={cn(
          "fixed bottom-24 right-6 z-40 w-[90vw] max-w-[380px] overflow-hidden rounded-2xl border border-slate-700 bg-[#0f172a] shadow-2xl transition-all duration-300 origin-bottom-right",
          isOpen ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-10 pointer-events-none"
        )}
      >
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-4 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-teal-500/20 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-teal-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">Jiam — SierraVault</h3>
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                Online
              </p>
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white">
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>

        <div
          ref={scrollRef}
          className="h-[400px] overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent"
        >
          {messages.map(msg => (
            <div
              key={msg.id}
              className={cn("flex w-full", msg.role === "user" ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                  msg.role === "user"
                    ? "bg-teal-600 text-white rounded-br-none"
                    : "bg-slate-800 text-slate-100 rounded-bl-none border border-slate-700"
                )}
              >
                <div className="prose prose-invert max-w-none text-sm">
                  {renderContent(msg.content)}
                </div>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-slate-800 border border-slate-700 rounded-2xl rounded-bl-none px-4 py-3">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce [animation-delay:0ms]" />
                  <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce [animation-delay:150ms]" />
                  <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            </div>
          )}
        </div>

        {messages.length < 5 && (
          <div className="px-4 pb-2 flex gap-2 overflow-x-auto scrollbar-hide">
            {SUGGESTIONS.map((s, i) => (
              <button
                key={i}
                onClick={() => handleSend(s.prompt)}
                className="flex items-center gap-2 whitespace-nowrap bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-300 px-3 py-2 rounded-full transition-colors"
              >
                <s.icon className="w-3 h-3 text-teal-400" />
                {s.label}
              </button>
            ))}
          </div>
        )}

        <div className="p-4 bg-slate-900 border-t border-slate-800">
          <form onSubmit={e => { e.preventDefault(); handleSend() }} className="flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask Jiam anything..."
              className="flex-1 bg-slate-800 text-white text-sm rounded-xl px-4 py-3 border border-slate-700 focus:outline-none focus:border-teal-500 placeholder:text-slate-500"
              disabled={isTyping}
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 rounded-xl p-3 transition-colors"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
          <div className="text-[10px] text-center text-slate-600 mt-2">
            SierraVault AI may err — verify critical info.
          </div>
        </div>
      </div>
    </>
  )
}