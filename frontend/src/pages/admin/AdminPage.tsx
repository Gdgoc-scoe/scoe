import { NavLink, Route, Routes } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, ClipboardCheck, Gamepad2, Gift, LayoutDashboard, Newspaper, Palette, Radio, ShieldAlert, Users } from 'lucide-react'
import { api } from '../../lib/api'
import { isStaff, useAuth } from '../../lib/auth'
import { SignInPrompt, Spinner } from '../../components/ui/States'
import { EmptyState } from '../../components/ui/PageHeaders'
import { AdminEvents } from './AdminEvents'
import { AdminArena } from './AdminArena'
import { AdminLiveRooms } from './AdminLiveRooms'
import { AdminArenaLook } from './AdminArenaLook'
import { AdminSubmissions, AdminUsers } from './AdminPeople'
import { AdminContent } from './AdminContent'
import { AdminRewards } from './AdminRewards'
import { Card } from './ui'
import { cn } from '../../lib/cn'

const TABS = [
  { to: '/admin', label: 'Overview', Icon: LayoutDashboard },
  { to: '/admin/events', label: 'Events', Icon: CalendarDays },
  { to: '/admin/live', label: 'Live Arena', Icon: Radio },
  { to: '/admin/live-look', label: 'Arena look', Icon: Palette },
  { to: '/admin/arena', label: 'Arena (legacy)', Icon: Gamepad2 },
  { to: '/admin/submissions', label: 'Submissions', Icon: ClipboardCheck },
  { to: '/admin/participants', label: 'Participants', Icon: Users },
  { to: '/admin/content', label: 'Content', Icon: Newspaper },
  { to: '/admin/rewards', label: 'Rewards', Icon: Gift, adminOnly: true },
]

function Overview() {
  const q = useQuery({ queryKey: ['admin-overview'], queryFn: () => api.get<Record<string, number>>('/admin/overview') })
  const tiles: Array<[string, string, string]> = [
    ['users', 'Accounts', '#4285f4'],
    ['published_events', 'Published events', '#34a853'],
    ['registrations', 'Registrations', '#fbbc05'],
    ['live_activities', 'Active activities', '#ea4335'],
    ['live_rooms', 'Live Arena rooms', '#33e0ff'],
    ['pending_submissions', 'Submissions to score', '#a142f4'],
    ['pending_redemptions', 'Rewards to verify', '#fbbc05'],
  ]
  return (
    <Card title="Overview">
      {q.isLoading ? <Spinner /> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {tiles.map(([k, label, color]) => (
            <div key={k} className="rounded-2xl border border-line p-4 border-t-[3px]" style={{ borderTopColor: color }}>
              <div className="text-3xl font-bold text-ink tabular-nums">{q.data?.[k] ?? 0}</div>
              <div className="text-xs font-bold text-ink-2 mt-1">{label}</div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-5 text-sm text-ink-2">
        Typical flow: create and publish an <b>event</b> → add <b>Arena</b> activities (quiz questions, challenge, or AI Playground link) and switch them on → score <b>submissions</b> → <b>publish results</b> to award points.
      </p>
    </Card>
  )
}

export function AdminPage() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <div className="w-full px-4 py-16"><SignInPrompt next="/admin" title="Organisers: sign in to continue" /></div>
  if (!isStaff(user))
    return (
      <div className="w-full px-4 py-16">
        <EmptyState title="Organisers only">
          <span className="inline-flex items-center gap-1.5"><ShieldAlert className="w-4 h-4" /> Your account doesn’t have organiser access.</span>
        </EmptyState>
      </div>
    )

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#188038] dark:text-[#81c995]">{user.role === 'admin' ? 'Administrator' : 'Organizer'}</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">Admin dashboard</h1>
        </div>
      </div>
      <nav aria-label="Admin sections" className="flex gap-1.5 overflow-x-auto scrollbar-none pb-2 mb-5 -mx-1 px-1">
        {TABS.filter((t) => !('adminOnly' in t) || user.role === 'admin').map(({ to, label, Icon }) => (
          <NavLink
            key={label}
            to={to}
            end={to === '/admin'}
            className={({ isActive }) => cn('shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-[13px] font-bold transition-all', isActive ? 'bg-accent-soft border-transparent text-accent' : 'border-line text-ink-2 hover:text-ink')}
          >
            <Icon className="w-4 h-4" /> {label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Overview />} />
        <Route path="events" element={<AdminEvents />} />
        <Route path="live" element={<AdminLiveRooms />} />
        <Route path="live-look" element={<AdminArenaLook />} />
        <Route path="arena" element={<AdminArena />} />
        <Route path="submissions" element={<AdminSubmissions />} />
        <Route path="participants" element={<AdminUsers />} />
        <Route path="content" element={<AdminContent />} />
        <Route path="rewards" element={user.role === 'admin' ? <AdminRewards /> : <EmptyState title="Admins only">Only admins can manage rewards and verify requests.</EmptyState>} />
      </Routes>
    </div>
  )
}
