import { Award, Code2, GraduationCap, Trophy } from 'lucide-react'
import { CenteredPageHeader, EmptyState } from '../components/ui/PageHeaders'
import { links } from '../data/site'

const ACH = [
  ['A', '#4285f4'],
  ['c', '#ea4335'],
  ['h', '#fbbc05'],
  ['i', '#4285f4'],
  ['e', '#34a853'],
  ['v', '#ea4335'],
  ['e', '#4285f4'],
  ['m', '#ea4335'],
  ['e', '#fbbc05'],
  ['n', '#4285f4'],
  ['t', '#34a853'],
  ['s', '#ea4335'],
] as const

const KINDS = [
  { Icon: Trophy, title: 'Hackathons', body: 'Podium finishes and finalist runs at national and regional hackathons.', color: '#fbbc05', tint: '#fef7e0' },
  { Icon: Code2, title: 'Open source', body: 'Merged contributions, maintainership and programs like GSoC.', color: '#34a853', tint: '#e6f4ea' },
  { Icon: Award, title: 'Certifications', body: 'Google Cloud, Android and career certificates earned by members.', color: '#4285f4', tint: '#e8f0fe' },
  { Icon: GraduationCap, title: 'Research & talks', body: 'Papers, conference talks and speaking sessions by students.', color: '#ea4335', tint: '#fce8e6' },
]

export function AchievementsPage() {
  return (
    <div className="w-full">
      <CenteredPageHeader
        eyebrow="Chapter honours & awards"
        title={
          <>
            Student{' '}
            {ACH.map(([c, color], i) => (
              <span key={i} style={{ color }}>
                {c}
              </span>
            ))}
          </>
        }
        subtitle="Celebrating hackathon wins, open-source work, certifications and academic milestones by GDGoC SCOE community members."
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="reveal">
          <EmptyState
            title="No achievements published yet"
            action={
              <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#f6bd38] border-2 border-neutral-950 text-neutral-950 text-[13px] font-bold">
                Tell us about a win
              </a>
            }
          >
            The chapter’s first wins will be featured here. Won something as a team or on your own? Share it in the community and the team will verify it before it’s published.
          </EmptyState>
        </div>
        <h2 className="reveal mt-14 text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">What we’ll celebrate</h2>
        <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {KINDS.map((k, i) => (
            <div key={k.title} className={`reveal stagger-${i + 1} rounded-2xl sm:rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 p-5`}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center dark:!bg-neutral-800" style={{ backgroundColor: k.tint, color: k.color }}>
                <k.Icon className="w-5 h-5" />
              </div>
              <h3 className="mt-3 font-bold text-neutral-950 dark:text-white">{k.title}</h3>
              <p className="mt-1 text-[13px] text-neutral-600 dark:text-neutral-400 leading-relaxed">{k.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
