import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Gamepad2, Trophy } from 'lucide-react'
import { DoodleRow, EmptyState } from '../../components/ui/PageHeaders'
import { ErrorState, SkeletonCards } from '../../components/ui/States'
import { ActivityCardView, KIND_META } from '../../components/arena/ActivityCardView'
import { useActivities } from '../../lib/queries'
import type { ActivityCard, ActivityKind } from '../../lib/types'
import { cn } from '../../lib/cn'

function Group({ title, dot, items, empty }: { title: string; dot: string; items: ActivityCard[]; empty: string }) {
  return (
    <section className="mt-10">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-ink">
          <span className={cn('w-2 h-2 rounded-full', dot)} /> {title}
        </h2>
        <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11.5px] font-bold text-ink-3">{items.length}</span>
      </div>
      {items.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <ActivityCardView key={a.id} a={a} />
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-ink-3">{empty}</p>
      )}
    </section>
  )
}

export function ArenaPage() {
  const q = useActivities()
  const [kind, setKind] = useState<ActivityKind | 'all'>('all')
  const list = useMemo(() => (q.data ?? []).filter((a) => kind === 'all' || a.kind === kind), [q.data, kind])
  const events = useMemo(() => {
    const m = new Map<string, { slug: string; title: string; live: number; total: number }>()
    for (const a of q.data ?? []) {
      if (!a.event_slug) continue
      const cur = m.get(a.event_slug) ?? { slug: a.event_slug, title: a.event_title ?? a.event_slug, live: 0, total: 0 }
      cur.total++
      if (a.state === 'live') cur.live++
      m.set(a.event_slug, cur)
    }
    return [...m.values()].sort((x, y) => y.live - x.live)
  }, [q.data])

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-12">
      <section className="pt-10 sm:pt-14 pb-6 grid lg:grid-cols-[1fr_auto] gap-6 items-end">
        <div>
          <div className="reveal">
            <DoodleRow word="Arena" />
          </div>
          <h1 className="reveal stagger-2 text-[40px] sm:text-6xl font-bold tracking-tight leading-[1.05] text-ink">
            Play, build &amp;
            <br />
            climb the board.
          </h1>
          <p className="reveal stagger-3 mt-4 text-sm sm:text-[15px] text-ink-2 leading-relaxed max-w-lg">
            Quizzes, prompt challenges and AI playgrounds that run alongside our events. Every score is checked on the server and counts towards the leaderboard.
          </p>
        </div>
        <Link to="/leaderboard" className="reveal stagger-4 inline-flex items-center gap-2 self-start lg:self-end px-5 py-2.5 rounded-full bg-[#f6bd38] border-2 border-neutral-950 text-neutral-950 text-sm font-bold btn-primary">
          <Trophy className="w-4 h-4" /> Leaderboard
        </Link>
      </section>

      {events.length > 0 && (
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1 -mx-1 px-1">
          {events.map((e) => (
            <Link key={e.slug} to={`/arena/events/${e.slug}`} className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full border-2 border-neutral-900 dark:border-neutral-600 bg-surface text-[13px] font-bold text-ink hover:bg-surface-2">
              <Gamepad2 className="w-4 h-4 text-accent" /> {e.title}
              {e.live > 0 && <span className="px-1.5 rounded-full bg-[#ea4335] text-white text-[10px]">{e.live} live</span>}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ))}
        </div>
      )}

      <div role="tablist" aria-label="Activity type" className="mt-6 flex flex-wrap gap-2">
        {(['all', 'quiz', 'submission', 'external'] as const).map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={kind === k}
            onClick={() => setKind(k)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border-[1.5px] text-[12.5px] font-semibold transition-all cursor-pointer',
              kind === k ? 'bg-[#111827] border-[#111827] text-white dark:bg-white dark:border-white dark:text-black' : 'bg-surface border-line text-ink-2 hover:bg-surface-2',
            )}
          >
            {k === 'all' ? 'All activities' : KIND_META[k].label + (k === 'quiz' ? 'zes' : k === 'submission' ? 's' : '')}
          </button>
        ))}
      </div>

      {q.isLoading ? (
        <div className="mt-10"><SkeletonCards /></div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.length ? (
        <div className="mt-12">
          <EmptyState title="The Arena is quiet right now">Activities open during events — quizzes, prompt challenges and more. Check the events page for what’s coming up.</EmptyState>
        </div>
      ) : (
        <>
          <Group title="Live now" dot="bg-[#ea4335] animate-pulse" items={list.filter((a) => a.state === 'live')} empty="Nothing is live right now." />
          <Group title="Upcoming challenges" dot="bg-[#4285f4]" items={list.filter((a) => a.state === 'scheduled')} empty="No upcoming activities scheduled." />
          <Group title="Recently completed" dot="bg-[#34a853]" items={list.filter((a) => a.state === 'ended').slice(0, 9)} empty="Completed activities will show here." />
        </>
      )}
    </div>
  )
}
