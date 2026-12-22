import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Crown } from 'lucide-react'
import { LEADERBOARD_MS, useEvents, useLeaderboard } from '../lib/queries'
import { useAuth } from '../lib/auth'
import type { Board, LeaderboardRow } from '../lib/types'
import { EmptyState } from '../components/ui/PageHeaders'
import { StageHero } from '../components/leaderboard/StageHero'
import { ErrorState, Spinner } from '../components/ui/States'
import { UserAvatar } from '../components/ui/UserAvatar'
import { BadgeIcon } from '../components/ui/Badge'
import { cn } from '../lib/cn'

const BOARDS: Array<{ key: Board; label: string }> = [
  { key: 'overall', label: 'Overall' },
  { key: 'event', label: 'By event' },
  { key: 'quiz', label: 'Quizzes' },
  { key: 'competition', label: 'Competitions' },
]
const PODIUM = ['#fbbc05', '#9aa0a6', '#e37400']

function Row({ r, me }: { r: LeaderboardRow; me?: boolean }) {
  return (
    <li className={cn('flex items-center gap-3 px-3 sm:px-4 py-3 rounded-2xl', me ? 'bg-accent-soft border border-[#4285f4]/40' : 'hover:bg-surface-2')}>
      <span className="w-8 text-center font-black text-lg tabular-nums" style={{ color: PODIUM[r.rank - 1] ?? undefined }}>
        {r.rank <= 3 ? <Crown className="w-5 h-5 mx-auto" aria-label={`Rank ${r.rank}`} /> : r.rank}
      </span>
      <UserAvatar name={r.name} url={r.avatar_url} size={38} />
      <div className="min-w-0 flex-1">
        <Link to={`/u/${r.username}`} className="block truncate font-bold text-ink hover:underline">{r.name}{me ? ' (you)' : ''}</Link>
        <span className="block text-xs text-ink-3 truncate">@{r.username}</span>
      </div>
      <div className="hidden sm:flex -space-x-1">
        {r.achievements.slice(0, 4).map((b) => (
          <BadgeIcon key={b.code} b={b} />
        ))}
      </div>
      <span className="text-right">
        <span className="block font-black text-lg tabular-nums text-ink">{r.points}</span>
        <span className="block text-[10px] uppercase tracking-wider text-ink-3">pts</span>
      </span>
    </li>
  )
}

function NextUpdate({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = Math.min(LEADERBOARD_MS / 1000, Math.ceil((since + LEADERBOARD_MS - now) / 1000))
  return (
    <p className="mt-4 px-1 text-xs text-ink-3 tabular-nums">
      {left > 0 ? `Next update in ${left}s` : 'Updating…'}
    </p>
  )
}

export function LeaderboardPage() {
  const [params, setParams] = useSearchParams()
  const board = (BOARDS.some((b) => b.key === params.get('board')) ? params.get('board') : 'overall') as Board
  const event = params.get('event') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { user } = useAuth()
  const events = useEvents({})
  const q = useLeaderboard({ board, event: event || undefined, page })

  const set = (next: Record<string, string>) => setParams({ board, ...(event ? { event } : {}), ...next }, { replace: true })
  const pages = q.data ? Math.max(1, Math.ceil(q.data.total / q.data.page_size)) : 1
  const meOnPage = q.data?.items.some((r) => r.user_id === user?.id)

  return (
    <>
    <StageHero />
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-12">

      <div role="tablist" aria-label="Leaderboard" className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-3xl sm:rounded-full border border-line bg-surface-2">
        {BOARDS.map((b) => (
          <button
            key={b.key}
            role="tab"
            type="button"
            aria-selected={board === b.key}
            onClick={() => setParams({ board: b.key, ...(b.key === 'event' && event ? { event } : {}) }, { replace: true })}
            className={cn('px-3 py-2 rounded-full text-[13px] font-bold transition-all cursor-pointer', board === b.key ? 'bg-surface text-ink shadow-[0_1px_4px_rgba(0,0,0,0.08)]' : 'text-ink-2 hover:text-ink')}
          >
            {b.label}
          </button>
        ))}
      </div>

      {board === 'event' && (
        <label className="mt-4 block">
          <span className="sr-only">Event</span>
          <select
            value={event}
            onChange={(e) => setParams({ board: 'event', event: e.target.value }, { replace: true })}
            className="w-full sm:w-80 rounded-full border-[1.5px] border-line bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-[#4285f4]"
          >
            <option value="">Choose an event…</option>
            {(events.data ?? []).map((e) => (
              <option key={e.slug} value={e.slug}>{e.title}</option>
            ))}
          </select>
        </label>
      )}

      {q.data && <NextUpdate since={q.dataUpdatedAt} />}
      <div className="mt-2 rounded-3xl border border-line bg-surface p-2 sm:p-3">
        {board === 'event' && !event ? (
          <p className="py-10 text-center text-sm text-ink-3">Pick an event to see its rankings.</p>
        ) : q.isLoading ? (
          <Spinner />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : !q.data?.items.length ? (
          <div className="py-6">
            <EmptyState title="No points yet">Rankings fill up as people complete Arena activities.</EmptyState>
          </div>
        ) : (
          <ol aria-label="Rankings" className="space-y-1">
            {q.data.items.map((r) => (
              <Row key={r.user_id} r={r} me={r.user_id === user?.id} />
            ))}
          </ol>
        )}
      </div>

      {q.data?.me && !meOnPage && (
        <div className="mt-3">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-3 mb-1 px-1">Your position</p>
          <ol><Row r={q.data.me} me /></ol>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-5 flex items-center justify-center gap-3">
          <button type="button" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })} className="w-10 h-10 rounded-full border border-line flex items-center justify-center disabled:opacity-40 cursor-pointer" aria-label="Previous page"><ChevronLeft className="w-4 h-4" /></button>
          <span className="text-sm text-ink-2">Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => set({ page: String(page + 1) })} className="w-10 h-10 rounded-full border border-line flex items-center justify-center disabled:opacity-40 cursor-pointer" aria-label="Next page"><ChevronRight className="w-4 h-4" /></button>
        </nav>
      )}
    </div>
    </>
  )
}
