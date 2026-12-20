import { ArrowRight, CalendarDays } from 'lucide-react'
import { upcoming } from '../../data/site'
import { useCountdown } from '../../lib/hooks'

const TILES = [
  { key: 'days', label: 'DAYS', color: '#4285F4' },
  { key: 'hours', label: 'HOURS', color: '#EA4335' },
  { key: 'minutes', label: 'MINUTES', color: '#FBBC05' },
  { key: 'seconds', label: 'SECONDS', color: '#34A853' },
] as const

function FlipTile({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="relative w-15 h-17 sm:w-20 sm:h-22 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/90 dark:border-neutral-700/80 border-t-[3px] shadow-[0_6px_18px_rgba(32,33,36,0.08)] flex items-center justify-center overflow-hidden select-none"
        style={{ borderTopColor: color }}
      >
        <div className="absolute inset-x-0 top-0 h-1/2 bg-neutral-50/90 dark:bg-neutral-800/60 border-b border-neutral-200/70 dark:border-neutral-700/70 pointer-events-none" />
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-2.5 rounded-r-full bg-neutral-200/90 dark:bg-neutral-700 pointer-events-none" />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-2.5 rounded-l-full bg-neutral-200/90 dark:bg-neutral-700 pointer-events-none" />
        <span className="relative z-10 text-2xl sm:text-3xl font-google font-black tabular-nums text-neutral-900 dark:text-white tracking-tight">
          {String(value).padStart(2, '0')}
        </span>
      </div>
      <span className="text-[9.5px] sm:text-[10.5px] font-google font-bold tracking-[0.18em] text-neutral-500 dark:text-neutral-400 uppercase">{label}</span>
    </div>
  )
}

/** Gradient-ringed countdown banner for the next event on the (proposed) calendar. */
export function UpcomingEvent() {
  const c = useCountdown(upcoming.dateIso)
  return (
    <section aria-label="Next on the calendar" className="reveal w-full py-6 sm:py-10 px-3 sm:px-5 lg:px-6">
      <div className="w-full max-w-[1440px] mx-auto">
        <div
          className="p-[2px] rounded-2xl sm:rounded-3xl shadow-[0_14px_40px_rgba(32,33,36,0.08)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.4)]"
          style={{ background: 'linear-gradient(90deg, #4285f4 0%, #ea4335 33%, #fbbc05 66%, #34a853 100%)' }}
        >
          <div className="relative overflow-hidden rounded-[14px] sm:rounded-[22px] bg-linear-to-br from-[#f8faff] via-white to-[#f2f8f4] dark:from-[#10141c] dark:via-[#0f1013] dark:to-[#0f1712] px-5 py-6 sm:px-8 sm:py-8 lg:px-12 lg:py-9">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-7 lg:gap-8">
              <div className="max-w-md">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#e8f0fe] dark:bg-[#1f3354] border border-[#4285F4]/25 text-[#1a73e8] dark:text-[#8ab4f8] text-[10.5px] sm:text-[11px] font-google font-bold tracking-wider uppercase">
                    <span className="w-2 h-2 rounded-full bg-[#34A853] animate-pulse" />
                    <span>{upcoming.label}</span>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#fef7e0] dark:bg-[#43360f] border border-[#fbbc05]/40 text-[#b06000] dark:text-[#fdd663] text-[10px] sm:text-[10.5px] font-google font-bold tracking-wider uppercase">
                    {upcoming.status}
                  </span>
                </div>
                <h2 className="mt-3 text-xl sm:text-2xl lg:text-[26px] font-google font-black tracking-tight text-neutral-900 dark:text-white uppercase leading-tight">
                  {upcoming.title}
                </h2>
                <p className="mt-2 text-xs sm:text-[13px] text-neutral-600 dark:text-neutral-400 leading-relaxed font-google">{upcoming.description}</p>
              </div>

              <div className="flex items-center justify-center gap-2.5 sm:gap-3.5 w-full lg:w-auto" role="timer" aria-label="Countdown to the proposed date">
                {TILES.map((t) => (
                  <FlipTile key={t.key} value={c[t.key]} label={t.label} color={t.color} />
                ))}
              </div>

              <div className="flex flex-row lg:flex-col items-center lg:items-end gap-2.5 w-full lg:w-auto justify-center sm:justify-start flex-wrap">
                <a
                  href={upcoming.primary.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-linear-to-r from-[#4285F4] to-[#1a73e8] hover:from-[#1a73e8] hover:to-[#1557b0] text-white text-xs sm:text-sm font-google font-bold tracking-wide shadow-[0_6px_20px_rgba(26,115,232,0.28)] hover:shadow-[0_8px_24px_rgba(26,115,232,0.38)] hover:-translate-y-0.5 transition-all whitespace-nowrap"
                >
                  <span>{upcoming.primary.label}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href={upcoming.secondary.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-neutral-50 dark:bg-neutral-900 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 text-xs font-google font-semibold transition-colors whitespace-nowrap"
                >
                  <CalendarDays className="w-3.5 h-3.5 text-[#34A853]" />
                  <span>{upcoming.secondary.label}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

