/**
 * Spinner – simple loading indicator
 */
import React from 'react'

const spin = `
@keyframes nvSpin {
  to { transform: rotate(360deg); }
}
`

export default function Spinner({ size = 32, color = 'var(--green-600)' }) {
  return (
    <>
      <style>{spin}</style>
      <div style={{
        width: size, height: size,
        border: `3px solid ${color}33`,
        borderTop: `3px solid ${color}`,
        borderRadius: '50%',
        animation: 'nvSpin 0.8s linear infinite',
        display: 'inline-block',
      }} />
    </>
  )
}
