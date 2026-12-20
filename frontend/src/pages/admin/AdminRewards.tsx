import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CheckCircle2, Gift, PackageCheck, Pencil, Plus, ShieldAlert, Trash2, XCircle } from 'lucide-react'
import { api, mediaUrl } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { fmtDate, fmtDateTime } from '../../lib/format'
import type { Page, RedemptionAdmin, RedemptionReview, RedemptionStatus, RewardAdmin, RewardIcon } from '../../lib/types'
import { Spinner } from '../../components/ui/States'
import { UserAvatar } from '../../components/ui/UserAvatar'
import { PixelSprite } from '../../components/rewards/PixelSprite'
import { Btn, Card, ErrorText, Field, ImageUpload, Input, Pill, Select, Textarea, Toggle, useInvalidate } from './ui'
import { cn } from '../../lib/cn'

const ICONS: RewardIcon[] = ['gift', 'trophy', 'shirt', 'sticker', 'mug', 'ticket', 'badge', 'star']
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100)

const STATUS_PILL: Record<RedemptionStatus, { tone: 'green' | 'blue' | 'red' | 'yellow' | 'grey'; label: string }> = {
  pending: { tone: 'yellow', label: 'Needs review' },
  approved: { tone: 'green', label: 'Approved' },
  fulfilled: { tone: 'blue', label: 'Handed over' },
  rejected: { tone: 'red', label: 'Rejected' },
  cancelled: { tone: 'grey', label: 'Cancelled' },
}

function Art({ r, size = 40 }: { r: Pick<RewardAdmin, 'image_url' | 'icon'>; size?: number }) {
  const img = mediaUrl(r.image_url)
  return img ? <img src={img} alt="" className="object-contain [image-rendering:pixelated]" style={{ width: size, height: size }} /> : <PixelSprite name={r.icon} size={size} />
}

// ---- Verification queue ---------------------------------------------------------------------

