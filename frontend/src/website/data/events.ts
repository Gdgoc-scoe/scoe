import type { ActivityKey } from './site'

/**
 * Proposed 90-day calendar from the 2026–27 playbook (p19), marked there as
 * "PROPOSED · NOT YET CONFIRMED". Keep `status: 'proposed'` until the organisers confirm a date.
 */
export interface ChapterEvent {
  id: string
  title: string
  category: 'Kickoff' | 'Workshop' | 'Buildathon' | 'Dev Conference' | 'Showcase'
  track: ActivityKey
  dateIso: string
  dateLabel: string
  status: 'proposed' | 'confirmed' | 'past'
  description: string
  format: string
  accent: 'blue' | 'green' | 'yellow' | 'red'
}

export const events: ChapterEvent[] = [
  {
    id: 'kickoff-2026',
    title: 'Chapter Kickoff 2026–27',
    category: 'Kickoff',
    track: 'engage',
    dateIso: '2026-11-28',
    dateLabel: '28 Nov 2026',
    status: 'proposed',
    description: 'Opening session for the 2026–27 chapter year — meet the team and see what’s planned.',
    format: 'Community meet',
    accent: 'blue',
  },
  {
    id: 'workshop-2027',
    title: 'Hands-on Workshop',
    category: 'Workshop',
    track: 'learn',
    dateIso: '2027-02-20',
    dateLabel: '20 Feb 2027',
    status: 'proposed',
    description: 'A practical, build-along workshop on Google technologies. Topic to be announced.',
    format: 'Hands-on lab',
    accent: 'green',
  },
  {
    id: 'buildathon-2027',
    title: 'Buildathon',
    category: 'Buildathon',
    track: 'build',
    dateIso: '2027-05-22',
    dateLabel: '22 May 2027',
    status: 'proposed',
    description: 'Teams turn ideas into working prototypes and demo them at the end of the day.',
    format: 'Build sprint',
    accent: 'yellow',
  },
  {
    id: 'devcon-2027',
    title: 'Developer Conference',
    category: 'Dev Conference',
    track: 'connect',
    dateIso: '2027-08-20',
    dateLabel: '20 Aug 2027',
    status: 'proposed',
    description: 'Talks and expert sessions connecting SCOE students with the wider developer community.',
    format: 'Talks & sessions',
    accent: 'red',
  },
  {
    id: 'showcase-2027',
    title: 'Annual Showcase',
    category: 'Showcase',
    track: 'build',
    dateIso: '2027-11-18',
    dateLabel: '18 Nov 2027',
    status: 'proposed',
    description: 'The year’s projects, people and progress — on stage in one place.',
    format: 'Project showcase',
    accent: 'blue',
  },
]
