import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { CenteredPageHeader } from '../components/ui/PageHeaders'
import { SlideArt } from '../components/home/SlideArt'
import { MemberCard } from '../components/ui/MemberCard'
import { MemberModal } from '../components/ui/MemberModal'
import { useEvents, useSite } from '../lib/queries'
import { mediaUrl } from '../lib/api'
import { chapter, mission } from '../data/site'
import { domains, members, organizers, type Member } from '../data/team'
import { fmtDate, titleCase } from '../lib/format'
import type { ActivityKey } from '../data/site'
import { cn } from '../lib/cn'

const GOOGLE = [
  ['G', '#4285f4'],
  ['o', '#ea4335'],
  ['o', '#fbbc05'],
  ['g', '#4285f4'],
  ['l', '#34a853'],
  ['e', '#ea4335'],
] as const

const TONES = [
  { chip: 'bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1f3354] dark:text-[#8ab4f8]', dot: '#4285f4' },
  { chip: 'bg-[#fce8e6] text-[#d93025] dark:bg-[#4a1f1c] dark:text-[#f28b82]', dot: '#ea4335' },
  { chip: 'bg-[#fef7e0] text-[#b06000] dark:bg-[#43360f] dark:text-[#fdd663]', dot: '#fbbc05' },
  { chip: 'bg-[#e6f4ea] text-[#188038] dark:bg-[#173d24] dark:text-[#81c995]', dot: '#34a853' },
]
const ARTS: ActivityKey[] = ['lead', 'learn', 'build', 'connect']

