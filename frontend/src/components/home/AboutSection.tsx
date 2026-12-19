import { useNavigate } from 'react-router-dom'
import { BookOpen, CodeXml, Rocket, Users } from 'lucide-react'
import { activities, chapter, mission } from '../../data/site'
import { cn } from '../../lib/cn'

function Brace({ side }: { side: 'left' | 'right' }) {
  return (
    <div className="shrink-0 select-none" aria-hidden="true">
      <svg className="w-7 h-20 sm:w-16 sm:h-40 md:w-20 md:h-44" viewBox="0 0 50 140" fill="none">
        <path
          d={
            side === 'left'
              ? 'M 40 10 C 25 10, 20 25, 20 50 C 20 62, 12 70, 4 70 C 12 70, 20 78, 20 90 C 20 115, 25 130, 40 130'
              : 'M 10 10 C 25 10, 30 25, 30 50 C 30 62, 38 70, 46 70 C 38 70, 30 78, 30 90 C 30 115, 25 130, 10 130'
          }
          strokeWidth="5"
          fill="#fde047"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-[#111111] dark:stroke-neutral-200"
        />
      </svg>
    </div>
  )
}

const BUILD = [
  ['b', '#4285f4'],
  ['u', '#ea4335'],
  ['i', '#fbbc05'],
  ['l', '#4285f4'],
  ['d', '#34a853'],
] as const

const CARD_STYLE = {
  learn: {
    Icon: BookOpen,
    chip: 'bg-[#e8f0fe] text-[#1a73e8] border-[#d2e3fc] dark:bg-[#1f3354] dark:text-[#8ab4f8] dark:border-[#294a7a]',
    dot: 'bg-[#4285f4]',
    hover: 'hover:border-[#4285f4]/60 hover:shadow-[0_12px_28px_-8px_rgba(66,133,244,0.18)]',
  },
  build: {
    Icon: CodeXml,
    chip: 'bg-[#e6f4ea] text-[#188038] border-[#ceead6] dark:bg-[#173d24] dark:text-[#81c995] dark:border-[#24553a]',
    dot: 'bg-[#34a853]',
    hover: 'hover:border-[#34a853]/60 hover:shadow-[0_12px_28px_-8px_rgba(52,168,83,0.18)]',
  },
  connect: {
    Icon: Users,
    chip: 'bg-[#fef7e0] text-[#b06000] border-[#feefc3] dark:bg-[#43360f] dark:text-[#fdd663] dark:border-[#5c4a14]',
    dot: 'bg-[#fbbc04]',
    hover: 'hover:border-[#fbbc04]/70 hover:shadow-[0_12px_28px_-8px_rgba(251,188,4,0.22)]',
  },
  lead: {
    Icon: Rocket,
    chip: 'bg-[#fce8e6] text-[#d93025] border-[#fad2cf] dark:bg-[#4a1f1c] dark:text-[#f28b82] dark:border-[#6b2b26]',
    dot: 'bg-[#ea4335]',
    hover: 'hover:border-[#ea4335]/60 hover:shadow-[0_12px_28px_-8px_rgba(234,67,53,0.18)]',
  },
} as const

const MISSION_COLORS = ['#ea4335', '#fbbc05', '#34a853', '#4285f4', '#94a3b8']

function Pills({ size = 'lg' }: { size?: 'lg' | 'sm' }) {
  const bar = size === 'lg' ? 'w-7 sm:w-10 h-3.5 sm:h-5 shadow-sm' : 'w-5 h-2.5'
  const gap = size === 'lg' ? 'gap-1 sm:gap-1.5' : 'gap-0.5'
  return (
    <div className={cn('flex items-center', size === 'lg' ? 'gap-1.5 sm:gap-2' : 'gap-1 scale-75')}>
      <div className={cn('flex flex-col items-end -rotate-12', gap)}>
        <div className={cn(bar, 'rounded-full bg-[#ea4335]')} />
        <div className={cn(bar, 'rounded-full bg-[#4285f4]')} />
      </div>
      <div className={cn('flex flex-col items-start rotate-12', gap)}>
        <div className={cn(bar, 'rounded-full bg-[#34a853]')} />
        <div className={cn(bar, 'rounded-full bg-[#fbbc05]')} />
      </div>
    </div>
  )
}

export function AboutSection() {
  const navigate = useNavigate()
  return (
    <section id="about" className="reveal w-full py-12 sm:py-20 space-y-16 sm:space-y-24 select-none">
      {/* Statement with curly braces */}
      <div className="reveal w-full px-4 sm:px-6 lg:px-10 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-16">
        <div className="flex-1 flex items-center gap-2 sm:gap-6 w-full">
          <Brace side="left" />
          <h2 className="text-xl sm:text-3xl md:text-4xl lg:text-[2.4rem] font-extrabold text-neutral-900 dark:text-white leading-snug">
            Here, we don't just learn <span className="whitespace-nowrap">technology—we</span>{' '}
            <span className="inline-block font-black">
              {BUILD.map(([c, color], i) => (
                <span key={i} style={{ color }}>
                  {c}
                </span>
              ))}
            </span>{' '}
            with it.
          </h2>
          <Brace side="right" />
        </div>
        <div className="w-full lg:w-[360px] xl:w-[420px] shrink-0 flex flex-col items-start lg:pl-6 space-y-4">
          <p className="text-sm sm:text-base text-neutral-700 dark:text-neutral-300 leading-relaxed font-medium">
            Learn new skills, build real projects, and grow alongside passionate developers at {chapter.collegeFull}. {chapter.tagline}
          </p>
          <button
            type="button"
            onClick={() => navigate('/about')}
            className="inline-flex items-center justify-center px-7 py-2.5 rounded-full bg-[#f6bd38] border-2 border-neutral-950 text-neutral-950 text-xs sm:text-sm font-bold shadow-[0_2px_8px_rgba(246,189,56,0.3)] hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            Learn more
          </button>
        </div>
      </div>

      {/* What we do */}
      <div id="what-we-do" className="w-full px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16">
        <div className="mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 text-xs font-bold text-neutral-700 dark:text-neutral-300 tracking-wide uppercase mb-2.5 shadow-2xs">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#4285f4] animate-pulse" />
              <span className="w-2 h-2 rounded-full bg-[#ea4335]" />
              <span className="w-2 h-2 rounded-full bg-[#fbbc04]" />
              <span className="w-2 h-2 rounded-full bg-[#34a853]" />
            </span>
            What we do
          </div>
          <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900 dark:text-white">Building a stronger developer culture</h3>
        </div>
        <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4 w-full">
          {activities.map((a, i) => {
            const s = CARD_STYLE[a.key]
            return (
              <article
                key={a.key}
                tabIndex={0}
                onClick={() => navigate('/events')}
                onKeyDown={(e) => e.key === 'Enter' && navigate('/events')}
                className={cn(
                  `reveal stagger-${i + 1} group relative flex flex-col rounded-2xl sm:rounded-3xl border border-neutral-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 p-4 sm:p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-all duration-300 hover:-translate-y-1.5 cursor-pointer active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-[#4285f4]`,
                  s.hover,
                )}
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold tracking-wide border shadow-2xs', s.chip)}>
                    <span className={cn('w-1.5 h-1.5 rounded-full', s.dot)} />
                    {a.name}
                  </div>
                  <div className={cn('p-2 rounded-xl transition-transform duration-200 group-hover:scale-110 shadow-xs', s.chip, 'border-0')}>
                    <s.Icon className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-xs sm:text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-400 group-hover:text-neutral-800 dark:group-hover:text-neutral-200 transition-colors">
                  {a.description}
                </p>
              </article>
            )
          })}
        </div>
      </div>

      {/* Vision band */}
      <div id="vision" className="reveal-scale w-full border-t border-b border-black dark:border-neutral-700 bg-white dark:bg-[#0b0c0e] py-6 md:py-0 select-none overflow-hidden">
        <div className="w-full md:h-[220px] lg:h-[250px] flex flex-col md:flex-row items-center justify-center md:justify-between relative px-4 sm:px-6 lg:px-8 gap-4 md:gap-0">
          <div className="md:hidden inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-black dark:border-neutral-600 bg-neutral-50 dark:bg-neutral-900 shadow-xs">
            <Pills size="sm" />
            <span className="text-sm font-bold text-neutral-900 dark:text-white tracking-tight uppercase">Vision</span>
          </div>
          <div className="hidden md:flex h-full aspect-square rounded-full border border-black dark:border-neutral-600 bg-white dark:bg-[#0b0c0e] items-center justify-center shrink-0">
            <Pills />
          </div>
          <div className="flex-1 px-2 sm:px-6 md:px-8 lg:px-14 flex flex-col items-center justify-center text-center gap-2">
            <p className="text-sm sm:text-base md:text-lg lg:text-[22px] text-neutral-900 dark:text-white leading-snug font-bold max-w-3xl tracking-tight">{chapter.vision}</p>
            <p className="text-xs sm:text-sm md:text-base text-neutral-700 dark:text-neutral-300 leading-relaxed max-w-3xl">
              A home for every SCOE student who wants to learn, build and connect with Google technologies — open to every branch and every year, and free for every attendee.
            </p>
          </div>
          <div className="hidden md:flex h-full aspect-square rounded-full border border-black dark:border-neutral-600 bg-white dark:bg-[#0b0c0e] items-center justify-center shrink-0">
            <span className="text-xl md:text-2xl lg:text-3xl font-bold text-neutral-900 dark:text-white tracking-tight">Vision</span>
          </div>
        </div>
      </div>

      {/* Mission */}
      <div id="mission" className="w-full px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start justify-between gap-6 md:gap-10 lg:gap-14 pt-2">
        <div className="reveal-left w-full md:w-auto md:min-w-[220px] lg:min-w-[260px] shrink-0">
          <h3 className="section-heading-accent text-3xl sm:text-4xl font-black text-neutral-950 dark:text-white tracking-tight">Mission</h3>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400 font-semibold tracking-wide">This chapter aims to be:</p>
        </div>
        <ol className="flex-1 w-full flex flex-col gap-3.5">
          {mission.map((m, i) => {
            const [head, ...rest] = m.split(' — ')
            return (
              <li
                key={i}
                className={`reveal stagger-${i + 1} w-full border-2 border-neutral-900 dark:border-neutral-600 rounded-2xl sm:rounded-full py-2.5 px-3.5 sm:px-4 flex items-center gap-3.5 sm:gap-4 bg-white dark:bg-neutral-900/60 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5`}
              >
                <div
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full text-white font-extrabold text-sm sm:text-base flex items-center justify-center shrink-0 shadow-sm transition-transform duration-300 hover:scale-110"
                  style={{ backgroundColor: MISSION_COLORS[i] }}
                >
                  {i + 1}
                </div>
                <p className="text-xs sm:text-sm md:text-base text-neutral-800 dark:text-neutral-200 font-medium pr-4 leading-snug">
                  {rest.length ? (
                    <>
                      <span className="font-bold">{head}</span> — {rest.join(' — ')}
                    </>
                  ) : (
                    m
                  )}
                </p>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
