import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import type { EventCard } from '../../lib/types'
import { mediaUrl } from '../../lib/api'
import { fmtDate, titleCase } from '../../lib/format'
import { SlideArt } from './SlideArt'
import { cn } from '../../lib/cn'
import type { ActivityKey } from '../../data/site'

const CHIP = ['bg-[#1a73e8]', 'bg-[#ea4335]', 'bg-[#f29900]', 'bg-[#188038]']
const ART: ActivityKey[] = ['learn', 'build', 'connect', 'lead']
const INTERVAL = 5500

/*
 * Chapter photo highlights (from Mansi's design, src/website). Shown after any real past
 * events from the API. These are posters/photos of past chapter activities: they carry no
 * dates or details on purpose, so nothing is invented about them.
 */
interface Highlight {
  key: string
  label: string
  render: () => ReactNode
}
const HIGHLIGHTS: Highlight[] = [
  {
    key: 'workshops',
    label: 'Workshops & hands-on labs',
    render: () => <img src="/images/highlights/workshops-hands-on-labs.webp" alt="Synthera — A New Era Begins: workshops and hands-on labs" className="absolute inset-0 h-full w-full object-contain bg-black" loading="lazy" decoding="async" />,
  },
  {
    key: 'tech-catalyst',
    label: 'Tech Catalyst',
    render: () => <img src="/images/highlights/buildathon-tech-catalyst.webp" alt="Tech Catalyst winners: Team Unexpected Output, Team APE_CODE and Team Envato" className="absolute inset-0 h-full w-full object-contain bg-[#ffcb2d]" loading="lazy" decoding="async" />,
  },
  {
    key: 'expert-sessions',
    label: 'Expert sessions',
    render: () => <img src="/images/highlights/dev-session-experts.webp" alt="Expert sessions and developer conferences" className="absolute inset-0 h-full w-full object-contain bg-[#05090c]" loading="lazy" decoding="async" />,
  },
  {
    key: 'peer-sessions',
    label: 'Peer sessions',
    render: () => (
      <div className="absolute inset-0 bg-[#141414]">
        <div className="absolute inset-x-[3%] top-[10%] bottom-[26%] sm:bottom-[22%] flex items-center justify-center gap-2">
          <img src="/images/highlights/peer-sessions.webp" alt="GDGoC SCOE peer session group photo" className="h-full w-auto min-w-0 max-w-[calc(50%-4px)] object-contain" loading="lazy" decoding="async" />
          <img src="/images/highlights/peer-sessions-2.webp" alt="Students at the Department of Computer Engineering" className="h-full w-auto min-w-0 max-w-[calc(50%-4px)] object-contain" loading="lazy" decoding="async" />
        </div>
        <div className="absolute bottom-8 sm:bottom-10 left-5 sm:left-10 z-20 flex flex-col items-start gap-2">
          <h3 className="text-lg sm:text-2xl md:text-3xl font-bold text-white tracking-tight">Community meets & peer sessions</h3>
          <span className="inline-flex items-center px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white bg-[#ea4335]">Community</span>
        </div>
      </div>
    ),
  },
]

type Slide = { type: 'event'; event: EventCard } | { type: 'photo'; photo: Highlight }

