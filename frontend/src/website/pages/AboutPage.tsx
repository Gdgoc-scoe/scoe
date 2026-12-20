import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { CenteredPageHeader } from '../components/ui/PageHeaders'
import { SlideArt } from '../components/home/SlideArt'
import { events } from '../data/events'
import { chapter, links } from '../data/site'
import { cn } from '../lib/cn'
import type { ActivityKey } from '../data/site'

const GOOGLE = [
  ['G', '#4285f4'],
  ['o', '#ea4335'],
  ['o', '#fbbc05'],
  ['g', '#4285f4'],
  ['l', '#34a853'],
  ['e', '#ea4335'],
] as const

interface Milestone {
  tag: string
  tagTone: 'blue' | 'red' | 'yellow' | 'green'
  title: string
  body: string
  art: ActivityKey
  proposed?: boolean
}

const TONES = {
  blue: { chip: 'bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1f3354] dark:text-[#8ab4f8]', dot: '#4285f4' },
  red: { chip: 'bg-[#fce8e6] text-[#d93025] dark:bg-[#4a1f1c] dark:text-[#f28b82]', dot: '#ea4335' },
  yellow: { chip: 'bg-[#fef7e0] text-[#b06000] dark:bg-[#43360f] dark:text-[#fdd663]', dot: '#fbbc05' },
  green: { chip: 'bg-[#e6f4ea] text-[#188038] dark:bg-[#173d24] dark:text-[#81c995]', dot: '#34a853' },
}

const milestones: Milestone[] = [
  {
    tag: 'Foundation',
    tagTone: 'blue',
    title: `${chapter.batch} – Core Team`,
    body: 'Three organisers and 27 core members across four domains — Technical & Innovation, Events & Operations, Community & Growth, and Creative & Media — set out to build a strong, active and inclusive developer community at SCOE.',
    art: 'engage',
  },
  ...events.map<Milestone>((e) => ({
    tag: 'Proposed',
    tagTone: e.accent,
    title: `${e.dateLabel} – ${e.title}`,
    body: `${e.description} This date is on the chapter’s proposed calendar and is not yet confirmed.`,
    art: e.track,
    proposed: true,
  })),
]

export function AboutPage() {
  return (
    <div className="w-full">
      <CenteredPageHeader
        eyebrow="Our community journey"
        title={
          <>
            Journey with{' '}
            <span>
              {GOOGLE.map(([c, color], i) => (
                <span key={i} style={{ color }}>
                  {c}
                </span>
              ))}
            </span>{' '}
            <span className="text-[#1a73e8] dark:text-[#4c8df6]">Developer</span> <span className="text-[#188038] dark:text-[#34a853]">Groups</span>
          </>
        }
        subtitle={`Connecting curious minds, building technical products, and empowering student engineers at ${chapter.collegeFull}.`}
      />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        {/* Centre line */}
        <div className="absolute left-6 sm:left-1/2 top-0 bottom-0 w-px sm:-translate-x-1/2 bg-linear-to-b from-[#4285f4] via-[#fbbc05] to-[#34a853] opacity-70" aria-hidden="true" />

        <ol className="flex flex-col gap-14 sm:gap-24">
          {milestones.map((m, i) => {
            const flip = i % 2 === 1
            const tone = TONES[m.tagTone]
            return (
              <li key={m.title} className="relative grid sm:grid-cols-2 gap-6 sm:gap-16 items-center pl-10 sm:pl-0">
                <span
                  className="absolute left-6 sm:left-1/2 top-8 sm:top-1/2 -translate-x-1/2 sm:-translate-y-1/2 w-4 h-4 rounded-full border-[3px] border-white dark:border-[#0b0c0e] shadow-[0_0_0_1.5px_currentColor]"
                  style={{ backgroundColor: tone.dot, color: tone.dot }}
                  aria-hidden="true"
                />
                <div className={cn(flip ? 'reveal-right sm:order-2' : 'reveal-left', 'relative')}>
                  <div className="relative aspect-[16/11] rounded-[22px] overflow-hidden shadow-[0_14px_40px_rgba(32,33,36,0.12)] border border-neutral-200 dark:border-neutral-800">
                    <SlideArt kind={m.art} />
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-neutral-700">{String(i + 1).padStart(2, '0')}</span>
                    <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-md bg-black/55 text-[10px] font-medium text-white backdrop-blur-sm">Illustration</span>
                  </div>
                </div>
                <div className={cn(flip ? 'reveal-left sm:order-1 sm:text-right sm:items-end' : 'reveal-right', 'flex flex-col items-start')}>
                  <span className={cn('px-3 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wider', tone.chip)}>{m.tag}</span>
                  <h2 className="mt-3 text-2xl sm:text-[34px] font-bold tracking-tight text-neutral-950 dark:text-white leading-tight">{m.title}</h2>
                  <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-md">{m.body}</p>
                </div>
              </li>
            )
          })}
        </ol>

        <div className="reveal mt-20 sm:mt-28 relative z-10 rounded-3xl border-2 border-neutral-900 dark:border-neutral-600 bg-white dark:bg-neutral-900 p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-950 dark:text-white">Be part of what comes next.</h3>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400 max-w-lg">{chapter.tagline} Join the community to hear about every event first.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#f6bd38] border-2 border-neutral-950 text-neutral-950 text-sm font-bold">
              Join the community <ArrowRight className="w-4 h-4" />
            </a>
            <Link to="/events" className="btn-secondary inline-flex items-center gap-2 px-6 py-3 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white text-sm font-semibold">
              See the calendar
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
