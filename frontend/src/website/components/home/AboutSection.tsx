import { useNavigate } from 'react-router-dom'
import { BookOpen, CodeXml, Eye, MessagesSquare, Users } from 'lucide-react'
import { activities, chapter, mission } from '../../data/site'
import { cn } from '../../lib/cn'
import './MissionSection.css'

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
  engage: {
    Icon: MessagesSquare,
    chip: 'bg-[#fce8e6] text-[#d93025] border-[#fad2cf] dark:bg-[#4a1f1c] dark:text-[#f28b82] dark:border-[#6b2b26]',
    dot: 'bg-[#ea4335]',
    hover: 'hover:border-[#ea4335]/60 hover:shadow-[0_12px_28px_-8px_rgba(234,67,53,0.18)]',
  },
} as const

const MISSION_COLORS = ['#ea4335', '#fbbc05', '#34a853', '#4285f4', '#94a3b8']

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

      {/* Vision */}
      <div id="vision" className="reveal-scale w-full px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/60 px-6 py-7 sm:px-9 sm:py-9">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 flex">
            <span className="flex-1 bg-[#4285f4]" />
            <span className="flex-1 bg-[#ea4335]" />
            <span className="flex-1 bg-[#fbbc05]" />
            <span className="flex-1 bg-[#34a853]" />
          </div>
          <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-10">
            <div className="inline-flex self-start md:self-center items-center gap-2 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-1.5 shrink-0">
              <Eye size={17} strokeWidth={2} className="text-[#1a73e8] dark:text-[#8ab4f8]" aria-hidden="true" />
              <span className="text-sm font-bold text-neutral-800 dark:text-neutral-100">Vision</span>
            </div>
            <div className="max-w-3xl">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight leading-snug text-neutral-950 dark:text-white">{chapter.vision}</h3>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
                A home for every SCOE student who wants to learn, build and connect with Google technologies — open to every branch and every year, and free for every attendee.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mission */}
      <div id="mission" className="mission-section w-full px-4 sm:px-6 lg:px-8 grid gap-6 md:grid-cols-[minmax(150px,1fr)_minmax(0,3fr)] lg:gap-12">
        <div className="mission-intro reveal-left">
          <h3 className="section-heading-accent text-3xl sm:text-4xl font-black text-neutral-950 dark:text-white tracking-tight">Mission</h3>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">This chapter aims to be:</p>
          <div className="mission-mark" aria-hidden="true"><span /><span /><span /><span /><span /></div>
        </div>
        <ol className="mission-list">
          {mission.map((m, i) => {
            const [head, ...rest] = m.split(' — ')
            const color = MISSION_COLORS[i] ?? '#94a3b8'
            return (
              <li
                key={i}
                className="mission-row grid grid-cols-[3rem_minmax(0,1fr)] lg:grid-cols-[3rem_8rem_minmax(0,1fr)] gap-x-3 gap-y-1 items-baseline py-5 sm:py-6"
              >
                <span aria-hidden="true" className="mission-number text-xl sm:text-2xl font-bold tabular-nums" style={{ color }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p className="text-lg sm:text-xl font-bold text-neutral-950 dark:text-white tracking-tight">
                  {rest.length ? head : 'Free events'}
                </p>
                <p className="col-start-2 lg:col-start-auto text-sm sm:text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {rest.length ? rest.join(' — ') : m}
                </p>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
