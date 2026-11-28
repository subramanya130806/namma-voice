/**
 * Dashboard – community map + report list + stats
 */
import React, { useContext, useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import L from 'leaflet'
import { LanguageContext } from '../App'
import { t } from '../utils/i18n'
import { fetchReports, fetchStats, upvoteReport } from '../utils/api'
import CategoryBadge from '../components/CategoryBadge'
import StatusBadge   from '../components/StatusBadge'
import Spinner        from '../components/Spinner'

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const CAT_COLORS = {
  pothole:'#f59e0b', garbage:'#22c55e', water_leakage:'#3b82f6',
  drainage:'#8b5cf6', streetlight:'#eab308', road_damage:'#ef4444',
  encroachment:'#f97316', other:'#6b7280',
}

function categoryIcon(cat) {
  const color = CAT_COLORS[cat] || '#6b7280'
  const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40">
    <path d="M14 0C6.27 0 0 6.27 0 14c0 10.5 14 26 14 26S28 24.5 28 14C28 6.27 21.73 0 14 0z" fill="${color}"/>
    <circle cx="14" cy="14" r="6" fill="white"/>
  </svg>`
  return L.divIcon({
    html: svgIcon,
    className: '',
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -38],
  })
}

const DEFAULT_CENTER = [12.9716, 77.5946]

// ── Stat Card ───────────────────────────────────────────────────────────────
function StatCard({ icon, value, label, color = 'var(--green-600)' }) {
  return (
    <div style={{
      background: 'var(--white)', borderRadius: 'var(--radius-lg)',
      padding: '1rem 1.25rem', boxShadow: 'var(--shadow)',
      display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1 1 140px',
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: 'var(--radius)',
        background: `${color}18`, display: 'flex', alignItems: 'center',
        justifyContent: 'center', fontSize: '1.4rem',
      }}>{icon}</div>
      <div>
        <div style={{ fontWeight: 800, fontSize: '1.4rem', color }}>{value}</div>
        <div style={{ fontSize: '0.78rem', color: 'var(--gray-500)', fontWeight: 500 }}>{label}</div>
      </div>
    </div>
  )
}

// ── Report Card ─────────────────────────────────────────────────────────────
function ReportCard({ report, lang, onUpvote }) {
  const [upvoted, setUpvoted] = useState(false)
  const [votes,   setVotes]   = useState(report.upvotes)

  const handleUpvote = async () => {
    if (upvoted) return
    try {
      const r = await upvoteReport(report.id)
      setVotes(r.upvotes)
      setUpvoted(true)
    } catch (_) {}
  }

  const timeAgo = (iso) => {
    const diff = Date.now() - new Date(iso).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 60)   return `${mins}m ago`
    if (mins < 1440) return `${Math.floor(mins/60)}h ago`
    return `${Math.floor(mins/1440)}d ago`
  }

  return (
    <div style={{
      background: 'var(--white)', borderRadius: 'var(--radius-lg)',
      padding: '1rem 1.25rem', boxShadow: 'var(--shadow-sm)',
      border: '1px solid var(--gray-100)', display: 'flex', gap: '0.75rem',
    }}>
      {/* Left: upvote */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem', minWidth: 36 }}>
        <button
          onClick={handleUpvote}
          style={{
            background: upvoted ? 'var(--green-100)' : 'var(--gray-100)',
            border: 'none', borderRadius: 'var(--radius-sm)',
            padding: '0.3rem 0.5rem', cursor: upvoted ? 'default' : 'pointer',
            fontSize: '1rem', transition: 'background 0.15s',
          }}
          title="Upvote this report"
        >▲</button>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gray-600)' }}>{votes}</span>
      </div>

      {/* Right: content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
          <CategoryBadge category={report.category} lang={lang} size="sm" />
          <StatusBadge   status={report.status}     lang={lang} />
        </div>
        <p style={{
          color: 'var(--gray-700)', fontSize: '0.9rem',
          overflow: 'hidden', display: '-webkit-box',
          WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          marginBottom: '0.4rem',
        }}>
          {report.description}
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--gray-400)', flexWrap: 'wrap' }}>
          {report.latitude && <span>📍 {report.latitude.toFixed(3)}, {report.longitude.toFixed(3)}</span>}
          <span>🕐 {timeAgo(report.created_at)}</span>
          <span>🌐 {report.language.toUpperCase()}</span>
        </div>
      </div>
    </div>
  )
}

// ── Dashboard ────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { lang }  = useContext(LanguageContext)
  const navigate  = useNavigate()
  const mapRef    = React.useRef(null)
  const mapInst   = React.useRef(null)
  const markerGroup = React.useRef(null)

  const [reports,  setReports]  = useState([])
  const [stats,    setStats]    = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState(null)
  const [filter,   setFilter]   = useState({ category: '', status: '' })
  const [page,     setPage]     = useState(1)
  const [total,    setTotal]    = useState(0)
  const LIMIT = 10

  // ── Init Map ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (mapInst.current) return
    const map = L.map(mapRef.current).setView(DEFAULT_CENTER, 11)
    mapInst.current = map
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors', maxZoom: 19,
    }).addTo(map)
    markerGroup.current = L.layerGroup().addTo(map)
  }, [])

  // ── Load data ─────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = { page, limit: LIMIT }
      if (filter.category) params.category = filter.category
      if (filter.status)   params.status   = filter.status

      const [rData, sData] = await Promise.all([
        fetchReports(params),
        fetchStats(),
      ])

      setReports(rData.reports)
      setTotal(rData.total)
      setStats(sData)

      // Update map markers
      if (markerGroup.current) {
        markerGroup.current.clearLayers()
        rData.reports
          .filter(r => r.latitude && r.longitude)
          .forEach(r => {
            const popup = `
              <div style="min-width:180px">
                <strong style="color:${CAT_COLORS[r.category]}">${r.category.replace('_',' ')}</strong><br/>
                <small>${r.description.slice(0, 100)}${r.description.length > 100 ? '…' : ''}</small><br/>
                <small style="color:#888">${new Date(r.created_at).toLocaleDateString()}</small>
              </div>`
            L.marker([r.latitude, r.longitude], { icon: categoryIcon(r.category) })
              .bindPopup(popup)
              .addTo(markerGroup.current)
          })

        // Fit bounds if reports have locations
        const located = rData.reports.filter(r => r.latitude && r.longitude)
        if (located.length > 0 && mapInst.current) {
          const bounds = L.latLngBounds(located.map(r => [r.latitude, r.longitude]))
          mapInst.current.fitBounds(bounds.pad(0.2))
        }
      }
    } catch (e) {
      setError(e?.response?.data?.detail || e.message)
    } finally {
      setLoading(false)
    }
  }, [page, filter])

  useEffect(() => { loadData() }, [loadData])

  // ── Category filter pill list ─────────────────────────────────────────────
  const categories = ['','pothole','garbage','water_leakage','drainage','streetlight','road_damage','encroachment','other']
  const statuses   = ['','pending','acknowledged','in_progress','resolved','rejected']

  return (
    <main style={{
      minHeight: 'calc(100vh - 56px)',
      background: 'linear-gradient(160deg, var(--green-50), var(--green-100))',
      padding: '1.5rem 1rem',
    }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>

        {/* ── Header ───────────────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--green-800)' }}>
              📊 {t(lang, 'dashboard')}
            </h1>
            <p style={{ color: 'var(--gray-500)', fontSize: '0.85rem' }}>Community civic reports</p>
          </div>
          <button
            onClick={() => navigate('/report')}
            style={{
              background: 'var(--green-600)', color: '#fff',
              border: 'none', borderRadius: 'var(--radius-lg)',
              padding: '0.6rem 1.25rem', fontWeight: 600,
              cursor: 'pointer', fontSize: '0.95rem',
            }}
          >
            + {t(lang, 'newReport')}
          </button>
        </div>

        {/* ── Stats ────────────────────────────────────────────────── */}
        {stats && (
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
            <StatCard icon="📋" value={stats.total} label="Total Reports" color="var(--green-600)" />
            {stats.by_status?.map(s => (
              <StatCard
                key={s.status}
                icon={s.status==='resolved'?'✅':s.status==='in_progress'?'🔧':'⏳'}
                value={s.cnt}
                label={t(lang, `statuses.${s.status}`)}
                color={s.status==='resolved'?'#22c55e':s.status==='in_progress'?'#f97316':'#f59e0b'}
              />
            ))}
          </div>
        )}

        {/* ── Map ──────────────────────────────────────────────────── */}
        <div style={{
          borderRadius: 'var(--radius-xl)', overflow: 'hidden',
          boxShadow: 'var(--shadow-lg)', marginBottom: '1.25rem',
        }}>
          <div ref={mapRef} style={{ height: 320, width: '100%' }} />
        </div>

        {/* ── Category legend ───────────────────────────────────────── */}
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          {Object.entries(CAT_COLORS).map(([cat, color]) => (
            <span key={cat} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem',
              fontSize: '0.75rem', color: 'var(--gray-600)' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: color, display: 'inline-block' }}/>
              {t(lang, `categories.${cat}`)}
            </span>
          ))}
        </div>

        {/* ── Filters ──────────────────────────────────────────────── */}
        <div style={{
          background: 'var(--white)', borderRadius: 'var(--radius-lg)',
          padding: '0.75rem 1rem', boxShadow: 'var(--shadow-sm)',
          display: 'flex', gap: '0.75rem', flexWrap: 'wrap',
          alignItems: 'center', marginBottom: '1rem',
        }}>
          <FilterSelect
            label="Category" value={filter.category}
            options={categories.map(c => ({ value: c, label: c ? t(lang, `categories.${c}`) : 'All Categories' }))}
            onChange={v => { setFilter(f => ({...f, category: v})); setPage(1) }}
          />
          <FilterSelect
            label="Status" value={filter.status}
            options={statuses.map(s => ({ value: s, label: s ? t(lang, `statuses.${s}`) : 'All Statuses' }))}
            onChange={v => { setFilter(f => ({...f, status: v})); setPage(1) }}
          />
          <button
            onClick={() => { setFilter({ category: '', status: '' }); setPage(1) }}
            style={{
              background: 'var(--gray-100)', border: 'none',
              borderRadius: 'var(--radius)', padding: '0.4rem 0.75rem',
              fontSize: '0.85rem', cursor: 'pointer', color: 'var(--gray-600)',
            }}
          >
            Reset
          </button>
          <button
            onClick={loadData}
            style={{
              background: 'var(--green-100)', border: 'none',
              borderRadius: 'var(--radius)', padding: '0.4rem 0.75rem',
              fontSize: '0.85rem', cursor: 'pointer', color: 'var(--green-700)',
              marginLeft: 'auto',
            }}
          >
            🔄 Refresh
          </button>
        </div>

        {/* ── Report List ───────────────────────────────────────────── */}
        {error && (
          <div style={{
            background: '#fee2e2', border: '1px solid #fca5a5',
            borderRadius: 'var(--radius-lg)', padding: '1rem',
            color: 'var(--red-600)', marginBottom: '1rem',
          }}>
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Spinner size={40} />
          </div>
        ) : reports.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>📭</div>
            <p>No reports yet. Be the first to report!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {reports.map(r => (
              <ReportCard key={r.id} report={r} lang={lang} />
            ))}
          </div>
        )}

        {/* ── Pagination ───────────────────────────────────────────── */}
        {total > LIMIT && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
            <PaginationBtn disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹ Prev</PaginationBtn>
            <span style={{ padding: '0.5rem 0.75rem', color: 'var(--gray-500)', fontSize: '0.85rem' }}>
              Page {page} of {Math.ceil(total / LIMIT)}
            </span>
            <PaginationBtn disabled={page >= Math.ceil(total / LIMIT)} onClick={() => setPage(p => p + 1)}>Next ›</PaginationBtn>
          </div>
        )}

      </div>
    </main>
  )
}

function FilterSelect({ label, value, options, onChange }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      aria-label={label}
      style={{
        borderRadius: 'var(--radius)', border: '1.5px solid var(--gray-200)',
        padding: '0.4rem 0.6rem', fontSize: '0.85rem',
        background: 'var(--white)', cursor: 'pointer',
        color: 'var(--gray-700)',
      }}
    >
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

function PaginationBtn({ children, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '0.5rem 0.9rem',
        borderRadius: 'var(--radius)',
        border: '1.5px solid var(--gray-200)',
        background: disabled ? 'var(--gray-50)' : 'var(--white)',
        color: disabled ? 'var(--gray-300)' : 'var(--green-600)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontWeight: 600, fontSize: '0.9rem',
      }}
    >
      {children}
    </button>
  )
}
