import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, LogIn, LogOut, Shield, User } from 'lucide-react'
import { useAuth, isStaff } from '../../lib/auth'
import { UserAvatar } from '../ui/UserAvatar'

/** Top-right account control on the black header: avatar (signed in) or "Sign in". */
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
        aria-label={user ? `Account menu for ${user.name}` : 'Sign in'}
        className="flex items-center gap-2 h-10 pl-1 pr-1 sm:pr-3 rounded-full border-[3px] border-white bg-white text-black hover:bg-[#fbbc04] hover:border-[#fbbc04] transition-colors cursor-pointer"
      >
        {user ? (
          <>
            <UserAvatar name={user.name} url={user.avatar_url} size={32} />
            <span className="hidden sm:inline font-['Anton',Impact,sans-serif] uppercase tracking-wide text-[15px] max-w-[120px] truncate">{user.username}</span>
          </>
        ) : (
          <>
            <span className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center">
              <User className="w-4 h-4" />
            </span>
            <span className="hidden sm:inline font-['Anton',Impact,sans-serif] uppercase tracking-wide text-[15px]">Sign in</span>
          </>
        )}
      </button>

      {open && (
        <div role="menu" className="page-fade-enter absolute right-0 mt-3 w-72 z-[70] rounded-2xl border-[3px] border-black bg-white text-[#111] p-2 shadow-[0_8px_0_#000] [--c-ink:#111] [--c-ink-3:#6b7280] [--c-surface-2:#f3f4f6] [--c-line:#e5e7eb] [--c-accent:#1a73e8]">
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
