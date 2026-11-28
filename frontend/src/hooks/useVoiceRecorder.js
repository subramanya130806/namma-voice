/**
 * useVoiceRecorder – MediaRecorder hook for capturing browser audio
 * Returns chunks as a Blob on stop.
 */
import { useState, useRef, useCallback } from 'react'

export default function useVoiceRecorder() {
  const [recording, setRecording]   = useState(false)
  const [audioBlob, setAudioBlob]   = useState(null)
  const [error, setError]           = useState(null)
  const [duration, setDuration]     = useState(0)

  const mediaRecorder = useRef(null)
  const chunks        = useRef([])
  const timer         = useRef(null)

  const start = useCallback(async () => {
    setError(null)
    setAudioBlob(null)
    setDuration(0)
    chunks.current = []

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

      // Prefer webm/opus; fallback to whatever the browser supports
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm'

      const mr = new MediaRecorder(stream, { mimeType })

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.current.push(e.data)
      }

      mr.onstop = () => {
        const blob = new Blob(chunks.current, { type: mimeType })
        setAudioBlob(blob)
        stream.getTracks().forEach(t => t.stop())
        clearInterval(timer.current)
      }

      mr.start(250) // collect every 250 ms
      mediaRecorder.current = mr
      setRecording(true)

      // Tick duration counter
      timer.current = setInterval(() => setDuration(d => d + 1), 1000)

    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setError('mic_denied')
      } else {
        setError(err.message)
      }
    }
  }, [])

  const stop = useCallback(() => {
    if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
      mediaRecorder.current.stop()
    }
    setRecording(false)
  }, [])

  return { recording, audioBlob, error, duration, start, stop }
}