export function AboutPage() {
  const [open, setOpen] = useState<Member | null>(null)
  const ev = useEvents({})
  const site = useSite()
  const whatsapp = site.data?.social.find((s) => s.platform === 'whatsapp')?.url
  const timeline = [...(ev.data ?? [])].sort((a, b) => a.starts_at.localeCompare(b.starts_at))

  return (
    <div className="w-full">
      <CenteredPageHeader
        eyebrow="About the chapter"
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
        subtitle={chapter.intro}
      />

      {/* Vision & pillars */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
        <div className="reveal rounded-[28px] border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-6 sm:p-10">
          <p className="text-[11px] font-bold uppercase tracking-wider text-accent">Our vision</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-snug">{chapter.vision}</p>
          <p className="mt-2 text-sm text-ink-2">{chapter.tagline}</p>
          <ol className="mt-6 grid sm:grid-cols-2 gap-3">
            {mission.map((m, i) => {
              const [head, ...rest] = m.split(' — ')
              return (
                <li key={m} className="flex gap-3 rounded-2xl border border-line p-4">
                  <span className="w-8 h-8 rounded-full text-white text-sm font-black flex items-center justify-center shrink-0" style={{ backgroundColor: ['#ea4335', '#fbbc05', '#34a853', '#4285f4', '#94a3b8'][i] }}>{i + 1}</span>
                  <span className="text-sm text-ink-2 leading-relaxed">{rest.length ? <><b className="text-ink">{head}</b> — {rest.join(' — ')}</> : m}</span>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {/* Organising team */}
      <section id="team" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 scroll-mt-4">
        <div className="text-center mb-8">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-3">{chapter.batch} core team</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-ink">The organising team</h2>
          <p className="mt-2 text-sm text-ink-2 max-w-xl mx-auto">Three organisers and four domain teams run the chapter — {members.length} profiles listed so far, more as they’re confirmed.</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 sm:gap-4 max-w-4xl mx-auto">
          {organizers.map((m) => (
            <MemberCard key={m.name} member={m} onOpen={setOpen} size="md" />
          ))}
        </div>
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {domains
            .filter((d) => d.key !== 'organizers')
            .map((d) => {
              const lead = members.find((m) => m.domain === d.key && m.isLead)
              const list = members.filter((m) => m.domain === d.key)
              return (
                <div key={d.key} className="rounded-2xl border border-line bg-surface p-4 border-t-[3px]" style={{ borderTopColor: d.color }}>
                  <p className="text-sm font-bold text-ink">{d.name}</p>
                  <p className="mt-1 text-xs text-ink-3">{d.tagline}</p>
                  <p className="mt-3 text-xs text-ink-2">{d.size} members{lead ? ` · Led by ${lead.name}` : ''}</p>
                  {list.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-1">
                      {list.map((m) => (
                        <li key={m.name}>
                          <button type="button" onClick={() => setOpen(m)} className="px-2 py-0.5 rounded-full bg-surface-2 border border-line text-[11px] font-semibold text-ink-2 hover:text-ink cursor-pointer">
                            {m.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
        </div>
      </section>

      {/* Journey timeline (from the events database) */}
      {timeline.length > 0 && (
        <section className="relative max-w-5xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
          <h2 className="text-center text-3xl sm:text-4xl font-black tracking-tight text-ink mb-12">On the calendar</h2>
          <div className="absolute left-6 sm:left-1/2 top-28 bottom-16 w-px sm:-translate-x-1/2 bg-linear-to-b from-[#4285f4] via-[#fbbc05] to-[#34a853] opacity-70" aria-hidden="true" />
          <ol className="flex flex-col gap-14 sm:gap-20">
            {timeline.map((e, i) => {
              const flip = i % 2 === 1
              const tone = TONES[i % TONES.length]!
              return (
                <li key={e.id} className="relative grid sm:grid-cols-2 gap-6 sm:gap-16 items-center pl-10 sm:pl-0">
                  <span className="absolute left-6 sm:left-1/2 top-8 sm:top-1/2 -translate-x-1/2 sm:-translate-y-1/2 w-4 h-4 rounded-full border-[3px] border-white dark:border-[#0b0c0e] shadow-[0_0_0_1.5px_currentColor]" style={{ backgroundColor: tone.dot, color: tone.dot }} aria-hidden="true" />
                  <div className={cn(flip ? 'reveal-right sm:order-2' : 'reveal-left', 'relative')}>
                    <Link to={`/events/${e.slug}`} className="block relative aspect-[16/11] rounded-[22px] overflow-hidden shadow-[0_14px_40px_rgba(32,33,36,0.12)] border border-line">
                      {e.banner_url ? <img src={mediaUrl(e.banner_url)!} alt="" className="w-full h-full object-cover" loading="lazy" /> : <SlideArt kind={ARTS[i % ARTS.length]!} />}
                      <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-bold text-neutral-700">{String(i + 1).padStart(2, '0')}</span>
                    </Link>
                  </div>
                  <div className={cn(flip ? 'reveal-left sm:order-1 sm:text-right sm:items-end' : 'reveal-right', 'flex flex-col items-start')}>
                    <span className={cn('px-3 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wider', tone.chip)}>{e.is_tentative ? 'Proposed' : titleCase(e.category)}</span>
                    <h3 className="mt-3 text-2xl sm:text-[32px] font-bold tracking-tight text-ink leading-tight">{fmtDate(e.starts_at)} – {e.title}</h3>
                    <p className="mt-3 text-sm text-ink-2 leading-relaxed max-w-md">{e.summary}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-20">
        <div className="reveal rounded-3xl border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-ink">Be part of what comes next.</h3>
            <p className="mt-2 text-sm text-ink-2 max-w-lg">{chapter.tagline} Join the community to hear about every event first.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#f6bd38] border-2 border-neutral-950 text-neutral-950 text-sm font-bold">
                Join the community <ArrowRight className="w-4 h-4" />
              </a>
            )}
            <Link to="/events" className="btn-secondary inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-2 text-ink text-sm font-semibold">
              See events
            </Link>
          </div>
        </div>
      </div>
      <MemberModal member={open} onClose={() => setOpen(null)} />
    </div>
  )
}
