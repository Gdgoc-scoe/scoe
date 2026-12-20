import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ExternalLink } from 'lucide-react'
import { chapter } from '../../data/site'
import { scrollToId } from '../../lib/hooks'
import type { Announcement, Stat } from '../../../lib/types'
import { StatsTicker as LiveStatsTicker } from '../../../components/home/StatsTicker'
import './Hero.css'

const GOOGLE = [
  ['G', '#4285f4'], ['o', '#ea4335'], ['o', '#fbbc05'],
  ['g', '#4285f4'], ['l', '#34a853'], ['e', '#ea4335'],
] as const

function ChapterPill() {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try { await navigator.clipboard.writeText(chapter.short) } catch { /* Clipboard may be unavailable. */ }
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1400)
      }}
      className="inline-flex items-center gap-2 rounded-full border border-[#fad2cf] bg-[#fce8e6] px-3 py-1.5 text-[11px] font-bold tracking-wider text-[#d93025] shadow-sm transition hover:-translate-y-0.5 dark:border-[#5c2b26] dark:bg-[#3a1a17] dark:text-[#f28b82]"
      title={`Copy ${chapter.short}`}
    >
      <span className="h-2 w-2 rounded-full bg-[#ea4335]" />
      {copied ? 'COPIED' : chapter.badge}
    </button>
  )
}

export function Hero({ announcement, stats }: { announcement?: Announcement | null; stats?: Stat[] }) {
  return (
    <section id="home" className="hero-surface relative flex min-h-[calc(100vh-4rem)] w-full flex-col items-center justify-between overflow-hidden px-4 pb-0 pt-14 sm:px-6 sm:pt-12 lg:px-8">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="hero-glow hero-glow-blue" />
        <div className="hero-glow hero-glow-red" />
        <div className="hero-glow hero-glow-yellow" />
        <div className="hero-glow hero-glow-green" />
        <div className="hero-orbit absolute left-1/2 top-[43%] h-[min(72vw,640px)] w-[min(72vw,640px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#4285f4]/[0.12] dark:border-[#8ab4f8]/[0.15]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center text-center">
        <div className="hero-display-type hero-entrance-1 flex items-center gap-2 text-[3.25rem] font-bold leading-none tracking-tight sm:text-7xl md:text-8xl lg:text-[7rem]">
          {GOOGLE.map(([char, color], index) => <span key={index} style={{ color }}>{char}</span>)}
        </div>
        <h1 className="hero-display-type hero-entrance-2 mt-3 text-[2.6rem] font-bold leading-[1.05] tracking-tight text-neutral-950 dark:text-white sm:mt-5 sm:text-7xl lg:text-[6rem]">
          Developer Group
        </h1>
        <div className="hero-display-type hero-entrance-3 mt-4 flex items-center justify-center gap-2.5 text-4xl font-bold tracking-tight sm:mt-5 sm:text-6xl lg:text-7xl">
          <ChapterPill />
          <span className="text-neutral-400 dark:text-neutral-500">on</span>
          <span className="text-[#ea4335]">Campus</span>
        </div>
        <p className="hero-entrance-subtitle mt-6 max-w-2xl text-sm font-medium leading-7 text-neutral-600 dark:text-neutral-400 sm:text-base">
          {chapter.heroSubtitle}
        </p>
        <div className="hero-entrance-cta mt-7 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#social"
            onClick={(event) => { event.preventDefault(); scrollToId('social') }}
            className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            Join Chapter <ArrowRight className="h-4 w-4" />
          </a>
          <Link to="/events" className="inline-flex items-center gap-2 rounded-full bg-neutral-100 px-5 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700">
            Explore Events <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
        {announcement && (
          <a href={announcement.link_url || '#recent-events'} className="mt-4 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink-2">
            {announcement.title}
          </a>
        )}
      </div>

      {stats && <div className="hero-entrance-ticker relative z-10 mt-10 w-full sm:mt-16"><LiveStatsTicker stats={stats} /></div>}

    </section>
  )
}
