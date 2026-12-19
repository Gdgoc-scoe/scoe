import { ArrowUpRight } from 'lucide-react'
import type { SocialLink } from '../../lib/types'
import { PLATFORM_STYLE, SocialIcon } from '../icons/SocialIcon'
import { cn } from '../../lib/cn'

interface Channel {
  name: string
  handle: string
  href: string
  platform: SocialLink['platform']
  line1: string
}

function Phone({ tilt }: { tilt: 'left' | 'right' }) {
  const rows = [
    { label: 'WA', bg: 'bg-[#25D366]', a: 'w-3/4 bg-neutral-200 dark:bg-neutral-700', b: 'w-1/2' },
    { label: 'in', bg: 'bg-[#0077b5]', a: 'w-2/3 bg-blue-100 dark:bg-[#1f3354]', b: 'w-1/3' },
    { label: 'IG', bg: 'bg-linear-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888]', a: 'w-4/5 bg-neutral-200 dark:bg-neutral-700', b: 'w-2/5' },
  ]
  return (
    <div className="hidden sm:flex items-center justify-center shrink-0" aria-hidden="true">
      <div
        className={cn(
          'relative w-28 sm:w-36 md:w-44 h-48 sm:h-60 md:h-72 bg-white dark:bg-neutral-900 rounded-[28px] sm:rounded-[36px] border-[2.5px] sm:border-[3px] border-neutral-900 dark:border-neutral-500 p-2 sm:p-2.5 shadow-[4px_8px_20px_rgba(0,0,0,0.08)] transition-transform duration-500 hover:rotate-0',
          tilt === 'left' ? '-rotate-12' : 'rotate-12',
        )}
      >
        <div className="w-8 sm:w-12 h-1 bg-neutral-300 dark:bg-neutral-600 rounded-full mx-auto mb-2" />
        <div className="w-full h-[calc(100%-1.2rem)] bg-neutral-50/80 dark:bg-neutral-800/60 rounded-[20px] sm:rounded-[26px] p-2 flex flex-col gap-2 overflow-hidden border border-neutral-200/60 dark:border-neutral-700">
          {rows.map((r) => (
            <div key={r.label} className="w-full bg-white dark:bg-neutral-900 rounded-xl p-1.5 border border-neutral-200/70 dark:border-neutral-700 shadow-xs flex items-center gap-2">
              <div className={cn('w-7 h-7 sm:w-9 sm:h-9 rounded-lg shrink-0 flex items-center justify-center text-white text-[10px] font-bold', r.bg)}>{r.label}</div>
              <div className="flex-1 flex flex-col gap-1">
                <div className={cn('h-2 rounded-full', r.a)} />
                <div className={cn('h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800', r.b)} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ChannelCard({ c }: { c: Channel }) {
  const st = PLATFORM_STYLE[c.platform]
  return (
    <a
      href={c.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'group w-[240px] sm:w-[270px] shrink-0 bg-white dark:bg-neutral-900/70 border border-neutral-200/90 dark:border-neutral-800 rounded-2xl p-3.5 sm:p-4 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between hover:-translate-y-1 select-none',
        st.hover,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className={cn('w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs transition-transform duration-300 group-hover:scale-110 text-white', st.bg)}>
            <SocialIcon platform={c.platform} className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="flex flex-col text-left">
            <span className="text-xs sm:text-[13px] font-bold text-neutral-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-[#8ab4f8] transition-colors leading-tight">{c.name}</span>
            <span className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 font-medium">{c.handle}</span>
          </div>
        </div>
        <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-neutral-700 dark:group-hover:text-neutral-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
      </div>
      <p className="mt-2.5 text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 text-left line-clamp-1">{c.line1}</p>
    </a>
  )
}

export function SocialSection({ links }: { links: SocialLink[] }) {
  if (!links.length) return null
  const channels: Channel[] = links.map((l) => ({
    name: 'GDGoC SCOE',
    handle: l.handle,
    href: l.url,
    platform: l.platform,
    line1: l.description || `Follow us on ${PLATFORM_STYLE[l.platform].label}.`,
  }))
  // Enough copies to overflow wide screens; doubled for the seamless -50% marquee loop.
  const reps = Math.max(2, Math.ceil(8 / channels.length))
  const rowA = Array.from({ length: reps }, () => channels).flat()
  const rowB = Array.from({ length: reps }, () => [...channels.slice(1), channels[0]!]).flat()
  return (
    <section id="social" className="reveal w-full bg-white dark:bg-[#0b0c0e] py-10 sm:py-14 select-none overflow-hidden border-t border-neutral-100 dark:border-neutral-800 scroll-mt-4">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 md:gap-8 mb-8 sm:mb-10">
        <Phone tilt="left" />
        <div className="flex-1 text-center max-w-xl mx-auto">
          <h2 className="section-heading-accent text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight font-google leading-tight text-neutral-900 dark:text-white">
            You can follow us on <span className="text-[#1a73e8] dark:text-[#8ab4f8]">social media</span>
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Stay connected with GDGoC SCOE! Join the community for event announcements, resources and everything happening in the chapter — it’s the fastest way to hear about what’s next.
          </p>
        </div>
        <Phone tilt="right" />
      </div>
      <div className="w-full flex flex-col gap-3 overflow-hidden py-1">
        <div className="flex overflow-hidden mask-horizontal">
          <div className="animate-marquee gap-3 sm:gap-4 shrink-0 pr-3 sm:pr-4">
            {[...rowA, ...rowA].map((c, i) => (
              <ChannelCard key={i} c={c} />
            ))}
          </div>
        </div>
        <div className="flex overflow-hidden mask-horizontal">
          <div className="animate-marquee-reverse gap-3 sm:gap-4 shrink-0 pr-3 sm:pr-4">
            {[...rowB, ...rowB].map((c, i) => (
              <ChannelCard key={i} c={c} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
