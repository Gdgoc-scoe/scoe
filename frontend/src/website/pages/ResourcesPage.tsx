import { useMemo, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Check, Code2, ExternalLink, Globe, Lightbulb, Search, Sparkles, X } from 'lucide-react'
import { DoodleRow } from '../components/ui/PageHeaders'
import { SlideArt } from '../components/home/SlideArt'
import { resourceCategories, resources, type Resource, type ResourceCategory } from '../data/resources'
import { scrollToId } from '../lib/hooks'
import { cn } from '../lib/cn'

const ACCENT = { blue: '#4285f4', red: '#ea4335', yellow: '#fbbc05', green: '#34a853' }

function ResourceCard({ r }: { r: Resource }) {
  return (
    <article className="flex flex-col h-full rounded-[22px] border-2 border-neutral-900 dark:border-neutral-600 bg-white dark:bg-neutral-900/60 p-4 sm:p-5 border-t-[5px] shadow-[4px_4px_0_#20212410] hover:-translate-y-1 transition-transform duration-300" style={{ borderTopColor: ACCENT[r.accent] }}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-neutral-300 dark:border-neutral-600 text-[10px] font-extrabold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: ACCENT[r.accent] }} />
          {r.provider}
        </span>
        <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">{r.level}</span>
      </div>
      <h3 className="mt-3 text-lg font-extrabold tracking-tight text-neutral-950 dark:text-white leading-snug">{r.title}</h3>
      <p className="mt-2 text-[13px] text-neutral-600 dark:text-neutral-400 leading-relaxed">{r.description}</p>
      <a
        href={r.href}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] text-white text-[13px] font-bold transition-colors"
      >
        {r.cta} <ExternalLink className="w-3.5 h-3.5" />
      </a>
      <div className="mt-5 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex-1">
        <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
          <Lightbulb className="w-3.5 h-3.5 text-[#fbbc05]" /> What you’ll learn
        </p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {r.skills.map((s) => (
            <li key={s} className="flex items-start gap-2 text-[12px] text-neutral-700 dark:text-neutral-300">
              <Check className="w-3.5 h-3.5 mt-0.5 text-[#34a853] shrink-0" /> {s}
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
          <BriefcaseBusiness className="w-3.5 h-3.5 text-[#4285f4]" /> Good for
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {r.roles.map((role) => (
            <span key={role} className="px-2.5 py-1 rounded-full border border-neutral-300 dark:border-neutral-600 text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
              {role}
            </span>
          ))}
        </div>
      </div>
    </article>
  )
}

export function ResourcesPage() {
  const [cat, setCat] = useState<ResourceCategory | 'all'>('all')
  const [query, setQuery] = useState('')
  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return resources.filter((r) => (cat === 'all' || r.category === cat) && (!q || `${r.title} ${r.description} ${r.skills.join(' ')} ${r.roles.join(' ')}`.toLowerCase().includes(q)))
  }, [cat, query])

  return (
    <div className="w-full">
      {/* Hero */}
      <section className="max-w-[1280px] mx-auto px-6 pt-12 sm:pt-14 pb-11 grid lg:grid-cols-[1.15fr_0.85fr] gap-10 lg:gap-14 items-center">
        <div>
          <div className="reveal">
            <DoodleRow word="Evolve" />
          </div>
          <h1 className="reveal stagger-2 text-[38px] sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.12] text-neutral-950 dark:text-white">
            Growing Ideas
            <br />
            Building Solutions<span className="text-[#ea4335]">.</span>
          </h1>
          <p className="reveal stagger-3 mt-4 mb-7 text-[15px] text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-[540px]">
            Google Developer Groups on Campus — SCOE is a home for student developers, designers and problem-solvers. Explore curated Google learning tracks, certificates, codelabs and hands-on labs.
          </p>
          <div className="reveal stagger-4 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => scrollToId('tracks')}
              className="inline-flex items-center gap-2 px-[22px] py-2.5 rounded-full bg-[#38bdf8] border-[1.5px] border-[#0284c7] text-[#0c4a6e] hover:bg-[#0284c7] hover:text-white text-[13px] font-bold transition-all hover:-translate-y-px cursor-pointer"
            >
              Explore Tracks <ArrowRight className="w-4 h-4" />
            </button>
            <span className="inline-flex" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className="w-[22px] h-[22px] -mr-1 rounded-full bg-[#e0f2fe] dark:bg-[#0c4a6e] border-[1.5px] border-[#0284c7]" />
              ))}
            </span>
          </div>
        </div>
        <div className="reveal-right relative flex justify-center">
          <div className="relative w-full max-w-[480px] p-4">
            <div className="absolute -top-2 left-[45%] z-10 w-9 h-9 rounded-full bg-[#fbbc05] border-[1.5px] border-neutral-900 flex items-center justify-center" aria-hidden="true">
              <Globe className="w-5 h-5 text-neutral-900" />
            </div>
            <div className="rounded-3xl overflow-hidden border-[1.5px] border-neutral-900 dark:border-neutral-600 bg-white dark:bg-neutral-900 shadow-[0_10px_25px_-5px_#0000000d]">
              <div className="grid grid-cols-2 gap-3 p-3">
                {(['learn', 'build', 'connect'] as const).map((k, i) => (
                  <div key={k} className={cn('relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-700', i === 2 ? 'col-span-2 h-[150px]' : 'h-[140px]')}>
                    <SlideArt kind={k} />
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute bottom-3 -right-2 z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-neutral-900 border-[1.5px] border-neutral-900 dark:border-neutral-600 shadow-[0_4px_12px_#00000014]" aria-hidden="true">
              <span className="w-2 h-2 rounded-full bg-[#34a853]" />
              <Code2 className="w-4 h-4 text-[#ea4335]" />
            </div>
            <div className="absolute -bottom-4 right-7 z-10 flex gap-1.5" aria-hidden="true">
              <span className="w-2 h-7 rounded bg-[#fb7185] -skew-x-[20deg]" />
              <span className="w-2 h-7 rounded bg-[#fb7185] -skew-x-[20deg]" />
            </div>
          </div>
        </div>
      </section>

      {/* Banner */}
      <div className="bg-neutral-50 dark:bg-neutral-900/60 border-y border-neutral-200 dark:border-neutral-800 px-6 py-[18px]">
        <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-5">
          <div className="flex items-center gap-[18px]">
            <span className="shrink-0 w-[38px] h-[38px] rounded-lg bg-[#16a34a] text-white flex items-center justify-center shadow-[0_2px_4px_#16a34a40]">
              <ArrowRight className="w-5 h-5" />
            </span>
            <p className="text-[13.5px] font-medium text-neutral-700 dark:text-neutral-300 leading-normal max-w-[860px]">
              We are a community that learns together, builds together and grows together — where ideas become working products.
            </p>
          </div>
          <div className="hidden md:grid grid-cols-3 gap-1" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className={cn('w-2.5 h-2.5 rounded-full border border-neutral-400', i > 2 && 'opacity-50')} />
            ))}
          </div>
        </div>
      </div>

      {/* Tracks */}
      <section id="tracks" className="max-w-[1280px] mx-auto px-6 pt-12 pb-16 scroll-mt-4">
        <p className="reveal inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.08em] text-[#1a73e8] dark:text-[#8ab4f8]">
          <Sparkles className="w-4 h-4" /> Grow with Google · Career &amp; skill pathways
        </p>
        <h2 className="reveal mt-2.5 text-[32px] md:text-[38px] font-extrabold tracking-tight leading-tight text-neutral-950 dark:text-white">Google Certificates &amp; Learning Tracks</h2>
        <p className="reveal mt-2 text-[15px] text-neutral-600 dark:text-neutral-400 max-w-[700px] leading-relaxed">
          Hand-picked, official Google programs to learn at your own pace — from first steps to job-ready skills. Every link goes to Google’s own page.
        </p>

        <div className="mt-8 mb-9 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-2.5">
            {resourceCategories.map((c) => {
              const active = cat === c.key
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCat(c.key)}
                  className={cn(
                    'inline-flex items-center gap-2 px-4 py-2 rounded-full border-2 text-[13px] font-bold transition-all cursor-pointer',
                    active
                      ? 'bg-neutral-900 border-neutral-900 text-white dark:bg-white dark:border-white dark:text-black'
                      : 'bg-white dark:bg-neutral-900 border-neutral-900 dark:border-neutral-600 text-neutral-900 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800',
                  )}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.dot }} />
                  {c.label}
                </button>
              )
            })}
          </div>
          <label className="relative w-full lg:w-[340px]">
            <span className="sr-only">Search tracks</span>
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tracks, skills, roles…"
              className="w-full rounded-full border-2 border-neutral-900 dark:border-neutral-600 bg-white dark:bg-neutral-900 pl-10 pr-9 py-2.5 text-sm text-neutral-900 dark:text-white outline-none focus:shadow-[0_0_0_3px_#4285f433] transition"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            )}
          </label>
        </div>

        <p className="text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-400 mb-4">Showing {list.length} tracks</p>
        {list.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
            {list.map((r) => (
              <ResourceCard key={r.title} r={r} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-neutral-300 dark:border-neutral-700 p-10 text-center">
            <p className="font-bold text-neutral-900 dark:text-white">No tracks match “{query}”.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setCat('all')
              }}
              className="mt-3 px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1a73e8] border border-[#bfdbfe] text-[12.5px] font-bold hover:bg-[#4285f4] hover:text-white transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
