import { Fragment } from 'react'
import type { Stat } from '../../lib/types'

function Sparkle() {
  return (
    <span className="select-none px-4 sm:px-6 md:px-7 shrink-0" aria-hidden="true">
      <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-neutral-800 dark:fill-neutral-400" viewBox="0 0 24 24">
        <path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z" />
      </svg>
    </span>
  )
}

/**
 * Section 3 — infinite statistics ticker. Figures are admin-managed (Admin → Content → Stats);
 * with none configured the section is omitted rather than showing made-up numbers.
 */
export function StatsTicker({ stats }: { stats: Stat[] }) {
  if (!stats.length) return null
  // Repeat so one copy is always wider than the screen; the -50% loop on two copies is seamless.
  const reps = Math.max(2, Math.ceil(8 / stats.length))
  const one = Array.from({ length: reps }, () => stats).flat()
  const loop = [...one, ...one]
  return (
    <section aria-label="Community in numbers" className="w-full">
      <h2 className="sr-only">Community in numbers</h2>
      <ul className="sr-only">
        {stats.map((s) => (
          <li key={s.id}>
            {s.value} {s.label}
          </li>
        ))}
      </ul>
      <div className="w-full border-y border-neutral-100 dark:border-neutral-800/80 bg-neutral-50/60 dark:bg-neutral-900/50 backdrop-blur-xs py-3 sm:py-3.5 overflow-hidden" aria-hidden="true">
        <div className="mask-horizontal w-full overflow-hidden">
          <div className="animate-marquee items-center whitespace-nowrap will-change-transform">
            {loop.map((s, i) => (
              <Fragment key={i}>
                <div className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm md:text-[15px] font-medium tracking-tight text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors shrink-0">
                  <span className="font-bold text-neutral-900 dark:text-white text-sm sm:text-base md:text-[17px] tracking-tight">{s.value}</span>
                  <span>{s.label}</span>
                </div>
                <Sparkle />
              </Fragment>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
