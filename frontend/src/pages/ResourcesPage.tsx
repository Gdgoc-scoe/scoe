import { useMemo, useState } from 'react'
import { ArrowRight, Code2, ExternalLink, Globe, Search, Sparkles, X } from 'lucide-react'
import { DoodleRow } from '../components/ui/PageHeaders'
import { SlideArt } from '../components/home/SlideArt'
import { KIND } from '../components/home/ResourcesSection'
import { ErrorState, SkeletonCards } from '../components/ui/States'
import { useResources } from '../lib/queries'
import type { Resource } from '../lib/types'
import { scrollToId } from '../lib/hooks'
import { cn } from '../lib/cn'

const ACCENTS = ['#4285f4', '#ea4335', '#fbbc05', '#34a853']
const FILTERS = [{ key: 'all', label: 'Everything', dot: '#fbbc05' }, ...Object.entries(KIND).map(([key, v]) => ({ key, label: v.label, dot: v.color }))] as const

function ResourceCard({ r, i }: { r: Resource; i: number }) {
  const tags = r.tags.split(',').map((t) => t.trim()).filter(Boolean)
  return (
    <article className="flex flex-col h-full rounded-[22px] border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-4 sm:p-5 border-t-[5px] shadow-[4px_4px_0_#20212410] hover:-translate-y-1 transition-transform duration-300" style={{ borderTopColor: ACCENTS[i % ACCENTS.length] }}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-line text-[10px] font-extrabold uppercase tracking-wider text-ink-2">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: KIND[r.kind].color }} />
          {r.provider || KIND[r.kind].label}
        </span>
        {r.level && <span className="text-[11px] font-semibold text-ink-3">{r.level}</span>}
      </div>
      <h3 className="mt-3 text-lg font-extrabold tracking-tight text-ink leading-snug">{r.title}</h3>
      <p className="mt-2 text-[13px] text-ink-2 leading-relaxed flex-1">{r.description}</p>
      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span key={t} className="px-2 py-0.5 rounded-full border border-line text-[11px] text-ink-3">{t}</span>
          ))}
        </div>
      )}
      <a href={r.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] text-white text-[13px] font-bold transition-colors">
        Open <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </article>
  )
}

export function ResourcesPage() {
  const q = useResources()
  const [kind, setKind] = useState<string>('all')
  const [query, setQuery] = useState('')
  const list = useMemo(() => {
    const s = query.trim().toLowerCase()
    return (q.data ?? []).filter((r) => (kind === 'all' || r.kind === kind) && (!s || `${r.title} ${r.description} ${r.provider} ${r.tags}`.toLowerCase().includes(s)))
  }, [q.data, kind, query])

  return (
    <div className="w-full">
      <section className="max-w-[1280px] mx-auto px-6 pt-12 sm:pt-14 pb-11 grid lg:grid-cols-[1.15fr_0.85fr] gap-10 lg:gap-14 items-center">
        <div>
          <div className="reveal"><DoodleRow word="Evolve" /></div>
          <h1 className="reveal stagger-2 text-[38px] sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.12] text-ink">
            Growing Ideas
            <br />
            Building Solutions<span className="text-[#ea4335]">.</span>
          </h1>
          <p className="reveal stagger-3 mt-4 mb-7 text-[15px] text-ink-2 leading-relaxed max-w-[540px]">
            Curated learning tracks, chapter documentation, member projects and publications — everything you need to keep building between events.
          </p>
          <div className="reveal stagger-4 flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => scrollToId('library')} className="inline-flex items-center gap-2 px-[22px] py-2.5 rounded-full bg-[#38bdf8] border-[1.5px] border-[#0284c7] text-[#0c4a6e] hover:bg-[#0284c7] hover:text-white text-[13px] font-bold transition-all hover:-translate-y-px cursor-pointer">
              Explore the library <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="reveal-right relative flex justify-center" aria-hidden="true">
          <div className="relative w-full max-w-[480px] p-4">
            <div className="absolute -top-2 left-[45%] z-10 w-9 h-9 rounded-full bg-[#fbbc05] border-[1.5px] border-neutral-900 flex items-center justify-center"><Globe className="w-5 h-5 text-neutral-900" /></div>
            <div className="rounded-3xl overflow-hidden border-[1.5px] border-neutral-900 dark:border-neutral-600 bg-surface shadow-[0_10px_25px_-5px_#0000000d]">
              <div className="grid grid-cols-2 gap-3 p-3">
                {(['learn', 'build', 'connect'] as const).map((k, i) => (
                  <div key={k} className={cn('relative rounded-2xl overflow-hidden border border-line', i === 2 ? 'col-span-2 h-[150px]' : 'h-[140px]')}>
                    <SlideArt kind={k} />
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute bottom-3 -right-2 z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border-[1.5px] border-neutral-900 dark:border-neutral-600">
              <span className="w-2 h-2 rounded-full bg-[#34a853]" />
              <Code2 className="w-4 h-4 text-[#ea4335]" />
            </div>
          </div>
        </div>
      </section>

      <section id="library" className="max-w-[1280px] mx-auto px-6 pt-6 pb-16 scroll-mt-4">
        <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.08em] text-accent">
          <Sparkles className="w-4 h-4" /> Learn · Document · Showcase
        </p>
        <h2 className="mt-2.5 text-[32px] md:text-[38px] font-extrabold tracking-tight leading-tight text-ink">Resource library</h2>
        <div className="mt-8 mb-9 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-2.5">
            {FILTERS.map((c) => (
              <button key={c.key} type="button" onClick={() => setKind(c.key)} aria-pressed={kind === c.key} className={cn('inline-flex items-center gap-2 px-4 py-2 rounded-full border-2 text-[13px] font-bold transition-all cursor-pointer', kind === c.key ? 'bg-neutral-900 border-neutral-900 text-white dark:bg-white dark:border-white dark:text-black' : 'bg-surface border-neutral-900 dark:border-neutral-600 text-ink hover:bg-surface-2')}>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.dot }} /> {c.label}
              </button>
            ))}
          </div>
          <label className="relative w-full lg:w-[340px]">
            <span className="sr-only">Search resources</span>
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-3" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search resources…" className="w-full rounded-full border-2 border-neutral-900 dark:border-neutral-600 bg-surface pl-10 pr-9 py-2.5 text-sm text-ink outline-none focus:shadow-[0_0_0_3px_#4285f433] transition" />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink cursor-pointer"><X className="w-4 h-4" /></button>
            )}
          </label>
        </div>
        {q.isLoading ? (
          <SkeletonCards />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : list.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
            {list.map((r, i) => <ResourceCard key={r.id} r={r} i={i} />)}
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-line p-10 text-center">
            <p className="font-bold text-ink">{q.data?.length ? 'Nothing matches that filter.' : 'No resources published yet.'}</p>
            {q.data?.length ? (
              <button type="button" onClick={() => { setQuery(''); setKind('all') }} className="mt-3 px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1a73e8] border border-[#bfdbfe] text-[12.5px] font-bold cursor-pointer">Reset filters</button>
            ) : null}
          </div>
        )}
      </section>
    </div>
  )
}
