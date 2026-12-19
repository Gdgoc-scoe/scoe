import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import type { Achievement, ActivityAdmin, AdminUserRow, Page, ProfileStats, Role, SubmissionAdmin } from '../../lib/types'
import { fmtDate, fmtDateTime } from '../../lib/format'
import { Spinner } from '../../components/ui/States'
import { UserAvatar } from '../../components/ui/UserAvatar'
import { Btn, Card, ErrorText, Input, Pill, Select, Textarea, useInvalidate } from './ui'

function Evaluate({ s }: { s: SubmissionAdmin }) {
  const inv = useInvalidate()
  const [score, setScore] = useState(s.score != null ? String(s.score) : '')
  const [feedback, setFeedback] = useState(s.feedback ?? '')
  const m = useMutation({
    mutationFn: () => api.post(`/admin/submissions/${s.id}/evaluate`, { score: Number(score), feedback: feedback || null }),
    onSuccess: () => inv('admin-submissions', 'admin-activities', 'admin-overview'),
  })
  return (
    <li className="py-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold text-ink">{s.name} <span className="text-ink-3 font-normal">@{s.username}</span></p>
        <span className="flex items-center gap-2 text-xs text-ink-3">
          {s.activity_title} · {s.submitted_at ? fmtDateTime(s.submitted_at) : ''}
          {s.status === 'evaluated' ? <Pill tone="green">{s.score}/{s.max_score}</Pill> : <Pill tone="yellow">Needs score</Pill>}
        </span>
      </div>
      {s.content && <p className="whitespace-pre-wrap rounded-xl bg-surface-2 border border-line p-3 text-sm text-ink max-h-60 overflow-y-auto" data-lenis-prevent>{s.content}</p>}
      {s.link_url && <a href={s.link_url} target="_blank" rel="noopener noreferrer" className="text-sm text-accent underline break-all">{s.link_url}</a>}
      <div className="flex flex-wrap items-start gap-2">
        <Input type="number" min={0} max={s.max_score ?? undefined} value={score} onChange={(e) => setScore(e.target.value)} aria-label="Score" className="w-24" placeholder="Score" />
        <span className="self-center text-sm text-ink-3">/ {s.max_score}</span>
        <Textarea rows={1} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Feedback (shown after results are published)" className="flex-1 min-w-[200px]" />
        <Btn onClick={() => m.mutate()} disabled={m.isPending || score === ''}>{m.isPending ? 'Saving…' : 'Save score'}</Btn>
      </div>
      {m.isSuccess && <p className="text-xs text-[#188038]">Saved.</p>}
      <ErrorText error={m.error} />
    </li>
  )
}

