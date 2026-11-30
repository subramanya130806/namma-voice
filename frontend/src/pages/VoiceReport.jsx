/**
 * VoiceReport – the main voice reporting flow
 * Steps: record → review transcript → confirm location → confirm & submit
 */
import React, { useContext, useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { LanguageContext } from '../App'
import { t } from '../utils/i18n'
import useVoiceRecorder from '../hooks/useVoiceRecorder'
import useGeolocation   from '../hooks/useGeolocation'
import MicButton        from '../components/MicButton'
import LocationMap      from '../components/LocationMap'
import CategoryBadge    from '../components/CategoryBadge'
import Spinner          from '../components/Spinner'
import {
  transcribeAudio, createReport, fetchGreeting,
  fetchConfirmation, detectCategory,
} from '../utils/api'
import {
  isSpeechRecognitionSupported,
  speakWithBrowserTTS,
  createBrowserRecognizer,
} from '../utils/webSpeech'

// ─── Step IDs ───────────────────────────────────────────────────────────────
const STEP_MIC      = 'mic'
const STEP_REVIEW   = 'review'
const STEP_LOCATION = 'location'
const STEP_CONFIRM  = 'confirm'
const STEP_SUCCESS  = 'success'

// ─── Helpers ────────────────────────────────────────────────────────────────
function Card({ children, style }) {
  return (
    <div style={{
      background: 'var(--white)',
      borderRadius: 'var(--radius-xl)',
      padding: '1.5rem',
      boxShadow: 'var(--shadow-lg)',
      marginBottom: '1rem',
      ...style,
    }}>
      {children}
    </div>
  )
}

function StepHeader({ step, label }) {
  return (
    <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
      <div style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 36, height: 36, borderRadius: '50%',
        background: 'var(--green-600)', color: '#fff',
        fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.5rem',
      }}>{step}</div>
      <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--gray-800)' }}>
        {label}
      </h2>
    </div>
  )
}

function Btn({ children, onClick, variant = 'primary', disabled, style }) {
  const base = {
    border: 'none', borderRadius: 'var(--radius-lg)',
    padding: '0.75rem 1.5rem', fontWeight: 600, fontSize: '1rem',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.6 : 1, transition: 'transform 0.15s',
    ...style,
  }
  const themes = {
    primary:  { background: 'var(--green-600)', color: '#fff' },
    secondary:{ background: 'var(--gray-100)',  color: 'var(--gray-700)' },
    danger:   { background: 'var(--red-600)',   color: '#fff' },
  }
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ ...base, ...themes[variant] }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.transform = 'scale(1.03)' }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)' }}
    >
      {children}
    </button>
  )
}

