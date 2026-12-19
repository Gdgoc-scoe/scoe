import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays } from 'lucide-react'
import { useActivities, useEvent, useLeaderboard } from '../../lib/queries'
import { fmtDate } from '../../lib/format'
import { ErrorState, SkeletonCards, Spinner } from '../../components/ui/States'
import { EmptyState } from '../../components/ui/PageHeaders'
import { ActivityCardView } from '../../components/arena/ActivityCardView'
import { UserAvatar } from '../../components/ui/UserAvatar'

/** One event's Arena: its activities plus the event leaderboard. */
export function ArenaEventPage() {
  const { slug = '' } = useParams()
  const ev = useEvent(slug)
  const acts = useActivities(slug)
  const board = useLeaderboard({ board: 'event', event: slug, page: 1, page_size: 10 })

  if (ev.isLoading) return <Spinner />
  if (ev.isError || !ev.data) return <div className="w-full px-4 py-16"><ErrorState error={ev.error} onRetry={() => ev.refetch()} /></div>
  const e = ev.data
  const live = (acts.data ?? []).filter((a) => a.state === 'live')
  const rest = (acts.data ?? []).filter((a) => a.state !== 'live')

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-12 pt-6">
      <Link to="/arena" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-ink mb-5">
        <ArrowLeft className="w-4 h-4" /> Arena
      </Link>
      <header className="rounded-[28px] border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-5 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-accent">Event Arena</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-bold tracking-tight text-ink">{e.title}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-2"><CalendarDays className="w-4 h-4" /> {fmtDate(e.starts_at)}</p>
        </div>
        <Link to={`/events/${e.slug}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-line text-sm font-semibold text-ink hover:border-line-strong self-start md:self-auto">
          Event details <ArrowRight className="w-4 h-4" />
        </Link>
      </header>

      <div className="mt-10 grid lg:grid-cols-[1fr_320px] gap-8 items-start">
        <div className="min-w-0">
          {acts.isLoading ? (
            <SkeletonCards count={2} />
          ) : !acts.data?.length ? (
            <EmptyState title="No activities yet">Activities for this event will appear here when organisers open them.</EmptyState>
          ) : (
            <>
              {live.length > 0 && (
                <>
                  <h2 className="flex items-center gap-2.5 text-xl font-extrabold text-ink mb-4"><span className="w-2 h-2 rounded-full bg-[#ea4335] animate-pulse" /> Live now</h2>
                  <div className="grid gap-4 sm:grid-cols-2 mb-10">{live.map((a) => <ActivityCardView key={a.id} a={a} showEvent={false} />)}</div>
                </>
              )}
              {rest.length > 0 && (
                <>
                  <h2 className="text-xl font-extrabold text-ink mb-4">All activities</h2>
                  <div className="grid gap-4 sm:grid-cols-2">{rest.map((a) => <ActivityCardView key={a.id} a={a} showEvent={false} />)}</div>
                </>
              )}
            </>
          )}
        </div>
        <aside className="rounded-3xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-ink">Event leaderboard</h2>
            <Link to={`/leaderboard?board=event&event=${e.slug}`} className="text-xs font-bold text-accent">Full board</Link>
          </div>
          {!board.data?.items.length ? (
            <p className="text-sm text-ink-3">Points appear once results are in.</p>
          ) : (
            <ol className="space-y-2">
              {board.data.items.map((r) => (
                <li key={r.user_id} className="flex items-center gap-2.5 text-sm">
                  <span className="w-6 text-center font-black text-ink-3">{r.rank}</span>
                  <UserAvatar name={r.name} url={r.avatar_url} size={26} />
                  <Link to={`/u/${r.username}`} className="flex-1 truncate font-semibold text-ink hover:underline">{r.name}</Link>
                  <span className="font-bold tabular-nums text-ink">{r.points}</span>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  )
}
