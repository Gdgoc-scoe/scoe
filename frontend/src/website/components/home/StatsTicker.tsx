import { Fragment } from 'react'
import { stats } from '../../data/site'

function Sparkle() {
  return (
    <span className="select-none px-4 sm:px-6 md:px-7 shrink-0" aria-hidden="true">
      <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-neutral-800 dark:fill-neutral-400" viewBox="0 0 24 24">
        <path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z" />
      </svg>
    </span>
  )
}

/** Infinite stats ticker under the hero (content duplicated so the -50% loop is seamless). */
export function StatsTicker() {
  const loop = [...stats, ...stats, ...stats, ...stats]
  return (
    <div className="hero-entrance-ticker mt-10 sm:mt-16 relative z-10 -mx-4 sm:-mx-6 lg:-mx-8 w-[calc(100%+2rem)] sm:w-[calc(100%+3rem)] lg:w-[calc(100%+4rem)]">
      <div className="w-full border-y border-neutral-100 dark:border-neutral-800/80 bg-neutral-50/60 dark:bg-neutral-900/50 backdrop-blur-xs py-3 sm:py-3.5 overflow-hidden">
        <div className="mask-horizontal w-full overflow-hidden">
          <div className="animate-marquee items-center whitespace-nowrap will-change-transform" aria-label="Chapter facts">
            {loop.map((s, i) => (
              <Fragment key={i}>
                <div className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm md:text-[15px] font-medium tracking-tight text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors shrink-0" aria-hidden={i >= stats.length}>
                  <span className="font-bold text-neutral-900 dark:text-white text-sm sm:text-base md:text-[17px] tracking-tight">{s.value}</span>
                  <span>{s.label}</span>
                </div>
                <Sparkle />
              </Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