export function AdminSubmissions() {
  const [activity, setActivity] = useState('')
  const [status, setStatus] = useState('submitted')
  const acts = useQuery({ queryKey: ['admin-activities'], queryFn: () => api.get<ActivityAdmin[]>('/admin/activities') })
  const q = useQuery({
    queryKey: ['admin-submissions', activity, status],
    queryFn: () => api.get<SubmissionAdmin[]>(`/admin/submissions?${new URLSearchParams({ ...(activity ? { activity_id: activity } : {}), ...(status ? { status } : {}) })}`),
  })
  const list = q.data ?? []
  return (
    <Card
      title="Submissions"
      actions={
        <>
          <Select value={activity} onChange={(e) => setActivity(e.target.value)} aria-label="Activity" className="w-56">
            <option value="">All challenges</option>
            {(acts.data ?? []).filter((a) => a.kind === 'submission').map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="w-40">
            <option value="submitted">Needs score</option>
            <option value="evaluated">Scored</option>
            <option value="">All</option>
          </Select>
        </>
      }
    >
      {q.isLoading ? <Spinner /> : !list.length ? (
        <p className="text-sm text-ink-3">Nothing here. Quiz attempts are scored automatically and don’t appear in this list.</p>
      ) : (
        <ul className="divide-y divide-line">{list.map((s) => <Evaluate key={s.id} s={s} />)}</ul>
      )}
    </Card>
  )
}

function UserDetail({ u, onClose }: { u: AdminUserRow; onClose: () => void }) {
  const { user: me } = useAuth()
  const inv = useInvalidate()
  const stats = useQuery({ queryKey: ['admin-user', u.id], queryFn: () => api.get<ProfileStats>(`/admin/users/${u.id}/stats`) })
  const achievements = useQuery({ queryKey: ['admin-achievements'], queryFn: () => api.get<Achievement[]>('/admin/achievements') })
  const [code, setCode] = useState('')
  const role = useMutation({ mutationFn: (body: { role?: Role; is_active?: boolean }) => api.patch(`/admin/users/${u.id}`, body), onSuccess: () => inv('admin-users') })
  const award = useMutation({ mutationFn: () => api.post<{ message: string }>(`/admin/users/${u.id}/achievements/${code}`), onSuccess: () => inv('admin-user') })
  return (
    <Card title={<span className="flex items-center gap-3"><UserAvatar name={u.name} url={u.avatar_url} size={36} /> {u.name}</span>} actions={<Btn variant="ghost" onClick={onClose}>Close</Btn>}>
      <p className="text-sm text-ink-2">@{u.username} · {u.email} · joined {fmtDate(u.created_at)}</p>
      {me?.role === 'admin' && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Select defaultValue={u.role} onChange={(e) => role.mutate({ role: e.target.value as Role })} aria-label="Role" className="w-44" disabled={u.id === me.id}>
            <option value="participant">Participant</option>
            <option value="organizer">Organizer</option>
            <option value="admin">Administrator</option>
          </Select>
          <Btn variant={u.is_active ? 'danger' : 'secondary'} disabled={u.id === me.id} onClick={() => role.mutate({ is_active: !u.is_active })}>{u.is_active ? 'Disable account' : 'Re-enable account'}</Btn>
          {role.isSuccess && <span className="text-xs text-[#188038]">Updated — they’ll be asked to sign in again.</span>}
          <ErrorText error={role.error} />
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Select value={code} onChange={(e) => setCode(e.target.value)} aria-label="Achievement" className="w-56">
          <option value="">Award an achievement…</option>
          {(achievements.data ?? []).map((a) => <option key={a.code} value={a.code}>{a.name}</option>)}
        </Select>
        <Btn variant="secondary" disabled={!code || award.isPending} onClick={() => award.mutate()}>Award</Btn>
        {award.data && <span className="text-xs text-[#188038]">{award.data.message}</span>}
      </div>
      {stats.data && (
        <div className="mt-5 grid sm:grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl border border-line p-3"><b className="text-ink text-lg">{stats.data.total_points}</b><br /><span className="text-ink-3">points{stats.data.rank ? ` · rank #${stats.data.rank}` : ''}</span></div>
          <div className="rounded-xl border border-line p-3"><b className="text-ink text-lg">{stats.data.events.length}</b><br /><span className="text-ink-3">events</span></div>
          <div className="rounded-xl border border-line p-3"><b className="text-ink text-lg">{stats.data.attempts.length}</b><br /><span className="text-ink-3">Arena entries</span></div>
          {stats.data.attempts.length > 0 && (
            <ul className="sm:col-span-3 divide-y divide-line">
              {stats.data.attempts.map((a, i) => <li key={i} className="py-1.5 flex justify-between gap-2"><span className="text-ink">{a.activity_title}</span><span className="text-ink-2">{a.score != null ? `${a.score}/${a.max_score}` : a.status}</span></li>)}
            </ul>
          )}
        </div>
      )}
    </Card>
  )
}

export function AdminUsers() {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<AdminUserRow | null>(null)
  const users = useQuery({ queryKey: ['admin-users', q, page], queryFn: () => api.get<Page<AdminUserRow>>(`/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page) })}`), placeholderData: (p) => p })
  const pages = users.data ? Math.max(1, Math.ceil(users.data.total / users.data.page_size)) : 1
  return (
    <div className="space-y-5">
      {open && <UserDetail key={open.id} u={open} onClose={() => setOpen(null)} />}
      <Card title={`Participants (${users.data?.total ?? 0})`} actions={
        <label className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-3" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Search name, email, username" className="pl-9 w-64" aria-label="Search participants" />
        </label>
      }>
        {users.isLoading ? <Spinner /> : (
          <ul className="divide-y divide-line">
            {(users.data?.items ?? []).map((u) => (
              <li key={u.id}>
                <button type="button" onClick={() => setOpen(u)} className="w-full py-2.5 flex items-center gap-3 text-left cursor-pointer hover:bg-surface-2 rounded-xl px-2">
                  <UserAvatar name={u.name} url={u.avatar_url} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink">{u.name} <span className="text-ink-3 font-normal">@{u.username}</span></span>
                    <span className="block truncate text-xs text-ink-3">{u.email}</span>
                  </span>
                  {!u.is_active && <Pill tone="red">Disabled</Pill>}
                  <Pill tone={u.role === 'admin' ? 'red' : u.role === 'organizer' ? 'blue' : 'grey'}>{u.role}</Pill>
                </button>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <div className="mt-3 flex items-center justify-center gap-3">
            <Btn variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn>
            <span className="text-sm text-ink-2">{page} / {pages}</span>
            <Btn variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Btn>
          </div>
        )}
      </Card>
    </div>
  )
}
