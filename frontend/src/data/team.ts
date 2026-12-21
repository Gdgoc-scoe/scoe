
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
    year: '2nd Year • ENTC Engineering',
    bio: 'Helping guide the chapter, its initiatives and community activities.',
    photo: '/images/team/organisers/Swarali.jpeg'
  },
  {
    name: 'Vedant Suryawanshi',
    role: 'Organiser',
    domain: 'organizers',
    year: '2nd Year • Computer Engineering',
    bio: 'Working with the core team to support the chapter and its activities.',
    photo: '/images/team/organisers/Vedant.jpeg'
  },
  {
    name: 'Himanshu Pandiya',
    role: 'Organiser',
    domain: 'organizers',
    year: '3rd Year • ENTC Engineering',
    bio: 'Supporting the growth and overall direction of the chapter.',
    photo: '/images/team/organisers/Himanshu.jpeg'
  },

  // CREATIVE & MEDIA

  {
    name: 'Vedant Bhavsar',
    role: 'Creative & Media Lead',
    domain: 'creative',
    isLead: true,
    year: '2nd Year • Computer Engineering',
    bio: 'Leads creative communication, media and visual storytelling.',
    photo: '/images/team/creative/Vadeant.jpeg'
  },
  {
    name: 'Bhavesh Bhat',
    role: 'Creative & Media Co-Lead',
    domain: 'creative',
    bio: 'Supports creative planning and coordination across the team.',
    photo: '/images/team/creative/Bhavesh.jpeg'
  },
  {
    name: 'Mishika Gupta',
    role: 'Graphic Designer',
    domain: 'creative',
    bio: 'Creates engaging graphics and visual content for the community.',
    photo: '/images/team/creative/Mishika.jpeg'
  },
  {
    name: 'Shruti Bhintade',
    role: 'Graphic Designer',
    domain: 'creative',
    bio: 'Works on creative designs and visual communication.',
    photo: '/images/team/creative/Shruti.jpeg'
  },
  {
    name: 'Smyan Kaushal',
    role: 'Photography & Videography Coordinator',
    domain: 'creative',
    bio: 'Captures event moments and coordinates visual documentation.',
    photo: '/images/team/creative/Smyan.jpeg'
  },
  {
    name: 'Ankit Pathak',
    role: 'Content Creator',
    domain: 'creative',
    bio: 'Creates content to communicate the chapter’s activities and stories.',
    photo: '/images/team/creative/Ankit.jpeg'
  },
  {
    name: 'Utkarsh Wable',
    role: 'Video Editor',
    domain: 'creative',
    bio: 'Edits video content and brings event stories to life.',
    photo: '/images/team/creative/Utkarsh.jpeg'
  },

  // COMMUNITY & GROWTH

  {
    name: 'Anushka Aher',
    role: 'Community & Growth Lead',
    domain: 'community',
    isLead: true,
    year: '2nd Year • Computer Engineering',
    bio: 'Leads community engagement, outreach and growth initiatives.',
    photo: '/images/team/cummunity/AnushkaAher .jpeg'
  },
  {
    name: 'Anushka Hase',
    role: 'Campus Outreach Coordinator',
    domain: 'community',
    bio: 'Coordinates campus outreach and student communication.',
    photo: '/images/team/cummunity/AnushkaHase.jpeg'
  },
  {
    name: 'Tanishka Takawale',
    role: 'Partnership & Sponsorship Coordinator',
    domain: 'community',
    bio: 'Builds partnerships and coordinates sponsorship opportunities.',
    photo: '/images/team/cummunity/TanuT.jpeg'
  },
  {
    name: 'Bhoomika Ethiraj',
    role: 'Student Engagement Coordinator',
    domain: 'community',
    bio: 'Encourages student participation and community involvement.',
    photo: '/images/team/cummunity/Bhoomika.jpeg'
  },
  {
    name: 'Vedika Jagtap',
    role: 'Community Communications & Feedback Coordinator',
    domain: 'community',
    bio: 'Supports community communication and collects member feedback.',
    photo: '/images/team/cummunity/Vedika.jpeg'
  },
  {
    name: 'Nayan Jadhav',
    role: 'Sponsorship Coordinator',
    domain: 'community',
    bio: 'Supports sponsor outreach and partnership coordination.',
    photo: '/images/team/cummunity/Nayan.jpeg'
  },
  {
    name: 'Vaishnavi Khairnar',
    role: 'Community Coordinator',
    domain: 'community',
    bio: 'Helps coordinate community activities and member engagement.',
     photo: '/images/team/cummunity/Vaishnavi.jpeg'
  },

  // TECHNICAL & INNOVATION

  {
    name: 'Aryan Balikondwar',
    role: 'Technical & Developers Program Lead',
    domain: 'technical',
    isLead: true,
    year: '3rd Year • Computer Engineering',
    bio: 'Leads the Technical & Innovation domain and the chapter’s developer programs.',
    photo: '/images/team/technical/AryanB.jpeg'

  },
  {
    name: 'Aayush Borse',
    role: 'AI / ML',
    domain: 'technical',
    bio: 'Explores artificial intelligence and machine learning technologies.',
    photo: '/images/team/technical/Aayush.jpeg'
  },
  {
    name: 'Atharv D Ayachit',
    role: 'AI / ML',
    domain: 'technical',
    bio: 'Works with AI and machine learning concepts and applications.',
    photo: '/images/team/technical/Atharv.jpeg'
  },
  {
    name: 'Onkar Ghorpade',
    role: 'Cloud & DevOps',
    domain: 'technical',
    bio: 'Explores cloud technologies and DevOps practices.',
    photo: '/images/team/technical/Omkar.jpeg'
  },
  {
    name: 'Kalyani Jadhao',
    role: 'Web / App',
    domain: 'technical',
    bio: 'Works on web and application development.',
    photo: '/images/team/technical/Kalyani.jpeg'
  },
  {
    name: 'Mansi Jadhav',
    role: 'Web / App',
    domain: 'technical',
    bio: 'Explores web and application development technologies.',
    photo: '/images/team/technical/Mansi.jpeg'
  },

  // EVENTS & OPERATIONS

  {
    name: 'Samarth Paraskar',
    role: 'Events & Operations Lead',
    domain: 'events',
    isLead: true,
    year: '2nd Year • Computer Engineering',
    bio: 'Leads event planning, execution and team operations.',
    photo: '/images/team/events/Samarth.jpeg'
  },
  {
    name: 'Vivek Kachave',
    role: 'Logistics & Venue Coordinator',
    domain: 'events',
    bio: 'Coordinates event logistics and venue arrangements.',
    photo: '/images/team/events/Vivek.jpeg'
  },
  {
    name: 'Chinmayee Patra',
    role: 'Registrations & Attendee Experience Coordinator',
    domain: 'events',
    bio: 'Coordinates registrations and attendee experience.',
    photo: '/images/team/events/Chinmayee.jpeg'
  },
  {
    name: 'Deepali Pankaj',
    role: 'Volunteer & Team Coordination Coordinator',
    domain: 'events',
    bio: 'Supports volunteer coordination and event teamwork.',
    photo: '/images/team/events/Deepai.jpeg'
  },
  {
    name: 'Rohit Bhat',
    role: 'Event Production & Technical Operations',
    domain: 'events',
    bio: 'Supports event production and technical operations.',
    photo: '/images/team/events/Rohit.jpeg'
  },
  {
    name: 'Sankalp Umate',
    role: 'Event Production & Technical Operations Coordinator',
    domain: 'events',
    bio: 'Coordinates event production and technical operations.',
    photo: '/images/team/events/Sankalp.jpeg'
  },
  {
    name: 'Tanishka Akolkar',
    role: 'Event Coordinator',
    domain: 'events',
    bio: 'Supports event coordination and on-ground execution.',
    photo: '/images/team/events/TanishkaA.jpeg'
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
