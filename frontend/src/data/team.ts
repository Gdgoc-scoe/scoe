/**
 * Team data. Names and roles come from the 2026–27 Core Team Playbook.
 * Fields left undefined render as a neutral state (initials avatar, no social icons) — add
 * `photo` (put the image in /public/team/), `year`, `bio` and `links` as they are confirmed.
 */

export type DomainKey = 'organizers' | 'technical' | 'events' | 'community' | 'creative'

export interface Member {
  name: string
  role: string
  domain: DomainKey
  isLead?: boolean
  year?: string
  bio?: string
  photo?: string
  links?: { github?: string; linkedin?: string; email?: string }
}

export interface Domain {
  key: DomainKey
  name: string
  short: string
  tagline: string
  size: number
  color: string
  tint: string
}

export const domains: Domain[] = [
  {
    key: 'organizers',
    name: 'Organisers',
    short: 'Organisers',
    tagline: 'Final approval of events and public posts.',
    size: 3,
    color: '#4285f4',
    tint: '#e8f0fe',
  },
  {
    key: 'technical',
    name: 'Technical & Innovation',
    short: 'Technical',
    tagline: 'Learning, building and developer resources.',
    size: 6,
    color: '#34a853',
    tint: '#e6f4ea',
  },
  {
    key: 'events',
    name: 'Events & Operations',
    short: 'Events',
    tagline: 'From plan to a smooth event day.',
    size: 7,
    color: '#ea4335',
    tint: '#fce8e6',
  },
  {
    key: 'community',
    name: 'Community & Growth',
    short: 'Community',
    tagline: 'Reach, engagement and partnerships.',
    size: 7,
    color: '#fbbc05',
    tint: '#fef7e0',
  },
  {
    key: 'creative',
    name: 'Creative & Media',
    short: 'Creative',
    tagline: 'How the community looks, sounds and is remembered.',
    size: 7,
    color: '#a142f4',
    tint: '#f3e8fd',
  },
]

export const domainByKey = Object.fromEntries(domains.map((d) => [d.key, d])) as Record<DomainKey, Domain>

export const members: Member[] = [
  // Organisers (playbook p6)
  { name: 'Swarali Joshi', role: 'Organiser', domain: 'organizers', bio: 'Organiser of GDG On Campus SCOE for 2026–27.' },
  { name: 'Vedant Suryawanshi', role: 'Organiser', domain: 'organizers', bio: 'Organiser of GDG On Campus SCOE for 2026–27.' },
  { name: 'Himanshu Pandiya', role: 'Organiser', domain: 'organizers', bio: 'Organiser of GDG On Campus SCOE for 2026–27.' },

  // Technical & Innovation (playbook p8)
  {
    name: 'Aryan Balikondwar',
    role: 'Technical & Developers Program Lead',
    domain: 'technical',
    isLead: true,
    bio: 'Leads the Technical & Innovation domain and the chapter’s developer programs.',
  },
  { name: 'Aayush Borse', role: 'AI / ML', domain: 'technical' },
  { name: 'Atharv D Ayachit', role: 'AI / ML', domain: 'technical' },
  { name: 'Onkar Ghorpade', role: 'Cloud & DevOps', domain: 'technical' },
  { name: 'Kalyani Jadhao', role: 'Web / App', domain: 'technical' },
  { name: 'Mansi Jadhav', role: 'Web / App', domain: 'technical' },
]

export const organizers = members.filter((m) => m.domain === 'organizers')

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((p) => p.length > 1)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}