function Review({ id, onChanged }: { id: number; onChanged: () => void }) {
  const { user: me } = useAuth()
  const inv = useInvalidate()
  const [note, setNote] = useState('')
  const q = useQuery({ queryKey: ['admin-redemption', id], queryFn: () => api.get<RedemptionReview>(`/admin/redemptions/${id}`) })
  const done = () => {
    inv('admin-redemptions', 'admin-redemption', 'admin-rewards', 'admin-overview')
    onChanged()
  }
  const decide = useMutation({
    mutationFn: (approve: boolean) => api.post(`/admin/redemptions/${id}/decision`, { approve, admin_note: note }),
    onSuccess: done,
  })
  const fulfil = useMutation({ mutationFn: () => api.post(`/admin/redemptions/${id}/fulfil`), onSuccess: done })

  if (q.isLoading) return <Spinner />
  if (!q.data) return <ErrorText error={q.error} />
  const r = q.data
  const ev = r.evidence
  const own = me?.id === r.member.id
  const others = Object.entries(ev.other_redemptions)

  return (
    <div className="mt-3 rounded-2xl border border-line bg-surface-2 p-4 space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          ['Lifetime points', ev.balance.earned],
          ['Coins left after this', ev.balance.available],
          ['Leaderboard rank', ev.stats.rank ? `#${ev.stats.rank}` : '—'],
          ['Added by hand', ev.manual_points],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-xl border border-line bg-surface p-3">
            <div className="text-xl font-bold text-ink tabular-nums">{value}</div>
            <div className="text-[11px] font-bold text-ink-3">{label}</div>
          </div>
        ))}
      </div>

      {ev.flags.length > 0 ? (
        <ul className="rounded-xl border border-[#fbbc05]/50 bg-[#fef7e0] dark:bg-[#3d3212] p-3 space-y-1">
          {ev.flags.map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm text-[#7a5400] dark:text-[#fdd663]"><ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" /> {f}</li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 text-sm text-[#188038] dark:text-[#81c995]"><CheckCircle2 className="w-4 h-4" /> Nothing unusual in this member’s history.</p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-3 mb-2">Where the points came from</p>
          {ev.stats.history.length ? (
            <ul className="divide-y divide-line rounded-xl border border-line bg-surface max-h-64 overflow-y-auto" data-lenis-prevent>
              {ev.stats.history.slice(0, 25).map((h, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span className="min-w-0 text-ink truncate">{h.activity_title ?? h.reason}{h.event_title ? <span className="text-ink-3"> · {h.event_title}</span> : null}</span>
                  <span className="shrink-0 font-bold tabular-nums text-ink">+{h.points}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink-3">No points recorded.</p>}
        </div>
        <div className="space-y-2 text-sm text-ink-2">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-3">Participation</p>
          <p><b className="text-ink">{ev.stats.events.length}</b> event registrations · <b className="text-ink">{ev.stats.attempts.length}</b> Arena attempts · <b className="text-ink">{ev.stats.achievements.length}</b> achievements</p>
          <p>Joined {fmtDate(r.member.joined_at)} · <Link to={`/u/${r.member.username}`} className="text-accent underline">public profile</Link></p>
          {others.length > 0 && <p>Other requests: {others.map(([s, n]) => `${n} ${STATUS_PILL[s as RedemptionStatus]?.label.toLowerCase() ?? s}`).join(', ')}</p>}
          {r.user_note && <p className="rounded-xl border border-line bg-surface p-3 text-ink">Member’s note: “{r.user_note}”</p>}
          {r.decided_by && <p>Decided by <b className="text-ink">@{r.decided_by}</b>{r.decided_at ? ` on ${fmtDateTime(r.decided_at)}` : ''}{r.admin_note ? ` — “${r.admin_note}”` : ''}</p>}
        </div>
      </div>

      {r.status === 'pending' && (
        own ? (
          <p className="text-sm font-semibold text-ink-2">This is your own request, so another admin has to review it.</p>
        ) : (
          <div className="space-y-2">
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Note to the member (required when rejecting)" />
            <div className="flex flex-wrap gap-2">
              <Btn onClick={() => decide.mutate(true)} disabled={decide.isPending}><CheckCircle2 className="w-4 h-4" /> Approve</Btn>
              <Btn variant="danger" onClick={() => decide.mutate(false)} disabled={decide.isPending || note.trim().length < 3}><XCircle className="w-4 h-4" /> Reject &amp; refund</Btn>
            </div>
            <ErrorText error={decide.error} />
          </div>
        )
      )}
      {r.status === 'approved' && (
        <div className="space-y-2">
          <Btn onClick={() => fulfil.mutate()} disabled={fulfil.isPending}><PackageCheck className="w-4 h-4" /> Mark as handed over</Btn>
          <ErrorText error={fulfil.error} />
        </div>
      )}
    </div>
  )
}

function Requests() {
  const [status, setStatus] = useState<string>('pending')
  const [open, setOpen] = useState<number | null>(null)
  const q = useQuery({
    queryKey: ['admin-redemptions', status],
    queryFn: () => api.get<Page<RedemptionAdmin>>(`/admin/redemptions?${new URLSearchParams({ ...(status ? { status } : {}), page_size: '100' })}`),
  })
  const list = q.data?.items ?? []
  return (
    <Card
      title="Reward requests"
      actions={
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setOpen(null) }} aria-label="Status" className="w-44">
          <option value="pending">Needs review</option>
          <option value="approved">Approved (to hand over)</option>
          <option value="fulfilled">Handed over</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
          <option value="">All</option>
        </Select>
      }
    >
      <p className="text-sm text-ink-2 mb-3">Check where each member’s points came from before approving. Rejecting gives their coins back.</p>
      {q.isLoading ? <Spinner /> : !list.length ? (
        <p className="text-sm text-ink-3">{status === 'pending' ? 'No requests waiting. All caught up.' : 'Nothing here.'}</p>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((r) => (
            <li key={r.id} className="py-3">
              <div className="flex flex-wrap items-center gap-3">
                <UserAvatar name={r.member.name} url={r.member.avatar_url} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink truncate">{r.member.name} <span className="font-normal text-ink-3">@{r.member.username}</span></p>
                  <p className="text-xs text-ink-3">{r.reward_title} · {r.cost} coins · {fmtDateTime(r.created_at)}</p>
                </div>
                <Pill tone={STATUS_PILL[r.status].tone}>{STATUS_PILL[r.status].label}</Pill>
                <Btn variant="secondary" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}>
                  {open === r.id ? 'Close' : r.status === 'pending' ? 'Review' : 'Details'}
                </Btn>
              </div>
              {open === r.id && <Review id={r.id} onChanged={() => setOpen(null)} />}
            </li>
          ))}
        </ul>
      )}
      <ErrorText error={q.error} />
    </Card>
  )
}

// ---- Prizes ---------------------------------------------------------------------------------

interface FormState {
  title: string
  slug: string
  description: string
  cost: string
  stock: string
  per_user_limit: string
  icon: RewardIcon
  image_url: string | null
  is_active: boolean
  sort: string
}

const blank: FormState = { title: '', slug: '', description: '', cost: '50', stock: '', per_user_limit: '1', icon: 'gift', image_url: null, is_active: false, sort: '0' }

function toForm(r: RewardAdmin): FormState {
  return {
    title: r.title, slug: r.slug, description: r.description, cost: String(r.cost),
    stock: r.stock === null ? '' : String(r.stock), per_user_limit: r.per_user_limit === null ? '' : String(r.per_user_limit),
    icon: r.icon, image_url: r.image_url, is_active: r.is_active, sort: String(r.sort),
  }
}

function RewardForm({ initial, onDone }: { initial: RewardAdmin | null; onDone: () => void }) {
  const inv = useInvalidate()
  const [f, setF] = useState<FormState>(initial ? toForm(initial) : blank)
  const [slugTouched, setSlugTouched] = useState(!!initial)
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }))
  const body = () => ({
    title: f.title.trim(), slug: f.slug, description: f.description.trim(), cost: Number(f.cost),
    stock: f.stock === '' ? null : Number(f.stock), per_user_limit: f.per_user_limit === '' ? null : Number(f.per_user_limit),
    icon: f.icon, image_url: f.image_url, is_active: f.is_active, sort: Number(f.sort) || 0,
  })
  const save = useMutation({
    mutationFn: () => (initial ? api.put(`/admin/rewards/${initial.id}`, body()) : api.post('/admin/rewards', body())),
    onSuccess: () => {
      inv('admin-rewards', 'rewards')
      onDone()
    },
  })
  return (
    <form
      className="rounded-2xl border border-line bg-surface-2 p-4 space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate()
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Prize name">
          <Input required minLength={2} maxLength={120} value={f.title} onChange={(e) => { set('title', e.target.value); if (!slugTouched) set('slug', slugify(e.target.value)) }} />
        </Field>
        <Field label="Slug" hint="Used in links. Lowercase letters, numbers, hyphens.">
          <Input required value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)) }} />
        </Field>
      </div>
      <Field label="Description">
        <Textarea rows={2} maxLength={500} value={f.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Field label="Cost (points)"><Input required type="number" min={1} value={f.cost} onChange={(e) => set('cost', e.target.value)} /></Field>
        <Field label="Stock" hint="Blank = unlimited"><Input type="number" min={0} value={f.stock} onChange={(e) => set('stock', e.target.value)} /></Field>
        <Field label="Per member" hint="Blank = no limit"><Input type="number" min={1} value={f.per_user_limit} onChange={(e) => set('per_user_limit', e.target.value)} /></Field>
        <Field label="Order"><Input type="number" value={f.sort} onChange={(e) => set('sort', e.target.value)} /></Field>
      </div>
      <div role="group" aria-labelledby="reward-picture-label">
        <span id="reward-picture-label" className="block text-[13px] font-bold text-ink mb-1">Picture</span>
        <div className="flex flex-wrap items-center gap-2">
          {ICONS.map((ic) => (
            <button
              key={ic}
              type="button"
              aria-label={ic}
              aria-pressed={f.icon === ic && !f.image_url}
              onClick={() => { set('icon', ic); set('image_url', null) }}
              className={cn('grid place-items-center w-11 h-11 rounded-xl border bg-[#1a1b3c]', f.icon === ic && !f.image_url ? 'border-[#4285f4] ring-2 ring-[#4285f4]/40' : 'border-line')}
            >
              <PixelSprite name={ic} size={28} />
            </button>
          ))}
          <ImageUpload value={f.image_url} onChange={(url) => set('image_url', url)} label="Upload photo" />
        </div>
        <span className="block mt-1 text-xs text-ink-3">Pick a pixel icon, or upload a photo of the prize.</span>
      </div>
      <Toggle label="Show in the shop" checked={f.is_active} onChange={(e) => set('is_active', e.target.checked)} />
      <div className="flex flex-wrap gap-2">
        <Btn type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : initial ? 'Save changes' : 'Add prize'}</Btn>
        <Btn variant="ghost" onClick={onDone}>Cancel</Btn>
      </div>
      <ErrorText error={save.error} />
    </form>
  )
}

