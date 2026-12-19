import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Archive, CalendarClock, Radio, Search, X } from 'lucide-react'
import { EmptyState } from '../components/ui/PageHeaders'
import { ErrorState, SkeletonCards } from '../components/ui/States'
import { EventCardView } from '../components/events/EventCardView'
import { useEvents, useSite } from '../lib/queries'
import { chapter } from '../data/site'
import { titleCase } from '../lib/format'
import { cn } from '../lib/cn'

const TABS = [
  { key: 'upcoming', label: 'Upcoming', Icon: CalendarClock, dot: 'bg-[#4285f4]' },
  { key: 'ongoing', label: 'Ongoing', Icon: Radio, dot: 'bg-[#ea4335]' },
  { key: 'past', label: 'Past', Icon: Archive, dot: 'bg-[#34a853]' },
] as const
type Tab = (typeof TABS)[number]['key']

const EMPTY: Record<Tab, { title: string; body: string }> = {
  upcoming: { title: 'No upcoming events announced', body: 'New events are announced in the community first.' },
  ongoing: { title: 'Nothing is live right now', body: 'When an event is running, it shows up here with a direct link to its Arena.' },
  past: { title: 'No past events yet', body: 'Recaps, photos, slides and recordings appear here after each event.' },
}

export function EventsPage() {
  const [params, setParams] = useSearchParams()
  const tab = (TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'upcoming') as Tab
  const [category, setCategory] = useState<string>('')
  const [query, setQuery] = useState('')
  const events = useEvents({ status: tab })
  const site = useSite()
  const whatsapp = site.data?.social.find((s) => s.platform === 'whatsapp')?.url

  const categories = useMemo(() => [...new Set((events.data ?? []).map((e) => e.category))].sort(), [events.data])
  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (events.data ?? []).filter(
      (e) => (!category || e.category === category) && (!q || `${e.title} ${e.summary} ${e.category}`.toLowerCase().includes(q)),
    )
  }, [events.data, category, query])

  const choose = (t: Tab) => {
    setCategory('')
    setParams({ tab: t }, { replace: true })
  }

  return (
    <div className="w-full max-w-[1280px] mx-auto px-5 sm:px-7 pb-16">
      <header className="pt-8 pb-5 mb-6 border-b border-line">
        <div className="flex items-center gap-2.5 mb-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-[11.5px] font-bold tracking-wide">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4285f4]" /> {chapter.short}
          </span>
          <span className="text-[11.5px] font-semibold text-ink-3">Campus Chapter</span>
        </div>
        <h1 className="text-[32px] sm:text-4xl font-black tracking-tight text-ink leading-tight">Events &amp; Programs</h1>
        <p className="mt-1.5 text-[14.5px] text-ink-2 max-w-2xl">
          Workshops, buildathons, expert sessions and community meets at {chapter.college}. Every GDG On Campus event is free for every attendee.
        </p>
      </header>

      <div role="tablist" aria-label="Event timeline" className="grid grid-cols-3 gap-1 p-1 rounded-full border border-line bg-surface-2 max-w-md mb-6">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => choose(key)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-bold transition-all cursor-pointer',
              tab === key ? 'bg-surface text-ink shadow-[0_1px_4px_rgba(0,0,0,0.08)]' : 'text-ink-2 hover:text-ink',
            )}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      <div className="mb-7 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 -mx-1 px-1">
          {['', ...categories].map((c) => {
            const active = category === c
            const count = c ? (events.data ?? []).filter((e) => e.category === c).length : (events.data ?? []).length
            return (
              <button
                key={c || 'all'}
                type="button"
                onClick={() => setCategory(c)}
                aria-pressed={active}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 px-3.5 py-[7px] rounded-full border-[1.5px] text-[12.5px] font-semibold transition-all cursor-pointer whitespace-nowrap',
                  active ? 'bg-[#111827] border-[#111827] text-white dark:bg-white dark:border-white dark:text-black shadow-[0_2px_8px_#1118271f]' : 'bg-surface border-line text-ink-2 hover:bg-surface-2',
                )}
              >
                {c ? titleCase(c) : 'All categories'}
                <span className={cn('rounded-full px-1.5 text-[11px]', active ? 'bg-white/25 dark:bg-black/15' : 'bg-surface-2')}>{count}</span>
              </button>
            )
          })}
        </div>
        <label className="relative w-full md:max-w-[260px]">
          <span className="sr-only">Search events</span>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by topic or type…"
            className="w-full rounded-full border-[1.5px] border-line bg-surface pl-9 pr-8 py-2 text-[13px] text-ink outline-none focus:border-[#4285f4] focus:shadow-[0_0_0_3px_#4285f426] transition"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </label>
      </div>

      <section aria-live="polite">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-ink">
            <span className={cn('w-2 h-2 rounded-full', TABS.find((t) => t.key === tab)!.dot)} />
            {TABS.find((t) => t.key === tab)!.label} Events
          </h2>
          <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11.5px] font-bold text-ink-3">{list.length} Events</span>
        </div>
        {events.isLoading ? (
          <SkeletonCards />
        ) : events.isError ? (
          <ErrorState error={events.error} onRetry={() => events.refetch()} />
        ) : list.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
            {list.map((e, i) => (
              <EventCardView key={e.id} e={e} index={i} />
            ))}
          </div>
        ) : query || category ? (
          <EmptyState
            title="No events match"
            action={
              <button type="button" onClick={() => { setQuery(''); setCategory('') }} className="px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1a73e8] border border-[#bfdbfe] text-[12.5px] font-bold hover:bg-[#4285f4] hover:text-white transition-colors cursor-pointer">
                Reset filters
              </button>
            }
          >
            Try a different category or search term.
          </EmptyState>
        ) : (
          <EmptyState
            title={EMPTY[tab].title}
            action={
              whatsapp ? (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1a73e8] border border-[#bfdbfe] text-[12.5px] font-bold hover:bg-[#4285f4] hover:text-white transition-colors">
                  Join the community
                </a>
              ) : undefined
            }
          >
            {EMPTY[tab].body}
          </EmptyState>
        )}
      </section>
    </div>
  )
}
