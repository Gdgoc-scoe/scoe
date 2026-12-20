import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Image, ImageOff } from 'lucide-react'
import { activities } from '../../data/site'
import { SlideArt } from './SlideArt'
import { cn } from '../../lib/cn'

const CHIP: Record<string, string> = {
  learn: 'bg-[#1a73e8]',
  build: 'bg-[#188038]',
  connect: 'bg-[#f29900]',
  engage: 'bg-[#ea4335]',
}

const INTERVAL = 5500

/**
 * Full-bleed carousel in the reference's "Recent Events" style.
 * No chapter event photos exist yet, so each slide previews one of the four activity formats
 * and is clearly labelled as a sample.
 */
export function RecentEvents() {
  const slides = activities
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchX = useRef<number | null>(null)

  const go = useCallback((dir: number) => setIndex((i) => (i + dir + slides.length) % slides.length), [slides.length])

  useEffect(() => {
    if (paused) return
    const id = setTimeout(() => go(1), INTERVAL)
    return () => clearTimeout(id)
  }, [index, paused, go])

  return (
    <section id="recent-events" className="reveal w-full pt-4 pb-8 sm:py-12 select-none scroll-mt-4">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <h2 className="section-heading-accent text-2xl sm:text-3xl font-bold text-[#111827] dark:text-white tracking-tight mb-4 sm:mb-6">
          Recent Events
        </h2>
        <div
          className="reveal-scale relative w-full h-[280px] sm:h-[360px] md:h-[420px] lg:h-[480px] overflow-hidden rounded-2xl sm:rounded-3xl shadow-[0_12px_36px_rgba(0,0,0,0.12)] border border-neutral-200/80 dark:border-neutral-800 bg-neutral-900 group"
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
          aria-label="Event formats"
        >
          {slides.map((s, i) => {
            const active = i === index
            return (
              <div
                key={s.key}
                className={cn(
                  'absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]',
                  active ? 'opacity-100 z-10 scale-100' : 'opacity-0 z-0 pointer-events-none scale-105',
                )}
                aria-hidden={!active}
              >
                <div className="absolute inset-0 transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]">
                  {s.key === 'learn' ? (
                    <img src="/images/workshops-hands-on-labs.png" alt="Synthera — A New Era Begins, Workshops & Hands-on Labs" className="absolute inset-0 h-full w-full object-contain bg-black" />
                  ) : s.key === 'build' ? (
                    <img src="/images/buildathon-tech-catalyst.png" alt="Tech Catalyst winners, featuring Team Unexpected Output, Team APE_CODE and Team Envato" className="absolute inset-0 h-full w-full object-contain bg-[#ffcb2d]" />
                  ) : s.key === 'connect' ? (
                    <img src="/images/dev-session-experts.png" alt="Expert Sessions & Dev Conferences" className="absolute inset-0 h-full w-full object-contain bg-[#05090c]" />
                  ) : s.key === 'engage' ? (
                    <div className="absolute inset-0 bg-[#141414]">
                      <div className="absolute inset-x-[3%] top-[12%] bottom-[25%] sm:bottom-[22%] flex items-center justify-center gap-2">
                        <img src="/images/peer-sessions.png" alt="GDGoC SCOE peer session group photo" className="h-full w-auto min-w-0 max-w-[calc(50%-4px)] object-contain" />
                        <img src="/images/peer-sessions-2.png" alt="Students at the Department of Computer Engineering" className="h-full w-auto min-w-0 max-w-[calc(50%-4px)] object-contain" />
                      </div>
                    </div>
                  ) : (
                    <SlideArt kind={s.key} />
                  )}
                </div>
                {s.key !== 'engage' && s.key !== 'connect' && s.key !== 'learn' && s.key !== 'build' && <>
                  <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-black/10 pointer-events-none" />
                  <div className="absolute inset-0 bg-linear-to-r from-black/50 via-transparent to-black/20 pointer-events-none" />
                </>}
                {s.key !== 'connect' && s.key !== 'learn' && s.key !== 'build' && <div
                  className={cn(
                    'absolute bottom-6 sm:bottom-8 md:bottom-10 left-5 sm:left-8 md:left-10 right-16 sm:right-20 flex flex-col items-start gap-2 sm:gap-2.5 z-20 transition-all duration-700',
                    active ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
                  )}
                >
                  <h3 className="text-lg sm:text-2xl md:text-3xl font-bold text-white tracking-tight drop-shadow-md line-clamp-2">{s.formats}</h3>
                  <span className={cn('inline-flex items-center px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white shadow-sm', CHIP[s.key])}>
                    {s.name}
                  </span>
                </div>}
              </div>
            )
          })}

          {slides[index]?.key !== 'connect' && slides[index]?.key !== 'learn' && slides[index]?.key !== 'build' && <div className="absolute top-3 left-3 sm:top-5 sm:left-5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-white/90 text-[10px] sm:text-[11px] font-semibold tracking-wide">
            {slides[index]?.key === 'engage' ? (
              <><Image className="w-3 h-3" /> Peer sessions · Chapter photos</>
            ) : (
              <><ImageOff className="w-3 h-3" /> Sample format preview · event photos coming soon</>
            )}
          </div>}

          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(-1)}
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center transition-all duration-200 border border-white/10 hover:scale-110 active:scale-95 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => go(1)}
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center transition-all duration-200 border border-white/10 hover:scale-110 active:scale-95 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.2} />
          </button>

          <div className="absolute bottom-0 left-0 right-0 z-30 h-[3px] bg-white/10">
            <div
              className="h-full bg-linear-to-r from-[#4285F4] via-[#EA4335] to-[#34A853] transition-all duration-500 ease-out"
              style={{ width: `${((index + 1) / slides.length) * 100}%` }}
            />
          </div>
          <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 sm:gap-2">
            {slides.map((s, i) => (
              <button
                key={s.key}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  'transition-all duration-300 rounded-full h-2 cursor-pointer',
                  i === index ? 'w-6 bg-white shadow-sm' : 'w-2 bg-white/40 hover:bg-white/70',
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
