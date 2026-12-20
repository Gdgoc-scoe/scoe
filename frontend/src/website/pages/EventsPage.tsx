import { useMemo, useState } from 'react'
import { ArrowRight, CalendarDays, Clock, MapPin, Search, Sparkles, X } from 'lucide-react'
import { EmptyState } from '../components/ui/PageHeaders'
import { events, type ChapterEvent } from '../data/events'
import { chapter, links } from '../data/site'
import { cn } from '../lib/cn'

const FILTERS: Array<{ key: 'all' | ChapterEvent['category']; label: string }> = [
  { key: 'all', label: 'All Events' },
  { key: 'Kickoff', label: 'Kickoff' },
  { key: 'Workshop', label: 'Workshops' },
  { key: 'Buildathon', label: 'Buildathons' },
  { key: 'Dev Conference', label: 'Conferences' },
  { key: 'Showcase', label: 'Showcases' },
]

const ACCENT = { blue: '#4285f4', green: '#34a853', yellow: '#fbbc05', red: '#ea4335' }

function Pinwheel() {
  return (
    <div className="grid grid-cols-2 gap-[3px] w-11 h-11 rotate-[-10deg] drop-shadow-sm" aria-hidden="true">
      <span className="rounded-tl-xl rounded-br-[4px] bg-[#ea4335]" />
      <span className="rounded-tr-xl rounded-bl-[4px] bg-[#34a853]" />
      <span className="rounded-bl-xl rounded-tr-[4px] bg-[#4285f4]" />
      <span className="rounded-br-xl rounded-tl-[4px] bg-[#fbbc05]" />
    </div>
  )
}

