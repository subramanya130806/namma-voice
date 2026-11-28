// API client – proxied through Vite to FastAPI backend
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 60000,
})

// ── Reports ────────────────────────────────────────────────────────────────

export const fetchReports = (params = {}) =>
  api.get('/reports', { params }).then(r => r.data)

export const createReport = (payload) =>
  api.post('/reports', payload).then(r => r.data)

export const getReport = (id) =>
  api.get(`/reports/${id}`).then(r => r.data)

export const upvoteReport = (id) =>
  api.post(`/reports/${id}/upvote`).then(r => r.data)

export const fetchStats = () =>
  api.get('/reports/stats/summary').then(r => r.data)

// ── Voice ──────────────────────────────────────────────────────────────────

export const transcribeAudio = (audioBlob, language = 'kn') => {
  const form = new FormData()
  form.append('audio', audioBlob, 'recording.webm')
  form.append('language', language)
  return api.post('/voice/transcribe', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data)
}

export const fetchTTS = (text, language = 'kn') =>
  api.post('/voice/tts', { text, language }).then(r => r.data)

export const fetchGreeting = (language = 'kn') =>
  api.get(`/voice/greeting?language=${language}`).then(r => r.data)

export const fetchConfirmation = (language = 'kn') =>
  api.get(`/voice/confirmation?language=${language}`).then(r => r.data)

export const detectCategory = (transcript) => {
  const form = new FormData()
  form.append('transcript', transcript)
  return api.post('/voice/detect-category', form).then(r => r.data)
}

export const fetchLanguages = () =>
  api.get('/voice/languages').then(r => r.data)
