import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { GdgLogo } from '../icons/BrandIcons'
import { AccountMenu } from './AccountMenu'
import { useAuth, isStaff } from '../../lib/auth'
import { NAV_ITEMS } from './nav'
import { MusicDisc } from './MusicDisc'

/**
 * Site header in the style of my.moodi.org: a black bar with condensed uppercase links and a
 * red pill. On narrower screens a "MENU +" button opens a full-screen menu that wipes in with
 * stacked Google-colour panels. (Replaces the floating bottom navigation island.)
 */
export function Header() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const menuBtn = useRef<HTMLButtonElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => closeBtn.current?.focus(), 60)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      menuBtn.current?.focus()
    }
  }, [open])

  return (
    <>
      <header className="mi-header w-full select-none">
        <div className="mx-auto max-w-[1600px] h-16 sm:h-[72px] px-3 sm:px-8 lg:px-12 grid grid-cols-[1fr_auto_1fr] xl:flex items-center justify-between gap-2 sm:gap-4">
          <div className="xl:hidden">
            <button ref={menuBtn} type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="mi-menu"
              className="inline-flex items-center gap-1.5 mi-logo whitespace-nowrap text-sm sm:text-base hover:text-[#fbbc04] transition-colors">
              <span className="flex flex-col gap-[3px]" aria-hidden="true"><span className="block w-4 h-[3px] bg-current" /><span className="block w-4 h-[3px] bg-current" /></span>
              Menu <span aria-hidden="true" className="text-xl leading-none">+</span>
            </button>
          </div>
          <Link to="/" className="flex items-center gap-2 justify-self-center xl:justify-self-auto" aria-label="GDG on Campus SCOE — home">
            <GdgLogo className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 max-[399px]:hidden" />
            <span className="mi-logo whitespace-nowrap text-[1.15rem] min-[400px]:text-[1.25rem] sm:text-[1.7rem]"><span className="mi-name">GDGoC SCOE</span></span>
          </Link>
          <nav aria-label="Main" className="hidden xl:flex items-center gap-7">
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className="mi-navlink">{label}</NavLink>
            ))}
          </nav>
          <div className="flex items-center justify-end gap-2 sm:gap-3">
            <MusicDisc variant="header" />
            {user ? <AccountMenu /> : (
              <>
                <Link to={`/login?next=${encodeURIComponent(pathname)}`} className="mi-navlink hidden sm:inline">Sign in</Link>
                <Link to={`/login?next=${encodeURIComponent(pathname)}`} className="mi-pill">Join</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <div id="mi-menu" className={open ? 'mi-menu open' : 'mi-menu'} aria-hidden={!open} inert={!open}>
        <div className="mi-menu-wipe" /><div className="mi-menu-wipe" /><div className="mi-menu-wipe" />
        <div className="mi-menu-panel" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="h-16 sm:h-[72px] px-4 sm:px-8 flex items-center justify-between">
            <button ref={closeBtn} type="button" onClick={() => setOpen(false)} className="mi-logo text-base hover:text-[#fbbc04]">Close ✕</button>
            <span className="mi-logo text-[1.6rem]"><span className="mi-name">GDGoC SCOE</span></span>
            <span className="w-16" />
          </div>
          <nav aria-label="Menu links" className="flex-1 px-6 sm:px-12 py-6 flex flex-col justify-center gap-1">
            {NAV_ITEMS.map(({ to, label, end }, i) => (
              <NavLink key={to} to={to} end={end} className="mi-menu-link" style={{ ['--i' as string]: i }} onClick={() => setOpen(false)}>{label}</NavLink>
            ))}
            <NavLink to="/resources" className="mi-menu-link" style={{ ['--i' as string]: NAV_ITEMS.length }}>Resources</NavLink>
          </nav>
          <div className="px-6 sm:px-12 pb-10 flex flex-wrap gap-3">
            {user ? (
              <>
                <Link to="/profile" className="mi-btn mi-btn-white mi-btn-sm">My dashboard</Link>
                {isStaff(user) && <Link to="/admin" className="mi-btn mi-btn-yellow mi-btn-sm">Admin</Link>}
              </>
            ) : <Link to={`/login?next=${encodeURIComponent(pathname)}`} className="mi-btn mi-btn-sm">Sign in / Join</Link>}
          </div>
          <div className="mt-auto h-3 grid grid-cols-4" aria-hidden="true">
            <span className="bg-[#4285f4]" /><span className="bg-[#ea4335]" /><span className="bg-[#fbbc04]" /><span className="bg-[#34a853]" />
          </div>
        </div>
      </div>
    </>
  )
}