function EventCard({ e }: { e: ChapterEvent }) {
  const passed = e.status === 'proposed' && new Date(`${e.dateIso}T23:59:59+05:30`).getTime() < Date.now()
  return (
    <article className="group flex flex-col h-full rounded-[18px] border-[1.5px] border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 overflow-hidden shadow-[0_1px_3px_#0000000a] hover:-translate-y-1 hover:border-[#cbd5e1] dark:hover:border-neutral-600 hover:shadow-[0_12px_28px_-4px_#00000014] transition-all duration-300">
      <div className="relative h-[200px] flex flex-col items-center justify-center bg-white dark:bg-neutral-900 overflow-hidden">
        <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-neutral-800 text-[11px] font-bold text-[#1a73e8] dark:text-[#8ab4f8] shadow-[0_2px_6px_#0000001f]">Proposed</span>
        <div className="transition-transform duration-300 group-hover:scale-105 flex flex-col items-center">
          <Pinwheel />
          <p className="mt-4 text-[17px] font-bold text-neutral-900 dark:text-white">Something new is cooking…</p>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Details will be announced soon</p>
        </div>
        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-neutral-900/75 text-[9.5px] font-medium text-white">Representative event visual</span>
      </div>
      <div className="h-1 w-full" style={{ backgroundColor: ACCENT[e.accent] }} />
      <div className="flex flex-col flex-1 p-4 sm:px-[18px] sm:pb-[18px]">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="uppercase tracking-[0.03em] bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 rounded-md px-2 py-0.5 text-[11px] font-bold">{e.category}</span>
          <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 truncate">{e.dateLabel} · Proposed</span>
        </div>
        <h3 className="text-[16.5px] font-extrabold tracking-tight text-neutral-950 dark:text-white leading-snug">{e.title}</h3>
        <p className="mt-2 text-[12.5px] text-neutral-600 dark:text-neutral-400 leading-relaxed line-clamp-3 min-h-[4.5em]">{e.description}</p>
        <div className="mt-3 rounded-[10px] bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-800 px-2.5 py-2 flex flex-col gap-1.5">
          <span className="flex items-center gap-2 text-[11.5px] font-medium text-neutral-700 dark:text-neutral-300">
            <CalendarDays className="w-3.5 h-3.5 text-[#4285f4]" /> {e.dateLabel} · {passed ? 'proposed date passed — awaiting update' : 'not yet confirmed'}
          </span>
          <span className="flex items-center gap-2 text-[11.5px] font-medium text-neutral-700 dark:text-neutral-300">
            <Clock className="w-3.5 h-3.5 text-[#fbbc05]" /> {e.format}
          </span>
          <span className="flex items-center gap-2 text-[11.5px] font-medium text-neutral-700 dark:text-neutral-300">
            <MapPin className="w-3.5 h-3.5 text-[#34a853]" /> {chapter.college} · venue TBA
          </span>
        </div>
        <div className="mt-auto pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 mt-4">
          <a
            href={links.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] bg-[#f1f5fe] dark:bg-[#1f3354] border border-[#4285f440] text-[#1a73e8] dark:text-[#8ab4f8] text-[11.5px] font-bold hover:gap-2 hover:-translate-y-px transition-all"
          >
            Get updates <ArrowRight className="w-3.5 h-3.5" />
          </a>
          <span className="text-[10px] italic text-neutral-500 dark:text-neutral-400 text-right max-w-[150px] leading-tight">Registration opens on the GDG Event Platform.</span>
        </div>
      </div>
    </article>
  )
}

export function EventsPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('all')
  const [query, setQuery] = useState('')

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return events.filter((e) => (filter === 'all' || e.category === filter) && (!q || `${e.title} ${e.category} ${e.description}`.toLowerCase().includes(q)))
  }, [filter, query])

  return (
    <div className="w-full max-w-[1280px] mx-auto px-5 sm:px-7 pb-16">
      <header className="pt-8 pb-5 mb-6 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-2.5 mb-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#e8f0fe] dark:bg-[#1f3354] text-[#1a73e8] dark:text-[#8ab4f8] text-[11.5px] font-bold tracking-wide">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4285f4]" /> {chapter.short}
          </span>
          <span className="text-[11.5px] font-semibold text-neutral-500 dark:text-neutral-400">Campus Chapter</span>
        </div>
        <h1 className="text-[32px] sm:text-4xl font-black tracking-tight text-neutral-950 dark:text-white leading-tight">Events &amp; Programs</h1>
        <p className="mt-1.5 text-[14.5px] text-neutral-600 dark:text-neutral-400 max-w-2xl">
          Hands-on workshops, buildathons, expert sessions and community meets at {chapter.college}. Every GDG On Campus event is free for every attendee.
        </p>
      </header>

      <div className="mb-7 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
          {FILTERS.map((f) => {
            const count = f.key === 'all' ? events.length : events.filter((e) => e.category === f.key).length
            const active = filter === f.key
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 px-3.5 py-[7px] rounded-full border-[1.5px] text-[12.5px] font-semibold transition-all cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-[#111827] border-[#111827] text-white dark:bg-white dark:border-white dark:text-black shadow-[0_2px_8px_#1118271f]'
                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800',
                )}
              >
                {f.key === 'all' && <Sparkles className="w-3.5 h-3.5" />}
                {f.label}
                <span className={cn('rounded-full px-1.5 text-[11px]', active ? 'bg-white/25 dark:bg-black/15' : 'bg-neutral-100 dark:bg-neutral-800')}>{count}</span>
              </button>
            )
          })}
        </div>
        <label className="relative w-full md:max-w-[240px]">
          <span className="sr-only">Search events</span>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by topic or type…"
            className="w-full rounded-full border-[1.5px] border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 pl-9 pr-8 py-[7px] text-xs text-neutral-900 dark:text-white outline-none focus:border-[#4285f4] focus:shadow-[0_0_0_3px_#4285f426] transition"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </label>
      </div>

      <section className="mb-12">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#4285f4]" />
            <h2 className="text-xl font-extrabold tracking-tight text-neutral-950 dark:text-white">Proposed Calendar {chapter.batch}</h2>
            <span className="text-[11.5px] text-neutral-500 dark:text-neutral-400">Dates are proposed and not yet confirmed</span>
          </div>
          <span className="rounded-full bg-neutral-100 dark:bg-neutral-800 px-2.5 py-0.5 text-[11.5px] font-bold text-neutral-500 dark:text-neutral-400">{list.length} Events</span>
        </div>
        {list.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
            {list.map((e) => (
              <EventCard key={e.id} e={e} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No events match"
            action={
              <button
                type="button"
                onClick={() => {
                  setFilter('all')
                  setQuery('')
                }}
                className="px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1a73e8] border border-[#bfdbfe] text-[12.5px] font-bold hover:bg-[#4285f4] hover:text-white transition-colors cursor-pointer"
              >
                Reset filters
              </button>
            }
          >
            Try a different filter or search term.
          </EmptyState>
        )}
      </section>

      <section className="border-t border-dashed border-neutral-200 dark:border-neutral-800 pt-7">
        <div className="flex items-center gap-2.5 mb-5">
          <span className="w-2 h-2 rounded-full bg-[#ea4335]" />
          <h2 className="text-xl font-extrabold tracking-tight text-neutral-950 dark:text-white">Past Archive</h2>
        </div>
        <EmptyState
          title="No past events yet"
          action={
            <a href={links.instagram} target="_blank" rel="noopener noreferrer" className="px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1a73e8] border border-[#bfdbfe] text-[12.5px] font-bold hover:bg-[#4285f4] hover:text-white transition-colors">
              Follow @gdgoc.scoe
            </a>
          }
        >
          Recaps, photos and slides will appear here after each event.
        </EmptyState>
      </section>
    </div>
  )
}
