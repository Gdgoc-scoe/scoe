import { Fragment, memo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Clock, MapPin, Radio } from 'lucide-react'
import type { EventCard } from '../../lib/types'
import { useCountdown } from '../../lib/hooks'
import { FORMAT_LABEL, REG_LABEL, fmtDate, fmtTime } from '../../lib/format'
import { GdgLogo } from '../icons/BrandIcons'
import { cn } from '../../lib/cn'

const TILES = [
  { key: 'days', label: 'DAYS', color: '#4285F4' },
  { key: 'hours', label: 'HOURS', color: '#EA4335' },
  { key: 'minutes', label: 'MINUTES', color: '#FBBC05' },
  { key: 'seconds', label: 'SECONDS', color: '#34A853' },
] as const

/**
 * Split-flap countdown card. When the value changes, the old top half folds down
 * (rotateX 0 → -90°) and the new bottom half lands (90° → 0°). Only transform and
 * opacity animate, so the flip stays on the GPU; memo means a card re-renders only
 * when its own value changes. Reduced-motion users get an instant change (global CSS).
 */
const FlipTile = memo(function FlipTile({ value, label, color }: { value: number; label: string; color: string }) {
  const text = String(value).padStart(2, '0')
  const [shown, setShown] = useState(text)
  const [prev, setPrev] = useState(text)
  if (text !== shown) {
    // Derive the previous value during render (no effect, no extra paint).
    setPrev(shown)
    setShown(text)
  }
  const flipping = prev !== shown

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="flip-card relative w-15 h-17 sm:w-20 sm:h-22 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/90 dark:border-neutral-700/80 border-t-[3px] shadow-[0_6px_18px_rgba(32,33,36,0.08)] overflow-hidden select-none text-2xl sm:text-3xl font-google font-black tabular-nums text-neutral-900 dark:text-white tracking-tight"
        style={{ borderTopColor: color }}
      >
        <div className="flip-half flip-top" aria-hidden="true"><span>{shown}</span></div>
        <div className="flip-half flip-bottom" aria-hidden="true"><span>{flipping ? prev : shown}</span></div>
        {flipping && (
          <Fragment key={shown}>
            <div className="flip-half flip-top flip-flap-top" aria-hidden="true"><span>{prev}</span></div>
            <div className="flip-half flip-bottom flip-flap-bottom" aria-hidden="true"><span>{shown}</span></div>
          </Fragment>
        )}
        {/* hinge line and side notches sit above the flaps */}
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-neutral-200/80 dark:bg-neutral-700/80 z-3 pointer-events-none" />
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-2.5 rounded-r-full bg-neutral-200/90 dark:bg-neutral-700 z-3 pointer-events-none" />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-2.5 rounded-l-full bg-neutral-200/90 dark:bg-neutral-700 z-3 pointer-events-none" />
        <span className="sr-only">{text}</span>
      </div>
      <span className="text-[9.5px] sm:text-[10.5px] font-google font-bold tracking-[0.18em] text-neutral-500 dark:text-neutral-400 uppercase">{label}</span>
    </div>
  )
})

function Frame({ children }: { children: ReactNode }) {
  return (
    <section aria-label="Next event" className="reveal w-full py-6 sm:py-10 px-3 sm:px-5 lg:px-6">
      <div className="w-full max-w-[1440px] mx-auto">
        <div
          className="p-[2px] rounded-2xl sm:rounded-3xl shadow-[0_14px_40px_rgba(32,33,36,0.08)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.4)]"
          style={{ background: 'linear-gradient(90deg, #4285f4 0%, #ea4335 33%, #fbbc05 66%, #34a853 100%)' }}
        >
          <div className="relative overflow-hidden rounded-[14px] sm:rounded-[22px] bg-linear-to-br from-[#f8faff] via-white to-[#f2f8f4] dark:from-[#10141c] dark:via-[#0f1013] dark:to-[#0f1712] px-5 py-6 sm:px-8 sm:py-8 lg:px-12 lg:py-9">
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}

const chip = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] sm:text-[11px] font-google font-bold tracking-wider uppercase border'

