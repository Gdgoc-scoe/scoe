/** Public Google learning programs. Links point to Google's own pages. */

export type ResourceCategory = 'certificates' | 'ai' | 'cloud' | 'android-web'

export interface Resource {
  title: string
  provider: 'Google Certificate' | 'Google Cloud' | 'Google for Developers' | 'Android' | 'Firebase'
  level: string
  category: ResourceCategory
  description: string
  skills: string[]
  roles: string[]
  cta: string
  href: string
  accent: 'blue' | 'red' | 'yellow' | 'green'
}

export const resourceCategories: Array<{ key: ResourceCategory | 'all'; label: string; dot: string }> = [
  { key: 'all', label: 'All Tracks', dot: '#fbbc05' },
  { key: 'certificates', label: 'Career Certificates', dot: '#4285f4' },
  { key: 'ai', label: 'AI & Machine Learning', dot: '#ea4335' },
  { key: 'cloud', label: 'Cloud', dot: '#34a853' },
  { key: 'android-web', label: 'Android & Web', dot: '#fbbc05' },
]

export const resources: Resource[] = [
  {
    title: 'Google Data Analytics',
    provider: 'Google Certificate',
    level: 'Beginner',
    category: 'certificates',
    description: 'Learn to clean, analyse and visualise data with spreadsheets, SQL, R and Tableau.',
    skills: ['Data cleaning & preparation', 'SQL queries', 'Dashboards & visualisation'],
    roles: ['Data Analyst', 'Junior Analyst'],
    cta: 'View certificate',
    href: 'https://grow.google/certificates/data-analytics/',
    accent: 'green',
  },
  {
    title: 'Google UX Design',
    provider: 'Google Certificate',
    level: 'Beginner',
    category: 'certificates',
    description: 'Design user experiences end to end — research, wireframes, prototypes and usability testing.',
    skills: ['User research', 'Wireframing in Figma', 'Prototyping & testing'],
    roles: ['UX Designer', 'UI Designer'],
    cta: 'View certificate',
    href: 'https://grow.google/certificates/ux-design/',
    accent: 'red',
  },
  {
    title: 'Google Cybersecurity',
    provider: 'Google Certificate',
    level: 'Beginner',
    category: 'certificates',
    description: 'Protect networks, devices and data, and learn the tools security analysts use day to day.',
    skills: ['Security fundamentals', 'Linux & SQL for security', 'Python automation'],
    roles: ['Cybersecurity Analyst', 'SOC Analyst'],
    cta: 'View certificate',
    href: 'https://grow.google/certificates/cybersecurity/',
    accent: 'blue',
  },
  {
    title: 'Google IT Support',
    provider: 'Google Certificate',
    level: 'Beginner',
    category: 'certificates',
    description: 'Troubleshooting, networking, operating systems and system administration fundamentals.',
    skills: ['Troubleshooting', 'Networking basics', 'System administration'],
    roles: ['IT Support Specialist', 'Help Desk Technician'],
    cta: 'View certificate',
    href: 'https://grow.google/certificates/it-support/',
    accent: 'yellow',
  },
  {
    title: 'Google Project Management',
    provider: 'Google Certificate',
    level: 'Beginner',
    category: 'certificates',
    description: 'Plan, run and close projects using traditional and Agile approaches.',
    skills: ['Project planning', 'Agile & Scrum', 'Stakeholder communication'],
    roles: ['Project Coordinator', 'Associate PM'],
    cta: 'View certificate',
    href: 'https://grow.google/certificates/project-management/',
    accent: 'green',
  },
  {
    title: 'Google AI Essentials',
    provider: 'Google Certificate',
    level: 'Beginner',
    category: 'ai',
    description: 'Use generative AI tools responsibly and effectively for everyday work and study.',
    skills: ['Prompting fundamentals', 'Responsible AI', 'AI for productivity'],
    roles: ['Any role'],
    cta: 'View course',
    href: 'https://grow.google/ai-essentials/',
    accent: 'red',
  },
  {
    title: 'Machine Learning Crash Course',
    provider: 'Google for Developers',
    level: 'Intermediate',
    category: 'ai',
    description: 'Google’s fast-paced introduction to machine learning, with videos, visualisations and exercises.',
    skills: ['Regression & classification', 'Data preparation', 'Neural networks'],
    roles: ['ML Engineer (path)', 'Data Scientist (path)'],
    cta: 'Start the course',
    href: 'https://developers.google.com/machine-learning/crash-course',
    accent: 'blue',
  },
  {
    title: 'Google Cloud Skills Boost',
    provider: 'Google Cloud',
    level: 'All levels',
    category: 'cloud',
    description: 'Hands-on labs, courses and skill badges across Google Cloud, data and AI.',
    skills: ['Cloud fundamentals', 'Hands-on labs', 'Skill badges'],
    roles: ['Cloud Engineer (path)', 'DevOps (path)'],
    cta: 'Open Skills Boost',
    href: 'https://www.cloudskillsboost.google/',
    accent: 'green',
  },
  {
    title: 'Android Basics with Compose',
    provider: 'Android',
    level: 'Beginner',
    category: 'android-web',
    description: 'Build your first Android apps with Kotlin and Jetpack Compose — no prior experience needed.',
    skills: ['Kotlin basics', 'Jetpack Compose UI', 'App architecture'],
    roles: ['Android Developer (path)'],
    cta: 'Start the course',
    href: 'https://developer.android.com/courses/android-basics-compose/course',
    accent: 'green',
  },
  {
    title: 'Google Codelabs',
    provider: 'Google for Developers',
    level: 'All levels',
    category: 'android-web',
    description: 'Short, guided, hands-on tutorials across Firebase, Flutter, Android, Web, Cloud and AI.',
    skills: ['Guided build-alongs', 'Many Google products', 'Bite-sized'],
    roles: ['Any developer'],
    cta: 'Browse codelabs',
    href: 'https://codelabs.developers.google.com/',
    accent: 'yellow',
  },
  {
    title: 'Firebase Fundamentals',
    provider: 'Firebase',
    level: 'Beginner',
    category: 'android-web',
    description: 'Add authentication, databases, hosting and analytics to your web and mobile apps.',
    skills: ['Authentication', 'Firestore', 'Hosting'],
    roles: ['Full-stack (path)', 'Mobile (path)'],
    cta: 'Read the docs',
    href: 'https://firebase.google.com/docs',
    accent: 'yellow',
  },
  {
    title: 'Google Developer Program',
    provider: 'Google for Developers',
    level: 'All levels',
    category: 'cloud',
    description: 'Your developer profile, badges and learning pathways across Google technologies.',
    skills: ['Developer profile', 'Badges', 'Learning pathways'],
    roles: ['Any developer'],
    cta: 'Join the program',
    href: 'https://developers.google.com/profile',
    accent: 'blue',
  },
]
