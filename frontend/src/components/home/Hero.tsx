import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ExternalLink, Megaphone } from 'lucide-react'
import { chapter } from '../../data/site'
import type { ReactNode } from 'react'
import type { Announcement } from '../../lib/types'
import { scrollToId } from '../../lib/hooks'

const GOOGLE = [
  ['G', '#4285f4'],
  ['o', '#ea4335'],
  ['o', '#fbbc05'],
  ['g', '#4285f4'],
  ['l', '#34a853'],
  ['e', '#ea4335'],
] as const

const NODE = 'fill-white stroke-[#cbd5e1] dark:fill-[#0b0c0e] dark:stroke-[#3c4043]'
const EDGE = 'stroke-[#e2e8f0] dark:stroke-[#2a2d33]'

/** Constellation of nodes + floating Google-colour balls on both sides of the hero (desktop only). */
function Constellation() {
  const left = useRef<SVGGElement>(null)
  const right = useRef<SVGGElement>(null)
  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const y = Math.min(window.scrollY, 1200)
        if (left.current) left.current.style.transform = `translate3d(0, ${y * 0.35}px, 0)`
        if (right.current) right.current.style.transform = `translate3d(0, ${-y * 0.3}px, 0)`
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  const edge = { strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, className: EDGE }
  const node = (cx: number, cy: number, r: number) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} strokeWidth={1.5} className={NODE} />

  return (
    <svg
      className="hidden md:block absolute inset-0 w-full h-full pointer-events-none select-none z-0 hero-constellation"
      viewBox="0 0 1440 640"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <filter id="ball-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodOpacity="0.12" />
        </filter>
      </defs>
      <g ref={left} className="transition-transform duration-300 ease-out">
        <path d="M 40 160 L 110 90 L 160 190 L 80 330 L 30 480 L 120 460 L 170 560" {...edge} />
        <path d="M 110 90 L 25 250 L 80 330" {...edge} />
        <path d="M 160 190 L 210 170" {...edge} />
        <path d="M 120 460 L 190 500 L 170 560" {...edge} />
        <path d="M 30 480 L 60 550" {...edge} />
        {[
          [40, 160, 10],
          [110, 90, 13],
          [25, 250, 8],
          [160, 190, 11],
          [120, 460, 15],
          [30, 480, 10],
          [60, 550, 10],
          [170, 560, 14],
        ].map(([x, y, r]) => node(x!, y!, r!))}
        <circle cx="80" cy="330" r="30" fill="#fbbc04" filter="url(#ball-shadow)" className="float-slow" />
        <circle cx="210" cy="170" r="22" fill="#34a853" filter="url(#ball-shadow)" className="float-medium" />
        <circle cx="190" cy="500" r="12" fill="#34a853" filter="url(#ball-shadow)" className="float-fast" />
      </g>
      <g ref={right} className="transition-transform duration-300 ease-out">
        <path d="M 1435 110 L 1370 70 L 1320 150 L 1395 240 L 1435 350 L 1380 350 L 1320 500 L 1385 550" {...edge} />
        <path d="M 1370 70 L 1280 120 L 1315 200 L 1230 230" {...edge} />
        <path d="M 1315 200 L 1380 350" {...edge} />
        <path d="M 1380 350 L 1320 500 L 1390 520" {...edge} />
        {[
          [1435, 110, 9],
          [1370, 70, 12],
          [1320, 150, 12],
          [1315, 200, 9],
          [1395, 240, 13],
          [1435, 350, 9],
          [1390, 520, 30],
          [1385, 550, 12],
        ].map(([x, y, r]) => node(x!, y!, r!))}
        <circle cx="1280" cy="120" r="32" fill="#fbbc04" filter="url(#ball-shadow)" className="float-medium" />
        <circle cx="1230" cy="230" r="14" fill="#ea4335" filter="url(#ball-shadow)" className="float-fast" />
        <circle cx="1380" cy="350" r="28" fill="#4285f4" filter="url(#ball-shadow)" className="float-slow" />
        <circle cx="1320" cy="500" r="11" fill="#fbbc04" filter="url(#ball-shadow)" className="float-medium" />
      </g>
    </svg>
  )
}

