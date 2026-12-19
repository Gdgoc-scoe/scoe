import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, LogIn, LogOut, Shield, User } from 'lucide-react'
import { useAuth, isStaff } from '../../lib/auth'
import { ThemeSelector } from '../ui/ThemeToggle'
import { UserAvatar } from '../ui/UserAvatar'

/** Top-right account control: avatar (signed in) or "Sign in", with a menu that also holds the theme selector. */
export function AccountMenu() {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const item = 'flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-ink hover:bg-surface-2 transition-colors cursor-pointer'

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={user ? `Account menu for ${user.name}` : 'Sign in and settings'}
        className="flex items-center gap-2 h-10 pl-1 pr-1 sm:pr-3 rounded-full border border-line bg-surface shadow-[0_2px_10px_rgba(0,0,0,0.04)] hover:border-line-strong transition-colors cursor-pointer"
      >
        {user ? (
          <>
            <UserAvatar name={user.name} url={user.avatar_url} size={32} />
            <span className="hidden sm:inline text-[13px] font-semibold text-ink max-w-[120px] truncate">{user.username}</span>
          </>
        ) : (
          <>
            <span className="w-8 h-8 rounded-full bg-accent-soft text-accent flex items-center justify-center">
              <User className="w-4 h-4" />
            </span>
            <span className="hidden sm:inline text-[13px] font-semibold text-ink">Sign in</span>
          </>
        )}
      </button>

      {open && (
        <div role="menu" className="page-fade-enter absolute right-0 mt-2 w-72 z-[70] rounded-2xl border border-line bg-surface p-2 shadow-[0_18px_50px_rgba(0,0,0,0.16)]">
          {user ? (
            <div className="flex items-center gap-3 px-3 py-2.5 mb-1 border-b border-line">
              <UserAvatar name={user.name} url={user.avatar_url} size={38} />
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink truncate">{user.name}</p>
                <p className="text-xs text-ink-3 truncate">@{user.username}</p>
              </div>
            </div>
          ) : (
            <Link role="menuitem" to={`/login?next=${encodeURIComponent(pathname)}`} className={item}>
              <LogIn className="w-4 h-4 text-accent" /> Sign in or create account
            </Link>
          )}
          {user && (
            <Link role="menuitem" to="/profile" className={item}>
              <LayoutDashboard className="w-4 h-4 text-accent" /> My dashboard
            </Link>
          )}
          {isStaff(user) && (
            <Link role="menuitem" to="/admin" className={item}>
              <Shield className="w-4 h-4 text-[#34a853]" /> Admin dashboard
            </Link>
          )}
          <div className="px-3 pt-3 pb-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-3 mb-2">Appearance</p>
            <ThemeSelector size="sm" />
          </div>
          {user && (
            <button
              type="button"
              role="menuitem"
              className={item}
              onClick={async () => {
                await signOut()
                navigate('/')
              }}
            >
              <LogOut className="w-4 h-4 text-[#ea4335]" /> Sign out
            </button>
          )}
        </div>
      )}
    </div>
  )
}
