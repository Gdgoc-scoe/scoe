import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { WarpOverlay } from './WarpOverlay'
import './arena-retro.css'

/**
 * Full-bleed Arena "world" — no campus header/footer/bottom nav.
 * The /arena gate has no header here: its links live on the TV screen (see ArenaPage).
 */
export function ArenaLayout() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const isGate = pathname === '/arena' || pathname === '/arena/'
  // Live rooms bring their own header and backdrop (see LiveRoomPage).
  const isLive = pathname.startsWith('/arena/live/')

  useEffect(() => {
    document.documentElement.classList.add('arena-mode')
    if (isGate) document.documentElement.classList.add('arena-gate-mode')
    else {
      document.documentElement.classList.remove('arena-gate-mode')
    }
    return () => {
      document.documentElement.classList.remove('arena-mode', 'arena-gate-mode')
    }
  }, [isGate])

  return (
    <div className={`arena-retro arena-world${isGate ? ' is-gate' : ''}`}>
      {!isGate && (
        <div className="arena-sky" aria-hidden>
          <div className="arena-stars arena-stars-a" />
          <div className="arena-stars arena-stars-b" />
          <div className="arena-nebula" />
          <div className="arena-floor" />
          {!isLive && <div className="arena-orbs">
            <span className="arena-orb arena-orb-1" />
            <span className="arena-orb arena-orb-2" />
            <span className="arena-orb arena-orb-3" />
          </div>}
          <div className="arena-crt" />
        </div>
      )}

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
      {!isGate && !isLive && (
        <header className="arena-chrome">
          <Link to="/" className="px-btn px-btn-ghost !py-2 !text-[7px] sm:!text-[8px]">
            ← CAMPUS
          </Link>
          <div className="arena-chrome-brand">
            <span className="px-title text-[8px] sm:text-[9px] text-[var(--px-cyan)]">GDGoC SCOE</span>
            <span className="px-title text-[7px] text-[var(--px-pink)]">ARENA OS</span>
          </div>
          <div className="px-chip text-[var(--px-muted)] !text-sm !py-1">
            {user ? (user.name?.split(' ')[0] || user.username || 'PLAYER') : 'GUEST'}
          </div>
        </header>
      )}

      <main key={pathname} className={`arena-stage${isGate ? ' arena-stage-gate' : isLive ? ' arena-stage-live' : ' arena-fade-up'}`}>
        <Outlet />
      </main>

      <WarpOverlay />
    </div>
  )
}
