import { useState, useCallback, useRef } from "react"

export function useSpeech() {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState("")
  const [isSupported, setIsSupported] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [language, setLanguage] = useState<"english" | "krio">("english")

  const recognitionRef = useRef<any>(null)

  const startListening = useCallback((selectedLanguage: "english" | "krio" = "english") => {
    try {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

      if (!SpeechRecognition) {
        setIsSupported(false)
        setError("Speech Recognition not supported in your browser")
        return
      }

      const recognition = new SpeechRecognition()
      recognitionRef.current = recognition

      recognition.lang = selectedLanguage === "krio" ? "en-SL" : "en-US"
      recognition.continuous = false
      recognition.interimResults = true

      recognition.onstart = () => {
        setIsListening(true)
        setError(null)
        setTranscript("")
        setLanguage(selectedLanguage)
      }

      recognition.onresult = (event: any) => {
        let interimTranscript = ""

        for (let i = event.results.length - 1; i >= 0; i--) {
          const transcript = event.results[i][0].transcript

          if (event.results[i].isFinal) {
            setTranscript((prev) => prev + transcript)
          } else {
            interimTranscript += transcript
          }
        }

        if (interimTranscript) {
          setTranscript((prev) => prev + "\n" + interimTranscript)
        }
      }

      recognition.onerror = (event: any) => {
        setError(`Speech error: ${event.error}`)
        setIsListening(false)
      }

      recognition.onend = () => {
        setIsListening(false)
      }

      recognition.start()
    } catch (err: any) {
      setError(err.message || "Failed to start speech recognition")
      setIsSupported(false)
    }
  }, [])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
    }
  }, [])

  const resetTranscript = useCallback(() => {
    setTranscript("")
    setError(null)
  }, [])

  const speak = useCallback((text: string, lang: "english" | "krio" = "english") => {
    try {
      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = lang === "krio" ? "en-SL" : "en-US"
        utterance.rate = 0.9
        utterance.pitch = 1
        window.speechSynthesis.speak(utterance)
      }
    } catch (err: any) {
      setError(err.message || "Failed to speak")
    }
  }, [])

  return {
    isListening,
    transcript,
    isSupported,
    error,
    language,
    startListening,
    stopListening,
    resetTranscript,
    speak,
  }
}