function playBase64Audio(b64) {
  try {
    const bytes  = atob(b64)
    const buffer = new Uint8Array(bytes.length)
    for (let i = 0; i < bytes.length; i++) buffer[i] = bytes.charCodeAt(i)
    const blob = new Blob([buffer], { type: 'audio/wav' })
    const url  = URL.createObjectURL(blob)
    const audio = new Audio(url)
    audio.play().catch(() => {})
    audio.onended = () => URL.revokeObjectURL(url)
  } catch (_) {}
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function VoiceReport() {
  const { lang }                     = useContext(LanguageContext)
  const navigate                     = useNavigate()
  const { recording, audioBlob, error: micError, duration, start, stop } = useVoiceRecorder()
  const { position, loading: gpsLoading, error: gpsError, getPosition, setManualPosition } = useGeolocation()

  const [step,        setStep]        = useState(STEP_MIC)
  const [transcript,  setTranscript]  = useState('')
  const [category,    setCategory]    = useState('other')
  const [title,       setTitle]       = useState('')
  const [processing,  setProcessing]  = useState(false)
  const [submitting,  setSubmitting]  = useState(false)
  const [report,      setReport]      = useState(null)
  const [apiError,    setApiError]    = useState(null)
  const [textMode,    setTextMode]    = useState(false) // manual text fallback
  const [manualText,  setManualText]  = useState('')

  const browserRecognizerRef = useRef(null)
  const browserTranscriptRef = useRef('')

  // ── On mount: play greeting (Sarvam TTS or browser speechSynthesis) ──────
  useEffect(() => {
    fetchGreeting(lang)
      .then(data => {
        if (data.audio_base64) playBase64Audio(data.audio_base64)
        else if (data.text)    speakWithBrowserTTS(data.text, lang)
      })
      .catch(() => {})
  }, [lang])

  // ── When recording stops, transcribe (Sarvam STT → browser Web Speech fallback)
  useEffect(() => {
    if (!audioBlob || step !== STEP_MIC) return
    ;(async () => {
      setProcessing(true)
      setApiError(null)
      let recognizedText = ''

      try {
        const result = await transcribeAudio(audioBlob, lang)
        recognizedText = result.transcript
      } catch (err) {
        // Fallback to browser Web Speech API transcript when Sarvam key is not set
        if (browserTranscriptRef.current.trim()) {
          recognizedText = browserTranscriptRef.current.trim()
        } else {
          const msg = err?.response?.data?.detail || err.message
          setApiError(
            isSpeechRecognitionSupported()
              ? `${msg}. No speech detected — please try speaking again or type your issue.`
              : `${msg}. Please use text entry below.`
          )
          setProcessing(false)
          return
        }
      }

      if (!recognizedText.trim()) {
        setApiError('Speech was unclear. Please try speaking again or type your issue.')
        setProcessing(false)
        return
      }

      try {
        setTranscript(recognizedText)
        const cat = await detectCategory(recognizedText)
        setCategory(cat.category)
        setTitle(recognizedText.slice(0, 100))
        setStep(STEP_REVIEW)
      } catch {
        setCategory('other')
        setTitle(recognizedText.slice(0, 100))
        setStep(STEP_REVIEW)
      } finally {
        setProcessing(false)
      }
    })()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBlob])

  // ── Mic click: toggle record / stop ─────────────────────────────────────
  const handleMicClick = useCallback(() => {
    if (recording) {
      try { browserRecognizerRef.current?.stop() } catch (_) {}
      stop()
    } else {
      setApiError(null)
      browserTranscriptRef.current = ''
      if (isSpeechRecognitionSupported()) {
        const rec = createBrowserRecognizer(lang, {
          onResult: (text) => { browserTranscriptRef.current = text },
        })
        browserRecognizerRef.current = rec
        try { rec?.start() } catch (_) {}
      }
      start()
    }
  }, [recording, lang, start, stop])

  // ── After text mode ──────────────────────────────────────────────────────
  const handleTextSubmit = async () => {
    if (!manualText.trim()) return
    setProcessing(true)
    setApiError(null)
    try {
      const cat = await detectCategory(manualText)
      setCategory(cat.category)
      setTranscript(manualText)
      setTitle(manualText.slice(0, 100))
      setStep(STEP_REVIEW)
    } catch {
      setCategory('other')
      setTranscript(manualText)
      setTitle(manualText.slice(0, 100))
      setStep(STEP_REVIEW)
    } finally {
      setProcessing(false)
    }
  }

  // ── Go to location step ──────────────────────────────────────────────────
  const goToLocation = () => {
    setStep(STEP_LOCATION)
    getPosition()
  }

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    setSubmitting(true)
    setApiError(null)
    try {
      const payload = {
        title:       title || transcript.slice(0, 100),
        description: transcript,
        category,
        language:    lang,
        latitude:    position?.lat ?? null,
        longitude:   position?.lng ?? null,
        address:     null,
      }
      const result = await createReport(payload)
      setReport(result)
      setStep(STEP_SUCCESS)

      // play confirmation audio (Sarvam TTS or browser speechSynthesis)
      fetchConfirmation(lang)
        .then(data => {
          if (data.audio_base64) playBase64Audio(data.audio_base64)
          else if (data.text)    speakWithBrowserTTS(data.text, lang)
        })
        .catch(() => {})
    } catch (err) {
      setApiError(err?.response?.data?.detail || err.message)
    } finally {
      setSubmitting(false)
    }
  }

  // ── Reset ────────────────────────────────────────────────────────────────
  const handleReset = () => {
    setStep(STEP_MIC)
    setTranscript('')
    setCategory('other')
    setTitle('')
    setReport(null)
    setApiError(null)
    setTextMode(false)
    setManualText('')
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <main style={{
      minHeight: 'calc(100vh - 56px)',
      background: 'linear-gradient(160deg, var(--green-50), var(--green-100))',
      padding: '1.5rem 1rem',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
    }}>
      <div style={{ width: '100%', maxWidth: 520 }}>

        {/* ── STEP 1: Microphone ─────────────────────────────────────── */}
        {step === STEP_MIC && (
          <Card>
            <StepHeader step="1" label={t(lang, 'tapMic')} />

            {/* Mic denied → text fallback */}
            {(micError === 'mic_denied' || textMode) ? (
              <div style={{ textAlign: 'center' }}>
                <p style={{ color: 'var(--red-600)', marginBottom: '1rem', fontSize: '0.9rem' }}>
                  {t(lang, 'micDenied')}
                </p>
                <textarea
                  value={manualText}
                  onChange={e => setManualText(e.target.value)}
                  placeholder={t(lang, 'textFallback')}
                  rows={4}
                  style={{
                    width: '100%', borderRadius: 'var(--radius)', border: '1.5px solid var(--gray-200)',
                    padding: '0.75rem', fontSize: '1rem', resize: 'vertical', marginBottom: '1rem',
                    fontFamily: 'inherit',
                  }}
                />
                <Btn onClick={handleTextSubmit} disabled={!manualText.trim() || processing}>
                  {processing ? <Spinner size={20} color="#fff" /> : t(lang, 'startBtn')}
                </Btn>
              </div>
            ) : (
              <div style={{ textAlign: 'center' }}>
                {/* Greeting card */}
                <div style={{
                  background: 'var(--green-50)', borderRadius: 'var(--radius-lg)',
                  padding: '1rem', marginBottom: '1.5rem', fontSize: '0.95rem',
                  color: 'var(--green-800)', fontWeight: 500,
                }}>
                  {lang === 'kn' && 'ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಪ್ರದೇಶದ ಸಮಸ್ಯೆಯನ್ನು ತಿಳಿಸಲು ಮಾತನಾಡಿ.'}
                  {lang === 'hi' && 'नमस्ते! अपनी स्थानीय समस्या बताने के लिए बोलें।'}
                  {lang === 'ta' && 'வணக்கம்! உங்கள் பகுதியின் பிரச்சனையைப் பற்றி பேசுங்கள்.'}
                  {lang === 'te' && 'నమస్కారం! మీ ప్రాంతంలోని సమస్యను చెప్పండి.'}
                  {lang === 'ml' && 'നമസ്കാരം! നിങ്ങളുടെ പ്രദേശത്തെ പ്രശ്നം പറയൂ.'}
                  {lang === 'en' && 'Hello! Please describe the problem in your area.'}
                </div>

                {/* Duration display */}
                {recording && (
                  <div style={{
                    marginBottom: '1rem', color: 'var(--red-600)',
                    fontWeight: 700, fontSize: '1.2rem', letterSpacing: '1px',
                  }}>
                    ⏱ {String(Math.floor(duration / 60)).padStart(2,'0')}:{String(duration % 60).padStart(2,'0')}
                  </div>
                )}

                {/* Processing spinner */}
                {processing && (
                  <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <Spinner /> <span style={{ color: 'var(--gray-500)' }}>{t(lang, 'processing')}</span>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                  <MicButton
                    recording={recording}
                    onClick={handleMicClick}
                    disabled={processing}
                    label={recording ? t(lang, 'recording') : t(lang, 'tapMic')}
                  />
                  <span style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>
                    {recording ? t(lang, 'recording') : t(lang, 'tapMic')}
                  </span>
                </div>

                {/* Text fallback option */}
                <button
                  onClick={() => setTextMode(true)}
                  style={{ marginTop: '1.5rem', background: 'none', border: 'none',
                           color: 'var(--green-600)', textDecoration: 'underline',
                           fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  {t(lang, 'textFallback')} →
                </button>

                {micError && micError !== 'mic_denied' && (
                  <p style={{ color: 'var(--red-500)', marginTop: '0.75rem', fontSize: '0.85rem' }}>
                    {micError}
                  </p>
                )}

                {apiError && (
                  <p style={{ color: 'var(--red-500)', marginTop: '0.75rem', fontSize: '0.85rem' }}>
                    ⚠️ {apiError}
                  </p>
                )}
              </div>
            )}
          </Card>
        )}

        {/* ── STEP 2: Review Transcript ──────────────────────────────── */}
        {step === STEP_REVIEW && (
          <Card>
            <StepHeader step="2" label={t(lang, 'editTranscript')} />

            <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, color: 'var(--gray-700)', fontSize: '0.9rem' }}>
              Transcript
            </label>
            <textarea
              value={transcript}
              onChange={e => setTranscript(e.target.value)}
              rows={4}
              style={{
                width: '100%', borderRadius: 'var(--radius)',
                border: '1.5px solid var(--gray-200)',
                padding: '0.75rem', fontSize: '1rem', marginBottom: '1rem',
                resize: 'vertical', fontFamily: 'inherit',
                background: 'var(--gray-50)',
              }}
            />

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontWeight: 600, color: 'var(--gray-700)', fontSize: '0.9rem', display: 'block', marginBottom: '0.4rem' }}>
                Category
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                style={{
                  borderRadius: 'var(--radius)', border: '1.5px solid var(--gray-200)',
                  padding: '0.6rem 0.75rem', fontSize: '0.95rem',
                  background: 'var(--white)', cursor: 'pointer',
                }}
              >
                {['pothole','garbage','water_leakage','drainage','streetlight','road_damage','encroachment','other']
                  .map(cat => (
                    <option key={cat} value={cat}>{t(lang, `categories.${cat}`)}</option>
                  ))}
              </select>
              <span style={{ marginLeft: '0.75rem' }}>
                <CategoryBadge category={category} lang={lang} />
              </span>
            </div>

            {apiError && (
              <p style={{ color: 'var(--red-500)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                ⚠️ {apiError}
              </p>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Btn variant="secondary" onClick={handleReset}>← Back</Btn>
              <Btn onClick={goToLocation} disabled={!transcript.trim()}>
                {t(lang, 'confirmLocation')} →
              </Btn>
            </div>
          </Card>
        )}

        {/* ── STEP 3: Location ──────────────────────────────────────── */}
        {step === STEP_LOCATION && (
          <Card>
            <StepHeader step="3" label={t(lang, 'confirmLocation')} />

            {gpsLoading && (
              <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                <Spinner /> <span style={{ color: 'var(--gray-500)', marginLeft: '0.5rem' }}>{t(lang, 'gpsPrompt')}</span>
              </div>
            )}

            {position && (
              <>
                <LocationMap
                  lat={position.lat}
                  lng={position.lng}
                  onLocationChange={(lat, lng) => setManualPosition(lat, lng)}
                />
                <p style={{ fontSize: '0.8rem', color: 'var(--gray-400)', marginTop: '0.5rem', textAlign: 'center' }}>
                  📍 {position.lat.toFixed(5)}, {position.lng.toFixed(5)} — {t(lang, 'manualPin')}
                </p>
              </>
            )}

            {gpsError && (
              <p style={{ color: 'var(--orange-500)', fontSize: '0.85rem', margin: '0.5rem 0' }}>
                ⚠️ GPS error: {gpsError}. {t(lang, 'manualPin')}.
              </p>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
              <Btn variant="secondary" onClick={() => setStep(STEP_REVIEW)}>← Back</Btn>
              <Btn onClick={() => setStep(STEP_CONFIRM)}>
                {t(lang, 'confirmReport')} →
              </Btn>
            </div>
          </Card>
        )}

        {/* ── STEP 4: Confirm ───────────────────────────────────────── */}
        {step === STEP_CONFIRM && (
          <Card>
            <StepHeader step="4" label={t(lang, 'confirmReport')} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <Row label="Category">
                <CategoryBadge category={category} lang={lang} />
              </Row>
              <Row label="Description">
                <span style={{ color: 'var(--gray-700)', fontSize: '0.95rem' }}>{transcript}</span>
              </Row>
              {position && (
                <Row label="Location">
                  <span style={{ color: 'var(--gray-600)', fontSize: '0.85rem' }}>
                    📍 {position.lat.toFixed(5)}, {position.lng.toFixed(5)}
                  </span>
                </Row>
              )}
            </div>

            {apiError && (
              <p style={{ color: 'var(--red-500)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                ⚠️ {apiError}
              </p>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Btn variant="secondary" onClick={() => setStep(STEP_LOCATION)}>← Back</Btn>
              <Btn onClick={handleSubmit} disabled={submitting}>
                {submitting
                  ? <><Spinner size={18} color="#fff" /> {t(lang, 'submitting')}</>
                  : `✅ ${t(lang, 'submit')}`}
              </Btn>
            </div>
          </Card>
        )}

        {/* ── STEP 5: Success ───────────────────────────────────────── */}
        {step === STEP_SUCCESS && report && (
          <Card style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '4rem', marginBottom: '0.5rem' }}>🎉</div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--green-700)', marginBottom: '0.5rem' }}>
              {t(lang, 'success')}
            </h2>
            {lang === 'kn' && <p style={{ color: 'var(--green-800)', marginBottom: '1rem' }}>ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ದಾಖಲಿಸಲಾಗಿದೆ. ಧನ್ಯವಾದಗಳು!</p>}
            {lang === 'hi' && <p style={{ color: 'var(--green-800)', marginBottom: '1rem' }}>आपकी समस्या सफलतापूर्वक दर्ज हो गई है। धन्यवाद!</p>}
            {lang === 'ta' && <p style={{ color: 'var(--green-800)', marginBottom: '1rem' }}>உங்கள் பிரச்சனை வெற்றிகரமாக பதிவு செய்யப்பட்டது. நன்றி!</p>}
            {lang === 'en' && <p style={{ color: 'var(--green-800)', marginBottom: '1rem' }}>Your report has been successfully submitted. Thank you!</p>}

            <div style={{
              background: 'var(--green-50)', borderRadius: 'var(--radius-lg)',
              padding: '1rem', marginBottom: '1.5rem',
            }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--gray-500)', marginBottom: '0.25rem' }}>
                {t(lang, 'reportId')}
              </p>
              <code style={{ fontSize: '0.85rem', color: 'var(--green-800)', wordBreak: 'break-all' }}>
                {report.id}
              </code>
            </div>

            <CategoryBadge category={report.category} lang={lang} />

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Btn variant="secondary" onClick={handleReset}>
                {t(lang, 'newReport')}
              </Btn>
              <Btn onClick={() => navigate('/dashboard')}>
                {t(lang, 'viewDashboard')} →
              </Btn>
            </div>
          </Card>
        )}
      </div>
    </main>
  )
}

function Row({ label, children }) {
  return (
    <div style={{
      display: 'flex', gap: '0.5rem', alignItems: 'flex-start',
      background: 'var(--gray-50)', borderRadius: 'var(--radius)',
      padding: '0.6rem 0.75rem',
    }}>
      <span style={{ fontWeight: 600, color: 'var(--gray-500)', fontSize: '0.82rem',
                     minWidth: 90, paddingTop: '2px' }}>
        {label}
      </span>
      <div style={{ flex: 1 }}>{children}</div>
    </div>
  )
}
