/**
 * Static chapter copy for GDG On Campus — Sinhgad College of Engineering (SCOE), from the
 * 2026–27 Core Team Playbook. Everything that changes (events, stats, social links, resources,
 * announcements) lives in the database and is edited in the admin dashboard.
 */

export const chapter = {
  short: 'GDGoC SCOE',
  badge: 'SCOE',
  college: 'Sinhgad College of Engineering',
  collegeFull: 'Sinhgad College of Engineering, Vadgaon, Pune',
  batch: '2026–27',
  vision: 'Build a strong, active and inclusive developer community at SCOE.',
  tagline: 'Open to every branch and every year. Free for every attendee.',
  heroSubtitle:
    'Building a strong, active and inclusive developer community at SCOE — open to every branch and every year, and free for every attendee.',
  intro:
    'GDG On Campus SCOE is a student-led community for anyone curious about technology. We learn Google developer tools together, build real projects, meet people from industry and help each other grow.',
}




export type ActivityKey = 'learn' | 'build' | 'connect' | 'lead'

/** Playbook p18 activity categories. */
export const activities: Array<{
  key: ActivityKey
  name: string
  formats: string
  description: string
}> = [
  {
    key: 'learn',
    name: 'Learn',
    formats: 'Workshops & Hands-on Labs',
    description: 'Hands-on workshops and guided labs on Google technologies, built for complete beginners and up.',
  },
  {
    key: 'build',
    name: 'Build',
    formats: 'Buildathons & Project Showcases',
    description: 'Buildathons and project showcases where ideas turn into working products you can demo.',
  },
  {
    key: 'connect',
    name: 'Connect',
    formats: 'Expert Sessions & Dev Conferences',
    description: 'Expert sessions and developer conferences that link students with the wider tech community.',
  },
  {
    key: 'lead',
    name: 'Lead',
    formats: 'Leadership & Peer Mentoring',
    description: 'Grow into a leader — run sessions, mentor juniors and lead projects that outlast your batch.',
  },
]

/** Vision pillars (playbook p4–5), shown in the reference's numbered "Mission" list. */
export const mission: string[] = [
  'Strong — build hands-on skills with Google technologies, from first steps to real projects.',
  'Active — run a meaningful activity every month, with a major event every 90 days.',
  'Inclusive — welcome beginners from every branch and every year of SCOE.',
  'Lasting — document how we work, so the next team starts stronger than we did.',
  'Keep every GDG On Campus event 100% free for every attendee.',
]

