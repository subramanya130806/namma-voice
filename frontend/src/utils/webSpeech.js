/**
 * webSpeech – Free browser-native SpeechRecognition & speechSynthesis fallback
 * Used automatically when the backend has no SARVAM_API_KEY configured (503).
 */

const BCP47_MAP = {
  kn: 'kn-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  ml: 'ml-IN',
  en: 'en-IN',
}

export function isSpeechRecognitionSupported() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
}

export function speakWithBrowserTTS(text, lang = 'en') {
  if (!('speechSynthesis' in window) || !text) return
  try {
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = BCP47_MAP[lang] || 'en-IN'
    utter.rate = 0.95
    window.speechSynthesis.speak(utter)
  } catch (_) {}
}

export function createBrowserRecognizer(lang = 'en', { onResult, onError, onEnd }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRecognition) return null

  const recognition = new SpeechRecognition()
  recognition.lang = BCP47_MAP[lang] || 'en-IN'
  recognition.interimResults = false
  recognition.continuous = true

  let finalTranscript = ''

  recognition.onresult = (event) => {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript + ' '
      }
    }
    onResult?.(finalTranscript.trim())
  }

  recognition.onerror = (event) => {
    onError?.(event.error)
  }

  recognition.onend = () => {
    onEnd?.(finalTranscript.trim())
  }

  return recognition
}