/** Section 4 — recently held events, in the reference's full-bleed carousel. */
export function RecentEvents({ events, loading }: { events: EventCard[]; loading: boolean }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchX = useRef<number | null>(null)
  const slides: Slide[] = [...HIGHLIGHTS.map((photo) => ({ type: 'photo' as const, photo })), ...events.map((event) => ({ type: 'event' as const, event }))]
  const n = slides.length
  const go = useCallback((dir: number) => setIndex((i) => (n ? (i + dir + n) % n : 0)), [n])

  useEffect(() => {
    if (paused || n < 2) return
    const id = setTimeout(() => go(1), INTERVAL)
    return () => clearTimeout(id)
  }, [index, paused, go, n])

  return (
    <section id="recent-events" className="reveal w-full pt-4 pb-8 sm:py-12 select-none scroll-mt-4">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-4 sm:mb-6">
          <h2 className="section-heading-accent text-2xl sm:text-3xl font-bold text-[#111827] dark:text-white tracking-tight">Recent Events</h2>
          <Link to="/events?tab=past" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1a73e8] dark:text-[#8ab4f8] hover:gap-2 transition-all">
            All events <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div
          className="reveal-scale relative w-full h-[300px] sm:h-[360px] md:h-[420px] lg:h-[480px] overflow-hidden rounded-2xl sm:rounded-3xl shadow-[0_12px_36px_rgba(0,0,0,0.12)] border border-neutral-200/80 dark:border-neutral-800 bg-neutral-900 group"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={(e) => (touchX.current = e.touches[0]!.clientX)}
          onTouchEnd={(e) => {
            if (touchX.current == null) return
            const dx = e.changedTouches[0]!.clientX - touchX.current
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
            touchX.current = null
          }}
          role="region"
          aria-roledescription="carousel"
          aria-label="Recent events"
        >
          {loading && slides.length === 0 ? (
            <div className="absolute inset-0 animate-pulse bg-neutral-800" />
          ) : (
            slides.map((slide, i) => {
              const active = i === index
              if (slide.type === 'photo') {
                return (
                  <div
                    key={slide.photo.key}
                    className={cn('absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]', active ? 'opacity-100 z-10 scale-100' : 'opacity-0 z-0 pointer-events-none scale-105')}
                    aria-hidden={!active}
                    aria-label={`Chapter highlight: ${slide.photo.label}`}
                  >
                    <div className="absolute inset-0 transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]">{slide.photo.render()}</div>
                  </div>
                )
              }
              const e = slide.event
              const img = mediaUrl(e.banner_url)
              return (
                <div
                  key={e.id}
                  className={cn('absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]', active ? 'opacity-100 z-10 scale-100' : 'opacity-0 z-0 pointer-events-none scale-105')}
                  aria-hidden={!active}
                >
                  <div className="absolute inset-0 transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]">
                    {img ? <img src={img} alt="" className="w-full h-full object-cover" loading="lazy" /> : <SlideArt kind={ART[i % ART.length]!} />}
                  </div>
                  <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/10 pointer-events-none" />
                  <div className="absolute inset-0 bg-linear-to-r from-black/50 via-transparent to-black/20 pointer-events-none" />
                  <div className={cn('absolute bottom-8 sm:bottom-10 left-5 sm:left-8 md:left-10 right-14 sm:right-20 flex flex-col items-start gap-2 sm:gap-2.5 z-20 transition-all duration-700', active ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0')}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn('inline-flex items-center px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white shadow-sm', CHIP[i % CHIP.length])}>
                        {titleCase(e.category)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-white/85">
                        <CalendarDays className="w-3.5 h-3.5" /> {fmtDate(e.starts_at)}
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-2xl md:text-3xl font-bold text-white tracking-tight drop-shadow-md line-clamp-2">{e.title}</h3>
                    {e.summary && <p className="hidden sm:block text-sm text-white/80 max-w-2xl line-clamp-2">{e.summary}</p>}
                    <Link to={`/events/${e.slug}`} tabIndex={active ? 0 : -1} className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 text-neutral-900 text-xs sm:text-sm font-bold hover:bg-white transition-colors">
                      View Details <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )
            })
          )}

          {n > 1 && (
            <>
              <button type="button" aria-label="Previous slide" onClick={() => go(-1)} className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center transition-all duration-200 border border-white/10 hover:scale-110 active:scale-95 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer">
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.2} />
              </button>
              <button type="button" aria-label="Next slide" onClick={() => go(1)} className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center transition-all duration-200 border border-white/10 hover:scale-110 active:scale-95 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer">
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.2} />
              </button>
              <div className="absolute bottom-0 left-0 right-0 z-30 h-[3px] bg-white/10">
                <div className="h-full bg-linear-to-r from-[#4285F4] via-[#EA4335] to-[#34A853] transition-all duration-500 ease-out" style={{ width: `${((index + 1) / n) * 100}%` }} />
              </div>
              <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 sm:gap-2">
                {slides.map((sl, i) => (
                  <button key={sl.type === 'event' ? sl.event.id : sl.photo.key} type="button" aria-label={`Go to slide ${i + 1}`} aria-current={i === index} onClick={() => setIndex(i)} className={cn('transition-all duration-300 rounded-full h-2 cursor-pointer', i === index ? 'w-6 bg-white shadow-sm' : 'w-2 bg-white/40 hover:bg-white/70')} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