/** Section 2 — the next (or live) event, straight from the API. */
export function UpcomingEvent({ event, loading, joinUrl }: { event: EventCard | null | undefined; loading: boolean; joinUrl?: string }) {
  const c = useCountdown(event?.starts_at ?? new Date().toISOString())
  if (loading) {
    return (
      <Frame>
        <div className="h-40 sm:h-28 animate-pulse rounded-xl bg-neutral-100/70 dark:bg-neutral-800/50" aria-label="Loading next event" />
      </Frame>
    )
  }
  if (!event) {
    return (
      <Frame>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <GdgLogo className="w-14 shrink-0" />
            <div>
              <p className="text-[11px] font-google font-bold tracking-wider uppercase text-[#1a73e8] dark:text-[#8ab4f8]">Next event</p>
              <h2 className="mt-1 text-xl sm:text-2xl font-google font-black tracking-tight text-neutral-900 dark:text-white">Nothing scheduled just yet</h2>
              <p className="mt-1 text-xs sm:text-[13px] text-neutral-600 dark:text-neutral-400">New events are announced in the community first — join to hear the moment registrations open.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {joinUrl && (
              <a href={joinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-linear-to-r from-[#4285F4] to-[#1a73e8] text-white text-sm font-google font-bold shadow-[0_6px_20px_rgba(26,115,232,0.28)] hover:-translate-y-0.5 transition-all">
                Join the community <ArrowRight className="w-4 h-4" />
              </a>
            )}
            <Link to="/events?tab=past" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 text-sm font-google font-semibold">
              Past events
            </Link>
          </div>
        </div>
      </Frame>
    )
  }

  const live = event.status === 'ongoing'
  const reg = event.registration_status
  return (
    <Frame>
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-7 lg:gap-8">
        {/* Layout from Mansi's card: text block, countdown, actions — no image tile */}
        <div className="max-w-md w-full lg:w-auto">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {live ? (
                <span className={cn(chip, 'bg-[#fce8e6] dark:bg-[#4a1f1c] border-[#ea4335]/30 text-[#d93025] dark:text-[#f28b82]')}>
                  <span className="w-2 h-2 rounded-full bg-[#ea4335] animate-pulse" /> Happening now
                </span>
              ) : (
                <span className={cn(chip, 'bg-[#e8f0fe] dark:bg-[#1f3354] border-[#4285F4]/25 text-[#1a73e8] dark:text-[#8ab4f8]')}>
                  <span className="w-2 h-2 rounded-full bg-[#34A853] animate-pulse" /> {event.category} • {fmtDate(event.starts_at, { day: 'numeric', month: 'short' })}
                </span>
              )}
              {event.is_tentative && (
                <span className={cn(chip, 'bg-[#fef7e0] dark:bg-[#43360f] border-[#fbbc05]/40 text-[#b06000] dark:text-[#fdd663]')}>Proposed date</span>
              )}
            </div>
            <h2 className="mt-3 text-xl sm:text-2xl lg:text-[26px] font-google font-black tracking-tight text-neutral-900 dark:text-white uppercase leading-tight">{event.title}</h2>
            {event.summary && <p className="mt-2 text-xs sm:text-[13px] text-neutral-600 dark:text-neutral-400 leading-relaxed font-google">{event.summary}</p>}
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] font-medium text-neutral-700 dark:text-neutral-300">
              <li className="flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5 text-[#4285f4]" /> {fmtDate(event.starts_at)}</li>
              <li className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#fbbc05]" /> {event.is_tentative ? 'Time TBA' : `${fmtTime(event.starts_at)} – ${fmtTime(event.ends_at)}`}</li>
              <li className="flex items-center gap-1.5">{event.format === 'online' ? <Radio className="w-3.5 h-3.5 text-[#34a853]" /> : <MapPin className="w-3.5 h-3.5 text-[#34a853]" />} {FORMAT_LABEL[event.format]}</li>
              <li className="flex items-center gap-1.5">
                <span className={cn('w-2 h-2 rounded-full', reg === 'open' || reg === 'external' ? 'bg-[#34a853]' : 'bg-neutral-400')} /> {REG_LABEL[reg]}
              </li>
            </ul>
          </div>
        </div>

        {!live && (
          <div className="flex items-center justify-center gap-2.5 sm:gap-3.5 w-full lg:w-auto" role="timer" aria-label="Countdown to the event">
            {TILES.map((t) => (
              <FlipTile key={t.key} value={c[t.key]} label={t.label} color={t.color} />
            ))}
          </div>
        )}

        <div className="flex flex-row lg:flex-col items-center lg:items-end gap-2.5 w-full lg:w-auto justify-center sm:justify-start flex-wrap">
          {reg === 'external' && event.registration_url ? (
            <a href={event.registration_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-linear-to-r from-[#4285F4] to-[#1a73e8] hover:from-[#1a73e8] hover:to-[#1557b0] text-white text-xs sm:text-sm font-google font-bold tracking-wide shadow-[0_6px_20px_rgba(26,115,232,0.28)] hover:-translate-y-0.5 transition-all whitespace-nowrap">
              Register Now <ArrowRight className="w-4 h-4" />
            </a>
          ) : reg === 'open' ? (
            <Link to={`/events/${event.slug}#register`} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-linear-to-r from-[#4285F4] to-[#1a73e8] hover:from-[#1a73e8] hover:to-[#1557b0] text-white text-xs sm:text-sm font-google font-bold tracking-wide shadow-[0_6px_20px_rgba(26,115,232,0.28)] hover:-translate-y-0.5 transition-all whitespace-nowrap">
              Register Now <ArrowRight className="w-4 h-4" />
            </Link>
          ) : live ? (
            <Link to={`/arena/events/${event.slug}`} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-linear-to-r from-[#34a853] to-[#188038] text-white text-xs sm:text-sm font-google font-bold tracking-wide shadow-[0_6px_20px_rgba(52,168,83,0.28)] hover:-translate-y-0.5 transition-all whitespace-nowrap">
              Enter Arena <ArrowRight className="w-4 h-4" />
            </Link>
          ) : joinUrl ? (
            <a href={joinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-linear-to-r from-[#4285F4] to-[#1a73e8] hover:from-[#1a73e8] hover:to-[#1557b0] text-white text-xs sm:text-sm font-google font-bold tracking-wide shadow-[0_6px_20px_rgba(26,115,232,0.28)] hover:-translate-y-0.5 transition-all whitespace-nowrap">
              Join the community <ArrowRight className="w-4 h-4" />
            </a>
          ) : null}
          <Link to={`/events/${event.slug}`} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-neutral-50 dark:bg-neutral-900 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 text-xs font-google font-semibold transition-colors whitespace-nowrap">
            <CalendarDays className="w-3.5 h-3.5 text-[#34A853]" /> Event details
          </Link>
        </div>
      </div>
    </Frame>
  )
}
