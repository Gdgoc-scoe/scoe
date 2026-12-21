import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import './arena-retro.css'

/**
 * Full-bleed Arena "world" — no campus header/footer/bottom nav.
 * Entering /arena/* drops you into this shell.
 */
export function ArenaLayout() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const [booting, setBooting] = useState(() => {
    try {
      return sessionStorage.getItem('gdg-arena-booted') !== '1'
    } catch {
      return true
    }
  })

  useEffect(() => {
    if (!booting) return
    const t = window.setTimeout(() => {
      setBooting(false)
      try {
        sessionStorage.setItem('gdg-arena-booted', '1')
      } catch {
        /* ignore */
      }
    }, 1400)
    return () => window.clearTimeout(t)
  }, [booting])

  // Lock page scroll vibe to the arena viewport
  useEffect(() => {
    const prev = document.body.style.overflow
    document.documentElement.classList.add('arena-mode')
    return () => {
      document.documentElement.classList.remove('arena-mode')
      document.body.style.overflow = prev
    }
  }, [])

  return (
    <div className="arena-retro arena-world">
      <div className="arena-sky" aria-hidden>
        <div className="arena-stars arena-stars-a" />
        <div className="arena-stars arena-stars-b" />
        <div className="arena-nebula" />
        <div className="arena-floor" />
        <div className="arena-orbs">
          <span className="arena-orb arena-orb-1" />
          <span className="arena-orb arena-orb-2" />
          <span className="arena-orb arena-orb-3" />
        </div>
        <div className="arena-crt" />
      </div>

      <header className="arena-chrome">
        <Link to="/" className="px-btn px-btn-ghost !py-2 !text-[7px] sm:!text-[8px]">
          ← CAMPUS
        </Link>
        <div className="arena-chrome-brand">
          <span className="px-title text-[8px] sm:text-[9px] text-[var(--px-cyan)]">GDGOC SCOE</span>
          <span className="px-title text-[7px] text-[var(--px-pink)]">ARENA OS</span>
        </div>
        <div className="px-chip text-[var(--px-muted)] !text-sm !py-1">
          {user ? (user.name?.split(' ')[0] || user.username || 'PLAYER') : 'GUEST'}
        </div>
      </header>

      <main key={pathname} className="arena-stage arena-fade-up">
        <Outlet />
      </main>

      {booting && (
        <div className="arena-boot" role="status" aria-live="polite">
          <div className="arena-boot-panel px-panel px-panel-glow">
            <p className="px-title text-[10px] text-[var(--px-cyan)] mb-3">BOOT SEQUENCE</p>
            <p className="px-title text-xs sm:text-sm text-[var(--px-yellow)]">
              ENTERING ARENA<span className="px-blink">_</span>
            </p>
            <div className="arena-boot-bar mt-6" aria-hidden>
              <span />
            </div>
            <p className="text-lg text-[var(--px-muted)] mt-4">Syncing pixel layer…</p>
          </div>
        </div>
      )}
    </div>
  )
}
