/**
 * Chapter content for GDG On Campus — Sinhgad College of Engineering (SCOE).
 * Source: GDGoC SCOE 2026–27 Core Team Playbook + the chapter's official links.
 * Anything not confirmed is labelled in the UI as "Proposed" or shown as an empty state.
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
}

export const links = {
  whatsapp: 'https://chat.whatsapp.com/LDQshr8AOh2HWbIWwjjJj9',
  discord: 'https://discord.gg/gXqV2ZJvK',
  instagram: 'https://www.instagram.com/gdgoc.scoe',
  linkedin: 'https://www.linkedin.com/company/gdg-scoe',
  gdgPlatform: 'https://gdg.community.dev/',
}

/** Hero ticker — facts from the playbook only (no invented metrics). */
export const stats: Array<{ value: string; label: string }> = [
  { value: '30', label: 'Core Team Members' },
  { value: '3', label: 'Organisers' },
  { value: '4', label: 'Domains' },
  { value: '4', label: 'Activity Tracks' },
  { value: '100%', label: 'Free Events' },
  { value: '90', label: 'Days Between Major Events' },
  { value: 'Every', label: 'Branch & Year Welcome' },
]

/** Next item on the playbook's 90-day calendar. The calendar is marked PROPOSED · NOT YET CONFIRMED. */
export const upcoming = {
  status: 'Proposed · not yet confirmed',
  label: 'WORKSHOP • 20 FEB, 2027 · TIME TBA',
  title: 'Hands-on Workshop',
  description:
    'The first major workshop on the chapter’s 2026–27 calendar. The date is proposed — topic, speaker, venue and registration will be announced on the GDG Event Platform and in our community.',
  dateIso: '2027-02-20T00:00:00+05:30',
  primary: { label: 'Join the community', href: links.whatsapp },
  secondary: { label: 'GDG Event Platform', href: links.gdgPlatform },
}

export type ActivityKey = 'learn' | 'build' | 'connect' | 'engage'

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
    key: 'engage',
    name: 'Engage',
    formats: 'Community Meets & Peer Sessions',
    description: 'Community meets and peer sessions that keep every branch and every year learning together.',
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

export const navItems = [
  { to: '/', label: 'Home', icon: 'home', accent: 'blue' },
  { to: '/events', label: 'Events', icon: 'calendar', accent: 'green' },
  { to: '/leaderboard', label: 'Leaderboard', icon: 'trophy', accent: 'yellow' },
  { to: '/arena', label: 'Arena', icon: 'arena', accent: 'red' },
  { to: '/about', label: 'Team', icon: 'users', accent: 'blue' },
  { to: '/courses', label: 'Courses', icon: 'layers', accent: 'green' },
] as const