function Prizes() {
  const inv = useInvalidate()
  const [editing, setEditing] = useState<RewardAdmin | 'new' | null>(null)
  const q = useQuery({ queryKey: ['admin-rewards'], queryFn: () => api.get<RewardAdmin[]>('/admin/rewards') })
  const del = useMutation({ mutationFn: (id: number) => api.del(`/admin/rewards/${id}`), onSuccess: () => inv('admin-rewards', 'rewards') })
  const list = q.data ?? []
  return (
    <Card title="Prizes" actions={editing === null && <Btn onClick={() => setEditing('new')}><Plus className="w-4 h-4" /> New prize</Btn>}>
      {editing === 'new' && <div className="mb-4"><RewardForm initial={null} onDone={() => setEditing(null)} /></div>}
      {q.isLoading ? <Spinner /> : !list.length && editing !== 'new' ? (
        <p className="text-sm text-ink-3">No prizes yet. Add one and switch on “Show in the shop” when it’s ready.</p>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((r) => (
            <li key={r.id} className="py-3">
              {editing !== 'new' && editing?.id === r.id ? (
                <RewardForm initial={r} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="grid place-items-center w-12 h-12 rounded-xl bg-[#1a1b3c] shrink-0"><Art r={r} size={32} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink truncate">{r.title}</p>
                    <p className="text-xs text-ink-3">
                      {r.cost} points · {r.stock === null ? 'unlimited stock' : `${r.stock} left`} · {r.per_user_limit === null ? 'no limit' : `max ${r.per_user_limit} each`}
                    </p>
                    <p className="text-xs text-ink-3">{r.pending} waiting · {r.approved} to hand over · {r.fulfilled} handed over</p>
                  </div>
                  {r.is_active ? <Pill tone="green">In shop</Pill> : <Pill>Hidden</Pill>}
                  <Btn variant="secondary" onClick={() => setEditing(r)}><Pencil className="w-4 h-4" /> Edit</Btn>
                  <Btn variant="danger" onClick={() => window.confirm(`Delete “${r.title}”?`) && del.mutate(r.id)} disabled={del.isPending} aria-label={`Delete ${r.title}`}><Trash2 className="w-4 h-4" /></Btn>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <ErrorText error={del.error} />
    </Card>
  )
}

export function AdminRewards() {
  const [tab, setTab] = useState<'requests' | 'prizes'>('requests')
  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-full border border-line p-1" role="tablist" aria-label="Rewards sections">
        {([['requests', 'Requests'], ['prizes', 'Prizes']] as const).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn('inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-bold transition-all', tab === k ? 'bg-accent-soft text-accent' : 'text-ink-2 hover:text-ink')}
          >
            {k === 'prizes' && <Gift className="w-4 h-4" />} {label}
          </button>
        ))}
      </div>
      {tab === 'requests' ? <Requests /> : <Prizes />}
    </div>
  )
}
