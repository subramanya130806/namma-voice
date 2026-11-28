/**
 * MicButton – large animated microphone button
 */
import React from 'react'

const pulse = `
@keyframes nvPulse {
  0%   { box-shadow: 0 0 0 0   rgba(34,197,94,0.6); }
  70%  { box-shadow: 0 0 0 20px rgba(34,197,94,0);   }
  100% { box-shadow: 0 0 0 0   rgba(34,197,94,0);    }
}
`

export default function MicButton({ recording, onClick, disabled, label }) {
  return (
    <>
      <style>{pulse}</style>
      <button
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        style={{
          width: 100, height: 100,
          borderRadius: '50%',
          border: 'none',
          background: recording
            ? 'linear-gradient(135deg, #ef4444, #dc2626)'
            : 'linear-gradient(135deg, #22c55e, #15803d)',
          color: '#fff',
          fontSize: '2.5rem',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          animation: recording ? 'nvPulse 1.2s infinite' : 'none',
          transition: 'transform 0.15s, opacity 0.15s',
          transform: disabled ? 'scale(0.95)' : 'scale(1)',
          opacity: disabled ? 0.6 : 1,
          boxShadow: 'var(--shadow-lg)',
        }}
        onMouseEnter={e => { if (!disabled) e.currentTarget.style.transform = 'scale(1.07)' }}
        onMouseLeave={e => { e.currentTarget.style.transform = disabled ? 'scale(0.95)' : 'scale(1)' }}
      >
        {recording ? '⏹' : '🎤'}
      </button>
    </>
  )
}
