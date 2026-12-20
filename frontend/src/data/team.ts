
/**
 * GDG On Campus SCOE — Core Team 2026–27
 *
 * Add profile photos inside public/team/
 * Example: photo: '/team/vedant-bhavsar.jpg'
 *
 * Department and year are optional.
 * Bios can be edited whenever required.
 */

export type DomainKey =
  | 'organizers'
  | 'technical'
  | 'events'
  | 'community'
  | 'creative'

export interface Member {
  name: string
  role: string
  domain: DomainKey
  isLead?: boolean
  year?: string
  bio?: string
  photo?: string
  links?: {
    github?: string
    linkedin?: string
    email?: string
  }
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
    tagline: 'Guiding the chapter and its initiatives.',
    size: 3,
    color: '#4285f4',
    tint: '#e8f0fe',
  },
  {
    key: 'creative',
    name: 'Creative & Media',
    short: 'Creative',
    tagline: 'Every story deserves to be seen.',
    size: 7,
    color: '#4285f4',
    tint: '#e8f0fe',
  },
  {
    key: 'community',
    name: 'Community & Growth',
    short: 'Community',
    tagline: 'Building connections and growing our community.',
    size: 7,
    color: '#34a853',
    tint: '#e6f4ea',
  },
  {
    key: 'technical',
    name: 'Technical & Innovation',
    short: 'Technical',
    tagline: 'Learning, building and exploring technology.',
    size: 6,
    color: '#ea4335',
    tint: '#fce8e6',
  },
  {
    key: 'events',
    name: 'Events & Operations',
    short: 'Events',
    tagline: 'Behind every successful event is a great team.',
    size: 7,
    color: '#fbbc04',
    tint: '#fef7e0',
  },
]

export const domainByKey = Object.fromEntries(
  domains.map((domain) => [domain.key, domain]),
) as Record<DomainKey, Domain>

export const members: Member[] = [
  // ORGANISERS

  {
    name: 'Swarali Joshi',
    role: 'Organiser',
    domain: 'organizers',
    bio: 'Helping guide the chapter, its initiatives and community activities.',
  },
  {
    name: 'Vedant Suryawanshi',
    role: 'Organiser',
    domain: 'organizers',
    bio: 'Working with the core team to support the chapter and its activities.',
  },
  {
    name: 'Himanshu Pandiya',
    role: 'Organiser',
    domain: 'organizers',
    bio: 'Supporting the growth and overall direction of the chapter.',
  },

  // CREATIVE & MEDIA

  {
    name: 'Vedant Bhavsar',
    role: 'Creative & Media Lead',
    domain: 'creative',
    isLead: true,
    bio: 'Leads creative communication, media and visual storytelling.',
  },
  {
    name: 'Bhavesh Bhat',
    role: 'Creative & Media Co-Lead',
    domain: 'creative',
    bio: 'Supports creative planning and coordination across the team.',
  },
  {
    name: 'Mishika Gupta',
    role: 'Graphic Designer',
    domain: 'creative',
    bio: 'Creates engaging graphics and visual content for the community.',
  },
  {
    name: 'Shruti Bhintade',
    role: 'Graphic Designer',
    domain: 'creative',
    bio: 'Works on creative designs and visual communication.',
  },
  {
    name: 'Smyan Kaushal',
    role: 'Photography & Videography Coordinator',
    domain: 'creative',
    bio: 'Captures event moments and coordinates visual documentation.',
  },
  {
    name: 'Ankit Pathak',
    role: 'Content Creator',
    domain: 'creative',
    bio: 'Creates content to communicate the chapter’s activities and stories.',
  },
  {
    name: 'Utkarsh Wable',
    role: 'Video Editor',
    domain: 'creative',
    bio: 'Edits video content and brings event stories to life.',
  },

  // COMMUNITY & GROWTH

  {
    name: 'Anushka Aher',
    role: 'Community & Growth Lead',
    domain: 'community',
    isLead: true,
    bio: 'Leads community engagement, outreach and growth initiatives.',
  },
  {
    name: 'Anushka Hase',
    role: 'Campus Outreach Coordinator',
    domain: 'community',
    bio: 'Coordinates campus outreach and student communication.',
  },
  {
    name: 'Tanishka Takawale',
    role: 'Partnership & Sponsorship Coordinator',
    domain: 'community',
    bio: 'Builds partnerships and coordinates sponsorship opportunities.',
  },
  {
    name: 'Bhoomika Ethiraj',
    role: 'Student Engagement Coordinator',
    domain: 'community',
    bio: 'Encourages student participation and community involvement.',
  },
  {
    name: 'Vedika Jagtap',
    role: 'Community Communications & Feedback Coordinator',
    domain: 'community',
    bio: 'Supports community communication and collects member feedback.',
  },
  {
    name: 'Nayan Jadhav',
    role: 'Sponsorship Coordinator',
    domain: 'community',
    bio: 'Supports sponsor outreach and partnership coordination.',
  },
  {
    name: 'Vaishnavi Khairnar',
    role: 'Community Coordinator',
    domain: 'community',
    bio: 'Helps coordinate community activities and member engagement.',
  },

  // TECHNICAL & INNOVATION

  {
    name: 'Aryan Balikondwar',
    role: 'Technical & Developers Program Lead',
    domain: 'technical',
    isLead: true,
    bio: 'Leads the Technical & Innovation domain and the chapter’s developer programs.',
  },
  {
    name: 'Aayush Borse',
    role: 'AI / ML',
    domain: 'technical',
    bio: 'Explores artificial intelligence and machine learning technologies.',
  },
  {
    name: 'Atharv D Ayachit',
    role: 'AI / ML',
    domain: 'technical',
    bio: 'Works with AI and machine learning concepts and applications.',
  },
  {
    name: 'Onkar Ghorpade',
    role: 'Cloud & DevOps',
    domain: 'technical',
    bio: 'Explores cloud technologies and DevOps practices.',
  },
  {
    name: 'Kalyani Jadhao',
    role: 'Web / App',
    domain: 'technical',
    bio: 'Works on web and application development.',
  },
  {
    name: 'Mansi Jadhav',
    role: 'Web / App',
    domain: 'technical',
    bio: 'Explores web and application development technologies.',
  },

  // EVENTS & OPERATIONS

  {
    name: 'Samarth Paraskar',
    role: 'Events & Operations Lead',
    domain: 'events',
    isLead: true,
    bio: 'Leads event planning, execution and team operations.',
  },
  {
    name: 'Vivek Kachave',
    role: 'Logistics & Venue Coordinator',
    domain: 'events',
    bio: 'Coordinates event logistics and venue arrangements.',
  },
  {
    name: 'Chinmayee Patra',
    role: 'Registrations & Attendee Experience Coordinator',
    domain: 'events',
    bio: 'Coordinates registrations and attendee experience.',
  },
  {
    name: 'Deepali Pankaj',
    role: 'Volunteer & Team Coordination Coordinator',
    domain: 'events',
    bio: 'Supports volunteer coordination and event teamwork.',
  },
  {
    name: 'Rohit Bhat',
    role: 'Event Production & Technical Operations',
    domain: 'events',
    bio: 'Supports event production and technical operations.',
  },
  {
    name: 'Sankalp Umate',
    role: 'Event Production & Technical Operations Coordinator',
    domain: 'events',
    bio: 'Coordinates event production and technical operations.',
  },
  {
    name: 'Tanishka Akolkar',
    role: 'Event Coordinator',
    domain: 'events',
    bio: 'Supports event coordination and on-ground execution.',
  },
]

export const organizers = members.filter(
  (member) => member.domain === 'organizers',
)

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
}
