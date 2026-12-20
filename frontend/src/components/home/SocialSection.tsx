import { ArrowUpRight } from 'lucide-react'
import type { Platform, SocialLink } from '../../lib/types'
import { PLATFORM_STYLE, SocialIcon } from '../icons/SocialIcon'
import './SocialSection.css'

/*
 * "Stay connected" — layout and styling from Mansi's design (orbit diagram + two tilted
 * scrolling bands). Data comes from the admin-managed social links, so nothing here is
 * hard-coded: the first four links sit on the orbit, every link appears in the bands.
 */

const BRAND: Record<Platform, string> = {
  whatsapp: '#25a85b',
  linkedin: '#1685ba',
  instagram: '#dc4978',
  discord: '#6975ed',
  github: 'currentColor',
  x: 'currentColor',
  youtube: '#ff0000',
  email: '#1a73e8',
}

// Orbit slots (percent of the diagram box): top-left, top-right, bottom-left, bottom-right.
const SLOTS = [
  { x: 18, y: 20 },
  { x: 82, y: 20 },
  { x: 18, y: 78 },
  { x: 82, y: 78 },
]

function SocialTrack({ links, reverse = false }: { links: SocialLink[]; reverse?: boolean }) {
  const ordered = reverse ? [...links].reverse() : links
  // Enough copies to overflow wide screens; the motion strip is doubled for a seamless loop.
  const repeat = Math.max(3, Math.ceil(12 / links.length))
  return (
    <div className={reverse ? 'social-track social-track-up' : 'social-track social-track-down'}>
      <div className="social-track-motion">
        {[0, 1].map((half) => (
          <div className="social-track-half" key={half} aria-hidden={half > 0 || reverse ? true : undefined}>
            {Array.from({ length: repeat }).flatMap((_, r) =>
              ordered.map((l) => (
                <a
                  key={`${r}-${l.id}`}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={half > 0 || reverse || r > 0 ? -1 : undefined}
                  aria-hidden={r > 0 ? true : undefined}
                  className="social-track-link"
                >
                  <SocialIcon platform={l.platform} className="h-4 w-4 shrink-0" style={{ color: BRAND[l.platform] }} />
                  <span>{l.handle}</span>
                </a>
              )),
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export function SocialSection({ links }: { links: SocialLink[] }) {
  if (!links.length) return null
  const orbit = links.slice(0, 4)
  return (
    <section
      id="social"
      className="social-community reveal relative w-full overflow-hidden scroll-mt-4 border-t border-neutral-200 dark:border-neutral-800 pt-12 pb-4 sm:pt-16 sm:pb-6 select-none"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 sm:px-8 md:grid-cols-[1fr_1fr] lg:gap-16">
        <div className="max-w-lg">
          <p className="social-eyebrow text-xs font-bold uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">Community channels</p>
          <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight font-google text-neutral-950 dark:text-white">
            Stay connected with GDGoC SCOE
          </h2>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
            Find event announcements, share ideas and connect with fellow students across our social channels.
          </p>
        </div>
        <div className="relative mx-auto w-full max-w-[500px] aspect-[8/5]">
          <svg viewBox="0 0 480 300" className="absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
            <g stroke="currentColor" className="social-orbit-lines text-neutral-300 dark:text-neutral-700" strokeWidth="1.3">
              <ellipse cx="240" cy="150" rx="163" ry="92" transform="rotate(-18 240 150)" />
              <ellipse cx="240" cy="150" rx="163" ry="92" transform="rotate(18 240 150)" />
              <circle cx="240" cy="150" r="68" strokeDasharray="3 6" />
              <path d="M86 60 240 150 394 60 M86 234 240 150 394 234" />
            </g>
            <circle cx="240" cy="150" r="51" className="fill-white dark:fill-neutral-900" />
            <g strokeWidth="4" strokeLinecap="round" transform="rotate(-88 240 150)">
              {['#4285f4', '#ea4335', '#fbbc05', '#34a853'].map((color, i) => (
                <circle key={color} cx="240" cy="150" r="49" stroke={color} strokeDasharray="67 241" transform={`rotate(${i * 90} 240 150)`} />
              ))}
            </g>
            <g className="fill-neutral-900 dark:fill-white" textAnchor="middle" fontWeight="800">
              <text x="240" y="148" fontSize="17">GDGoC</text>
              <text x="240" y="166" fontSize="14">SCOE</text>
            </g>
          </svg>
          {orbit.map((l, i) => {
            const label = PLATFORM_STYLE[l.platform].label
            return (
              <a
                key={l.id}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${label} — ${l.handle}`}
                className="group absolute flex flex-col items-center gap-1.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{ left: `${SLOTS[i].x}%`, top: `${SLOTS[i].y}%`, transform: 'translate(-50%, -23px)' }}
              >
                <span
                  className="grid h-[46px] w-[46px] place-items-center rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-sm transition-transform group-hover:scale-110 text-neutral-900 dark:text-white"
                  style={{ color: BRAND[l.platform] === 'currentColor' ? undefined : BRAND[l.platform] }}
                >
                  <SocialIcon platform={l.platform} className="h-5 w-5" />
                </span>
                <span className="flex items-center gap-0.5 text-xs font-bold text-neutral-700 dark:text-neutral-200">
                  {label} <ArrowUpRight size={11} aria-hidden="true" />
                </span>
              </a>
            )
          })}
        </div>
      </div>
      <div className="social-tracks">
        <SocialTrack links={links} />
        <SocialTrack links={links} reverse />
      </div>
    </section>
  )
}
