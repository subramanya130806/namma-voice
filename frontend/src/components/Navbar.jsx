/**
 * Navbar – top bar with logo and navigation links
 */
import React, { useContext } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LanguageContext } from '../App'
import { t } from '../utils/i18n'

const styles = {
  nav: {
    position: 'sticky', top: 0, zIndex: 1000,
    background: 'var(--green-700)',
    color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '0.75rem 1.25rem',
    boxShadow: 'var(--shadow)',
  },
  logo: { display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none', color: '#fff' },
  logoIcon: { fontSize: '1.5rem' },
  logoText: { fontWeight: 700, fontSize: '1.1rem', letterSpacing: '-0.5px' },
  links: { display: 'flex', gap: '0.5rem', alignItems: 'center' },
  link: (active) => ({
    padding: '0.4rem 0.9rem',
    borderRadius: 'var(--radius)',
    background: active ? 'rgba(255,255,255,0.2)' : 'transparent',
    color: '#fff',
    fontWeight: active ? 600 : 400,
    fontSize: '0.9rem',
    textDecoration: 'none',
    transition: 'background 0.2s',
  }),
}

export default function Navbar() {
  const { lang } = useContext(LanguageContext)
  const { pathname } = useLocation()

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.logo}>
        <span style={styles.logoIcon}>🌿</span>
        <span style={styles.logoText}>NammaVoice</span>
      </Link>
      <div style={styles.links}>
        <Link to="/report"    style={styles.link(pathname === '/report')}>
          {t(lang, 'report')}
        </Link>
        <Link to="/dashboard" style={styles.link(pathname === '/dashboard')}>
          {t(lang, 'dashboard')}
        </Link>
      </div>
    </nav>
  )
}
