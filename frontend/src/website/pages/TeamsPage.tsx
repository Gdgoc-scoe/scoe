import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Sparkles, Users, X } from 'lucide-react'
import { DoodleRow, EmptyState } from '../components/ui/PageHeaders'
import { MemberCard } from '../components/ui/MemberCard'
import { MemberModal } from '../components/ui/MemberModal'
import { domains, members, organizers, type DomainKey, type Member } from '../data/team'
import { chapter, links } from '../data/site'
import { cn } from '../lib/cn'

const STATS = [
  { value: '30', label: 'Members', sub: 'Organisers + core team', color: '#4285f4' },
  { value: '4', label: 'Domains', sub: 'Tech · Events · Community · Creative', color: '#ea4335' },
  { value: '3', label: 'Organisers', sub: 'Final approval of events & posts', color: '#fbbc05' },
  { value: chapter.batch, label: 'Batch', sub: 'Current academic year', color: '#34a853' },
]

type Filter = 'all' | Exclude<DomainKey, 'organizers'>

export function TeamsPage() {
  const [params, setParams] = useSearchParams()
  const initial = (params.get('team') as Filter) ?? 'all'
  const [filter, setFilter] = useState<Filter>(domains.some((d) => d.key === initial) ? initial : 'all')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<Member | null>(null)

  const domainList = domains.filter((d) => d.key !== 'organizers')
  const visibleDomains = filter === 'all' ? domainList : domainList.filter((d) => d.key === filter)
  const q = query.trim().toLowerCase()
  const match = (m: Member) => !q || `${m.name} ${m.role}`.toLowerCase().includes(q)

  const counts = useMemo(() => Object.fromEntries(domainList.map((d) => [d.key, members.filter((m) => m.domain === d.key).length])), [domainList])

  const choose = (f: Filter) => {
    setFilter(f)
    setParams(f === 'all' ? {} : { team: f }, { replace: true })
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-12">
      <section className="pt-10 sm:pt-16 pb-10">
        <div className="reveal">
          <DoodleRow word="Meet" />
        </div>
        <h1 className="reveal stagger-2 text-[40px] sm:text-6xl font-bold tracking-tight leading-[1.05] text-neutral-950 dark:text-white max-w-2xl">
          The people behind
          <br />
          GDGoC SCOE
        </h1>
        <p className="reveal stagger-3 mt-5 text-sm sm:text-[15px] text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-lg">
          Meet the organisers and the four domain teams of Google Developer Groups on Campus — SCOE. Students from every branch who design, build, write and organise everything the chapter does.
        </p>
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {STATS.map((s, i) => (
          <div key={s.label} className={`reveal stagger-${i + 1} rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 p-4 sm:p-5 border-t-[3px]`} style={{ borderTopColor: s.color }}>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-white">{s.value}</div>
            <div className="mt-2 text-xs sm:text-sm font-bold text-neutral-800 dark:text-neutral-200">{s.label}</div>
            <div className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Organisers panel */}
      <section className="reveal mt-10 sm:mt-14 rounded-[28px] border-2 border-neutral-900 dark:border-neutral-600 bg-white dark:bg-neutral-900/40 p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e8f0fe] dark:bg-[#1f3354] text-[#1a73e8] dark:text-[#8ab4f8] text-[11px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Organisers
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e6f4ea] dark:bg-[#173d24] text-[#188038] dark:text-[#81c995] text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34a853]" /> {chapter.batch} batch
          </span>
        </div>
        <h2 className="mt-4 text-2xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white">The people who steer GDGoC SCOE</h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">Three organisers set the direction for the chapter and give final approval to events and public posts.</p>
        <div className="mt-6 grid sm:grid-cols-3 gap-3 sm:gap-4">
          {organizers.map((m) => (
            <MemberCard key={m.name} member={m} onOpen={setOpen} />
          ))}
        </div>
      </section>

      {/* Explorer */}
      <section className="mt-12 sm:mt-16">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
            <span className="w-2 h-2 rounded-full bg-[#4285f4]" /> Explore Teams &amp; Members
          </h2>
          <label className="relative w-full md:w-72">
            <span className="sr-only">Search members</span>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or role…"
              className="w-full rounded-full border-[1.5px] border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 pl-9 pr-9 py-2 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#4285f4] focus:shadow-[0_0_0_3px_#4285f426] transition"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            )}
          </label>
        </div>

        <div className="mt-4 flex items-center gap-2 overflow-x-auto scrollbar-none pb-1" role="tablist" aria-label="Filter by team">
          {[{ key: 'all' as Filter, short: 'All Teams', color: '' }, ...domainList.map((d) => ({ key: d.key as Filter, short: d.short, color: d.color }))].map((p) => {
            const active = filter === p.key
            const count = p.key === 'all' ? members.filter((m) => m.domain !== 'organizers').length : counts[p.key]
            return (
              <button
                key={p.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => choose(p.key)}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border-[1.5px] text-[12.5px] font-semibold transition-all cursor-pointer',
                  active
                    ? 'bg-neutral-900 border-neutral-900 text-white dark:bg-white dark:border-white dark:text-black shadow-[0_2px_8px_#1118271f]'
                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300 dark:hover:border-neutral-500',
                )}
              >
                {p.key === 'all' ? <Users className="w-3.5 h-3.5" /> : <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />}
                {p.short}
                <span className={cn('rounded-full px-1.5 text-[11px]', active ? 'bg-white/25 dark:bg-black/15' : 'bg-neutral-100 dark:bg-neutral-800')}>{count}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-8 flex flex-col gap-12">
          {visibleDomains.map((d) => {
            const list = members.filter((m) => m.domain === d.key && match(m))
            const all = members.filter((m) => m.domain === d.key)
            return (
              <div key={d.key}>
                <div className="flex items-baseline gap-2 pb-3 border-b-2 border-neutral-900 dark:border-neutral-600">
                  <span className="w-2.5 h-2.5 rounded-full self-center" style={{ backgroundColor: d.color }} />
                  <h3 className="text-lg sm:text-xl font-bold text-neutral-950 dark:text-white">{d.name}</h3>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400 hidden sm:inline">{d.tagline}</span>
                  <span className="ml-auto text-xs font-semibold text-neutral-500 dark:text-neutral-400">{d.size} members</span>
                </div>
                {list.length > 0 ? (
                  <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                    {list.map((m) => (
                      <MemberCard key={m.name} member={m} onOpen={setOpen} size="md" />
                    ))}
                  </div>
                ) : (
                  <div className="mt-5">
                    <EmptyState
                      title={all.length ? 'No members match your search' : 'Member profiles coming soon'}
                      action={
                        all.length ? (
                          <button type="button" onClick={() => setQuery('')} className="px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1a73e8] border border-[#bfdbfe] text-[12.5px] font-bold hover:bg-[#4285f4] hover:text-white transition-colors cursor-pointer">
                            Reset search
                          </button>
                        ) : (
                          <a href={links.instagram} target="_blank" rel="noopener noreferrer" className="px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1a73e8] border border-[#bfdbfe] text-[12.5px] font-bold hover:bg-[#4285f4] hover:text-white transition-colors">
                            Follow @gdgoc.scoe
                          </a>
                        )
                      }
                    >
                      {all.length ? 'Try another name or role.' : `The ${d.name} team (${d.size} members) will be introduced here soon.`}
                    </EmptyState>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>
      <MemberModal member={open} onClose={() => setOpen(null)} />
    </div>
  )
}
