/**
 * CategoryBadge – pill badge for a report category
 */
import React from 'react'
import { t } from '../utils/i18n'

const ICONS = {
  pothole:      '🕳️',
  garbage:      '🗑️',
  water_leakage:'💧',
  drainage:     '🚰',
  streetlight:  '💡',
  road_damage:  '🛣️',
  encroachment: '🚧',
  other:        '📌',
}

const COLORS = {
  pothole:       { bg: '#fef3c7', color: '#92400e' },
  garbage:       { bg: '#dcfce7', color: '#166534' },
  water_leakage: { bg: '#dbeafe', color: '#1e40af' },
  drainage:      { bg: '#ede9fe', color: '#5b21b6' },
  streetlight:   { bg: '#fef9c3', color: '#854d0e' },
  road_damage:   { bg: '#fee2e2', color: '#991b1b' },
  encroachment:  { bg: '#ffedd5', color: '#9a3412' },
  other:         { bg: '#f3f4f6', color: '#374151' },
}

export default function CategoryBadge({ category, lang = 'en', size = 'md' }) {
  const { bg, color } = COLORS[category] || COLORS.other
  const icon  = ICONS[category] || '📌'
  const label = t(lang, `categories.${category}`)
  const pad   = size === 'sm' ? '0.2rem 0.5rem' : '0.3rem 0.7rem'
  const fsize = size === 'sm' ? '0.75rem' : '0.85rem'

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
      background: bg, color, borderRadius: '999px',
      padding: pad, fontSize: fsize, fontWeight: 600,
    }}>
      {icon} {label}
    </span>
  )
}