function ShortKeyPill() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(chapter.short)
    } catch {
      /* clipboard blocked — still show feedback */
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }
  return (
    <button
      type="button"
      onClick={copy}
      title={`Click to copy “${chapter.short}”`}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3.5 sm:py-2 rounded-full bg-[#fce8e6] border border-[#fad2cf] dark:bg-[#3a1a17] dark:border-[#5c2b26] shadow-[0_4px_14px_rgba(234,67,53,0.18)] hover:shadow-[0_6px_20px_rgba(234,67,53,0.25)] hover:scale-105 active:scale-95 cursor-pointer transition-all shrink-0 align-middle"
    >
      <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#ea4335] shrink-0" />
      <span className="text-[10px] sm:text-[11px] font-bold text-[#d93025] dark:text-[#f28b82] tracking-wider">
        {copied ? 'COPIED' : chapter.badge}
      </span>
    </button>
  )
}

function AnnouncementTag({ href, className, children }: { href: string | null; className: string; children: ReactNode }) {
  if (!href) return <div className={className}>{children}</div>
  const external = /^https?:/.test(href)
  return (
    <a href={href} className={className} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  )
}

export function Hero({ announcement }: { announcement?: Announcement | null }) {
  return (
    <div id="home" className="w-full flex justify-center">
      <section className="relative w-full sm:min-h-[min(calc(100vh-7rem),780px)] flex flex-col items-center justify-start sm:justify-center px-4 sm:px-6 lg:px-8 pt-20 sm:pt-10 pb-10 sm:pb-16 select-none overflow-hidden bg-white dark:bg-[#0b0c0e]">
        {/* Mobile floating orbs */}
        <div className="md:hidden absolute inset-0 pointer-events-none select-none z-0 overflow-hidden" aria-hidden="true">
          <div className="mobile-orb-blue absolute top-12 left-5 w-7 h-7 rounded-full bg-[#4285f4] opacity-80 shadow-[0_4px_16px_rgba(66,133,244,0.35)]" />
          <div className="mobile-orb-red absolute top-16 right-6 w-5 h-5 rounded-full bg-[#ea4335] opacity-85 shadow-[0_4px_12px_rgba(234,67,53,0.35)]" />
          <div className="mobile-orb-yellow absolute bottom-24 left-6 w-6 h-6 rounded-full bg-[#fbbc05] opacity-90 shadow-[0_4px_14px_rgba(251,188,4,0.35)]" />
          <div className="mobile-orb-green absolute bottom-28 right-8 w-6 h-6 rounded-full bg-[#34a853] opacity-85 shadow-[0_4px_14px_rgba(52,168,83,0.35)]" />
        </div>
        <Constellation />

        <div className="relative w-full max-w-4xl mx-auto flex flex-col items-center z-10">
          {/* Soft four-colour glow behind the wordmark */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl h-72 sm:h-96 pointer-events-none -z-10 select-none opacity-45 sm:opacity-100 dark:opacity-60" aria-hidden="true">
            <div className="absolute -top-10 -left-10 w-52 sm:w-80 h-52 sm:h-80 rounded-full bg-[#4285f4]/10 sm:bg-[#4285f4]/20 blur-[65px] sm:blur-[80px] animate-pulse [animation-duration:6s]" />
            <div className="absolute -top-8 -right-8 w-48 sm:w-72 h-48 sm:h-72 rounded-full bg-[#ea4335]/9 sm:bg-[#ea4335]/18 blur-[65px] sm:blur-[85px] animate-pulse [animation-duration:7s] [animation-delay:1s]" />
            <div className="absolute -bottom-8 -right-6 w-48 sm:w-72 h-48 sm:h-72 rounded-full bg-[#fbbc05]/10 sm:bg-[#fbbc05]/22 blur-[60px] sm:blur-[75px] animate-pulse [animation-duration:8s] [animation-delay:2s]" />
            <div className="absolute -bottom-10 -left-8 w-48 sm:w-72 h-48 sm:h-72 rounded-full bg-[#34a853]/10 sm:bg-[#34a853]/20 blur-[65px] sm:blur-[80px] animate-pulse [animation-duration:6.5s] [animation-delay:3s]" />
          </div>

          <h1 className="w-full flex flex-col items-center text-center font-bold tracking-tight text-[#111111] dark:text-white leading-none space-y-2.5 sm:space-y-3.5 md:space-y-4 font-google">
            <span className="hero-entrance-1 flex items-center justify-center gap-2 sm:gap-3.5 md:gap-4 text-[2.75rem] max-[380px]:text-[2.2rem] sm:text-6xl md:text-7xl lg:text-[5.5rem] leading-none">
              <span className="tracking-tight inline-flex select-none">
                {GOOGLE.map(([ch, color], i) => (
                  <span key={i} style={{ color }} className="inline-block hover:-translate-y-0.5 hover:scale-105 transition-transform duration-200 cursor-default">
                    {ch}
                  </span>
                ))}
              </span>
              <a
                href="#recent-events"
                onClick={(e) => {
                  e.preventDefault()
                  scrollToId('recent-events')
                }}
                title="Explore chapter events"
                aria-label="Jump to recent events"
                className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full bg-[#e6f4ea] border border-[#ceead6] dark:bg-[#173d24] dark:border-[#24553a] shadow-[0_4px_16px_rgba(52,168,83,0.22)] hover:shadow-[0_8px_24px_rgba(52,168,83,0.32)] hover:scale-105 active:scale-95 transition-all cursor-pointer group shrink-0"
              >
                <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 text-[#188038] dark:text-[#81c995] group-hover:translate-x-0.5 transition-transform" strokeWidth={2.6} />
              </a>
            </span>
            <span className="hero-entrance-2 relative flex items-center justify-center gap-2 sm:gap-3.5 md:gap-4 text-[2.75rem] max-[380px]:text-[2.2rem] sm:text-6xl md:text-7xl lg:text-[5.5rem] leading-none">
              <span className="text-[#1a73e8] dark:text-[#4c8df6] hover:opacity-90 transition-opacity">Developer</span>
              <span className="text-[#188038] dark:text-[#34a853] hover:opacity-90 transition-opacity">Group</span>
            </span>
            <span className="hero-entrance-3 flex items-center justify-center gap-2 sm:gap-3.5 md:gap-4 text-[2.75rem] max-[380px]:text-[2.2rem] sm:text-6xl md:text-7xl lg:text-[5.5rem] leading-none">
              <ShortKeyPill />
              <span className="tracking-tight select-none inline-flex items-baseline">
                <span className="text-neutral-400 dark:text-neutral-500 font-medium mr-1.5 sm:mr-2 text-[0.88em]">on</span>
                <span className="text-[#ea4335] hover:opacity-90 transition-opacity">Campus</span>
              </span>
            </span>
          </h1>

          <div className="mt-4 sm:mt-6 md:mt-7 max-w-3xl mx-auto text-center px-4">
            <p className="hero-entrance-subtitle text-xs sm:text-sm md:text-base text-neutral-600 dark:text-neutral-400 font-medium leading-relaxed max-w-xl mx-auto">
              {chapter.heroSubtitle}
            </p>
            <div className="hero-entrance-cta mt-5 sm:mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#social"
                onClick={(e) => {
                  e.preventDefault()
                  scrollToId('social')
                }}
                className="btn-primary inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-black text-white dark:bg-white dark:text-black text-xs sm:text-sm font-semibold tracking-wide cursor-pointer shadow-[0_4px_14px_rgba(0,0,0,0.18)]"
              >
                Join Community
              </a>
              <Link
                to="/events"
                className="btn-secondary inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:text-neutral-100 text-xs sm:text-sm font-semibold tracking-wide cursor-pointer"
              >
                <span>Explore Events</span>
                <ExternalLink className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
              </Link>
            </div>
          </div>
          {announcement && (
            <div className="hero-entrance-cta mt-7 sm:mt-9">
              <AnnouncementTag
                href={announcement.link_url}
                className="group inline-flex items-center gap-2 max-w-[92vw] pl-1.5 pr-3.5 py-1.5 rounded-full border border-line bg-surface/80 backdrop-blur-sm text-[12px] sm:text-[13px] text-ink-2 hover:border-line-strong transition-colors"
              >
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fef7e0] dark:bg-[#43360f] text-[#b06000] dark:text-[#fdd663] text-[10.5px] font-bold uppercase tracking-wider shrink-0">
                  <Megaphone className="w-3 h-3" /> New
                </span>
                <span className="truncate font-medium text-ink">{announcement.title}</span>
                {announcement.link_url && <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-ink-3 group-hover:text-ink transition-colors" />}
              </AnnouncementTag>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
