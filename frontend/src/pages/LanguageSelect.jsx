/**
 * LanguageSelect – landing page with language picker
 */
import React, { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { LanguageContext } from '../App'
import { t } from '../utils/i18n'

const LANGUAGES = [
  { code: 'kn', label: 'ಕನ್ನಡ',    sub: 'Kannada'   },
  { code: 'hi', label: 'हिन्दी',   sub: 'Hindi'     },
  { code: 'ta', label: 'தமிழ்',    sub: 'Tamil'     },
  { code: 'te', label: 'తెలుగు',   sub: 'Telugu'    },
  { code: 'ml', label: 'മലയാളം', sub: 'Malayalam' },
  { code: 'en', label: 'English',   sub: 'English'   },
]

export default function LanguageSelect() {
  const { lang, setLang } = useContext(LanguageContext)
  const navigate = useNavigate()

  return (
    <main style={{
      minHeight: 'calc(100vh - 56px)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '2rem 1rem',
      background: 'linear-gradient(160deg, var(--green-50) 0%, var(--green-100) 100%)',
    }}>
      {/* Hero */}
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div style={{ fontSize: '4rem', marginBottom: '0.5rem' }}>🌿</div>
        <h1 style={{
          fontSize: 'clamp(1.8rem, 5vw, 2.5rem)',
          fontWeight: 800, color: 'var(--green-800)',
          letterSpacing: '-1px', marginBottom: '0.4rem',
        }}>
          NammaVoice
        </h1>
        <p style={{ fontSize: '1.1rem', color: 'var(--green-700)', fontWeight: 500 }}>
          {t(lang, 'tagline')}
        </p>
        <p style={{ color: 'var(--gray-500)', marginTop: '0.5rem' }}>
          {t(lang, 'selectLang')}
        </p>
      </div>

      {/* Language Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: '0.75rem',
        width: '100%', maxWidth: 520,
        marginBottom: '2rem',
      }}>
        {LANGUAGES.map(l => (
          <button
            key={l.code}
            onClick={() => setLang(l.code)}
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-lg)',
              border: lang === l.code
                ? '2.5px solid var(--green-600)'
                : '2px solid var(--gray-200)',
              background: lang === l.code ? 'var(--green-100)' : 'var(--white)',
              color: lang === l.code ? 'var(--green-800)' : 'var(--gray-700)',
              fontWeight: lang === l.code ? 700 : 500,
              fontSize: '1.05rem',
              cursor: 'pointer',
              transition: 'all 0.15s',
              boxShadow: lang === l.code ? 'var(--shadow)' : 'var(--shadow-sm)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem',
            }}
          >
            <span style={{ fontSize: '1.4rem' }}>{l.label}</span>
            <span style={{ fontSize: '0.78rem', opacity: 0.7 }}>{l.sub}</span>
          </button>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={() => navigate('/report')}
        style={{
          background: 'linear-gradient(135deg, var(--green-600), var(--green-700))',
          color: '#fff',
          border: 'none',
          borderRadius: 'var(--radius-xl)',
          padding: '0.9rem 2.5rem',
          fontSize: '1.1rem',
          fontWeight: 700,
          cursor: 'pointer',
          boxShadow: 'var(--shadow-lg)',
          letterSpacing: '0.3px',
          transition: 'transform 0.15s',
        }}
        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.04)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
      >
        {t(lang, 'startBtn')} →
      </button>

      {/* Features strip */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: '1rem',
        justifyContent: 'center', marginTop: '2.5rem', maxWidth: 520,
      }}>
        {[
          ['🎙️', 'Voice First'],
          ['🗺️', 'GPS Location'],
          ['🌐', '6 Languages'],
          ['📊', 'Live Dashboard'],
        ].map(([icon, label]) => (
          <div key={label} style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            background: 'var(--white)', borderRadius: 'var(--radius)',
            padding: '0.4rem 0.8rem', fontSize: '0.85rem',
            color: 'var(--gray-600)', boxShadow: 'var(--shadow-sm)',
          }}>
            <span>{icon}</span> {label}
          </div>
        ))}
      </div>
    </main>
  )
}
