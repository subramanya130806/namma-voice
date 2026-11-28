/**
 * StatusBadge – coloured pill for report status
 */
import React from 'react'
import { t } from '../utils/i18n'

const COLORS = {
  pending:     { bg: '#fef3c7', color: '#92400e' },
  acknowledged:{ bg: '#dbeafe', color: '#1e40af' },
  in_progress: { bg: '#ffedd5', color: '#9a3412' },
  resolved:    { bg: '#dcfce7', color: '#166534' },
  rejected:    { bg: '#fee2e2', color: '#991b1b' },
}

export default function StatusBadge({ status, lang = 'en' }) {
  const { bg, color } = COLORS[status] || COLORS.pending
  return (
    <span style={{
      display: 'inline-block',
      background: bg, color,
      borderRadius: '999px',
      padding: '0.2rem 0.6rem',
      fontSize: '0.78rem',
      fontWeight: 600,
    }}>
      {t(lang, `statuses.${status}`)}
    </span>
  )
}
