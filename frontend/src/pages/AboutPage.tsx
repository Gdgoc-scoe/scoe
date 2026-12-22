
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

import { CenteredPageHeader } from '../components/ui/PageHeaders'
import { MemberModal } from '../components/ui/MemberModal'

import { useSite } from '../lib/queries'
import { chapter, mission } from '../data/site'
import {
  domains,
  members,
  organizers,
  initials,
  type Member,
  type DomainKey,
} from '../data/team'
import { cn } from '../lib/cn'

const GOOGLE = [
  ['G', '#4285f4'],
  ['o', '#ea4335'],
  ['o', '#fbbc05'],
  ['g', '#4285f4'],
  ['l', '#34a853'],
  ['e', '#ea4335'],
] as const

const TEAM_ORDER: DomainKey[] = [
  'technical',
  'creative',
  'community',
  'events',
]

const TEAM_FILTERS: {
  key: 'all' | DomainKey
  label: string
  color: string
}[] = [
  { key: 'all', label: 'All Teams', color: '#4285f4' },
  { key: 'technical', label: 'Technical & Innovation', color: '#ea4335' },
  { key: 'creative', label: 'Creative & Media', color: '#4285f4' },
  { key: 'community', label: 'Community & Growth', color: '#34a853' },
  { key: 'events', label: 'Events & Operations', color: '#fbbc04' },
]

/* Reusable profile image */

function ProfileImage({
  member,
  accent,
  className = '',
}: {
  member: Member
  accent: string
  className?: string
}) {
  const imagePositions: Record<string, string> = {
    'Swarali Joshi': '50% 65%',
    'Vedant Suryawanshi': '50% 55%',
    'Himanshu Pandiya': '50% 12%',

    // Community & Growth
    'Anushka Hase': '50% 110%',
    'Bhoomika Ethiraj': '50% 110%',
    'Nayan Jadhav': '50% 110%',
    'Vaishnavi Khairnar': '50% 110%',

    // Events & Operations
    'Tanishka Akolkar': '50% 110%',
  }

  const imageScales: Record<string, number> = {
    'Swarali Joshi': 0.95,
    'Vedant Suryawanshi': 0.95,
    'Himanshu Pandiya': 0.95,
  }

  return (
    <div
      className={cn(
        'overflow-hidden bg-surface-2 flex items-center justify-center shrink-0 w-full h-80',
        className,
      )}
    >
      {member.photo ? (
        <img
          src={member.photo}
          alt={member.name}
          loading="lazy"
          className="w-full h-full object-cover"
          style={{
            objectPosition: imagePositions[member.name] || 'center',
            transform: `scale(${imageScales[member.name] || 1})`,
          }}
        />
      ) : (
        <span
          className="font-black"
          style={{ color: accent }}
        >
          {initials(member.name)}
        </span>
      )}
    </div>
  )
}

/* Organiser profile card */

function OrganiserCard({
  member,
  onOpen,
}: {
  member: Member
  onOpen: (member: Member) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(member)}
      className="group w-full text-left rounded-2xl overflow-hidden border border-line bg-surface hover:-translate-y-1 hover:shadow-lg transition-all duration-300"
    >
      <ProfileImage
        member={member}
        accent="#4285f4"
        className="aspect-[4/3] w-full"
      />

      <div className="p-5">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#4285f4] mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4285f4]" />
          Organiser
        </span>

        <h4 className="text-base font-bold text-ink group-hover:text-[#4285f4] transition-colors">
          {member.name}
        </h4>

        <p className="mt-1 text-xs text-ink-2">
          {member.year || 'Department & year to be added'}
        </p>

        {member.bio && (
          <p className="mt-3 text-xs text-ink-2 leading-relaxed line-clamp-3">
            {member.bio}
          </p>
        )}

        <div className="mt-4 w-8 h-[2px] bg-[#4285f4] group-hover:w-14 transition-all duration-300" />
      </div>
    </button>
  )
}

/* Team lead profile card */

function TeamLeadCard({
  member,
  accent,
  onOpen,
}: {
  member: Member
  accent: string
  onOpen: (member: Member) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(member)}
      className="group w-full h-fit self-start text-left rounded-2xl overflow-hidden border border-line bg-surface hover:shadow-xl transition-all duration-300"
    >
      <div
        className="h-1.5 w-full"
        style={{ backgroundColor: accent }}
      />

      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-5">
          <span
            className="text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full"
            style={{
              color: accent,
              backgroundColor: `${accent}18`,
            }}
          >
            Team Lead
          </span>
        </div>

        <ProfileImage
          member={member}
          accent={accent}
          className="w-32 h-32 sm:w-40 sm:h-40 mx-auto rounded-full border-4 border-line"
        />

        <div className="text-center mt-5">
          <h4 className="text-xl font-black text-ink group-hover:text-[#4285f4] transition-colors">
            {member.name}
          </h4>

          <p className="mt-2 text-sm font-semibold text-ink-2">
            {member.role}
          </p>

          <p className="mt-2 text-xs text-ink-3">
            {member.year || 'Department & year to be added'}
          </p>

          <p className="mt-4 text-sm text-ink-2 leading-relaxed">
            {member.bio || 'Leading the team and coordinating its activities.'}
          </p>

          <div
            className="w-10 h-[2px] mx-auto mt-5 group-hover:w-16 transition-all duration-300"
            style={{ backgroundColor: accent }}
          />
        </div>
      </div>
    </button>
  )
}

/* Team member card */

function TeamMemberCard({
  member,
  accent,
  onOpen,
}: {
  member: Member
  accent: string
  onOpen: (member: Member) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(member)}
      className="group w-full text-left rounded-xl border border-line bg-surface overflow-hidden hover:-translate-y-1 hover:shadow-md transition-all duration-300"
    >
      <ProfileImage
        member={member}
        accent={accent}
        className="w-full aspect-[4/3]"
      />

      <div className="p-3 sm:p-4">
        <h5 className="text-sm font-bold text-ink leading-snug group-hover:text-[#4285f4] transition-colors">
          {member.name}
        </h5>

        <p className="mt-1.5 text-xs text-ink-2 leading-relaxed">
          {member.role}
        </p>

        {member.year && (
          <p className="mt-2 text-[10px] text-ink-3">
            {member.year}
          </p>
        )}

        <div
          className="mt-3 w-6 h-[2px] group-hover:w-10 transition-all duration-300"
          style={{ backgroundColor: accent }}
        />
      </div>
    </button>
  )
}

/* Individual team section */

function TeamSection({
  teamKey,
  onOpen,
}: {
  teamKey: DomainKey
  onOpen: (member: Member) => void
}) {
  const domain = domains.find((item) => item.key === teamKey)

  if (!domain) return null

  const teamMembers = members.filter(
    (member) => member.domain === teamKey,
  )

  const teamLead = teamMembers.find(
    (member) => member.isLead,
  )

  const otherMembers = teamMembers.filter(
    (member) => !member.isLead,
  )

  return (
    <section
      id={`team-${teamKey}`}
      className="scroll-mt-24"
    >
      <div className="flex items-center gap-3 mb-6">
        <div
          className="w-1.5 h-10 rounded-full"
          style={{ backgroundColor: domain.color }}
        />

        <div>
          <h3 className="text-xl sm:text-2xl font-black text-ink">
            {domain.name}
          </h3>

          <p className="mt-1 text-xs sm:text-sm text-ink-2">
            {domain.tagline}
          </p>
        </div>

        <span className="ml-auto text-xs text-ink-3 whitespace-nowrap">
          {teamMembers.length} members
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        <div className="lg:col-span-4 self-center">
          {teamLead ? (
            <TeamLeadCard
              member={teamLead}
              accent={domain.color}
              onOpen={onOpen}
            />
          ) : (
            <div className="h-full min-h-52 rounded-2xl border border-dashed border-line flex items-center justify-center p-6 text-center">
              <p className="text-sm text-ink-3">
                Team lead profile will be added soon.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-8">
          {otherMembers.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {otherMembers.map((member) => (
                <TeamMemberCard
                  key={member.name}
                  member={member}
                  accent={domain.color}
                  onOpen={onOpen}
                />
              ))}
            </div>
          ) : (
            <div className="h-full min-h-52 rounded-2xl border border-dashed border-line flex items-center justify-center p-6 text-center">
              <p className="text-sm text-ink-3">
                More team member profiles coming soon.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/* About page */

export function AboutPage() {
  const [open, setOpen] = useState<Member | null>(null)
  const [activeTab, setActiveTab] = useState<'all' | DomainKey>('all')

  const site = useSite()

  const whatsapp = site.data?.social.find(
    (s) => s.platform === 'whatsapp',
  )?.url

  const visibleTeams =
    activeTab === 'all'
      ? TEAM_ORDER
      : TEAM_ORDER.filter((key) => key === activeTab)

  return (
    <div className="w-full">

      {/* Page header */}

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
            <span className="text-[#1a73e8] dark:text-[#4c8df6]">
              Developer
            </span>{' '}
            <span className="text-[#188038] dark:text-[#34a853]">
              Groups
            </span>
          </>
        }
        subtitle={chapter.intro}
      />

      {/* Team section */}

      <section
        id="team"
        className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 scroll-mt-4"
      >
        <div className="text-center mb-12">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-3">
            {chapter.batch} core team
          </p>

          <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-ink">
            Meet the people behind GDGoC
          </h2>

          <p className="mt-3 text-sm text-ink-2 max-w-xl mx-auto">
            Explore teams and members. Get to know the people
            working together to build our community.
          </p>
        </div>

        {/* Organisers */}

        <div className="mb-16">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl sm:text-2xl font-bold text-ink">
              Organisers
            </h3>

            <span className="text-xs text-ink-3">
              {organizers.length} members
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl">
            {organizers.map((member) => (
              <OrganiserCard
                key={member.name}
                member={member}
                onOpen={setOpen}
              />
            ))}
          </div>
        </div>

        {/* Explore teams */}

        <div className="mb-8">
          <h3 className="text-xl sm:text-2xl font-black text-ink">
            Explore teams and members
          </h3>

          <p className="mt-2 text-sm text-ink-2">
            Select a team to explore its lead and members.
          </p>

          <div className="flex flex-wrap gap-2 mt-5">
            {TEAM_FILTERS.map((filter) => {
              const isActive = activeTab === filter.key

              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setActiveTab(filter.key)}
                  aria-pressed={isActive}
                  className={cn(
                    'px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold transition-all duration-200',
                    isActive
                      ? 'text-white shadow-sm'
                      : 'bg-surface text-ink-2 border-line hover:border-neutral-400 dark:hover:border-neutral-500',
                  )}
                  style={
                    isActive
                      ? {
                          backgroundColor: filter.color,
                          borderColor: filter.color,
                        }
                      : undefined
                  }
                >
                  {filter.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Filtered team sections */}

        <div className="space-y-14">
          {visibleTeams.map((teamKey) => (
            <TeamSection
              key={teamKey}
              teamKey={teamKey}
              onOpen={setOpen}
            />
          ))}
        </div>
      </section>

      {/* Our vision and mission - moved here instead of timeline */}

      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="reveal rounded-[28px] border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-6 sm:p-10">
          <p className="text-[11px] font-bold uppercase tracking-wider text-accent">
            Our vision
          </p>

          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-snug">
            {chapter.vision}
          </p>

          <p className="mt-2 text-sm text-ink-2">
            {chapter.tagline}
          </p>

          <ol className="mt-6 grid sm:grid-cols-2 gap-3">
            {mission.map((m, i) => {
              const [head, ...rest] = m.split(' — ')

              return (
                <li
                  key={m}
                  className="flex gap-3 rounded-2xl border border-line p-4"
                >
                  <span
                    className="w-8 h-8 rounded-full text-white text-sm font-black flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: [
                        '#ea4335',
                        '#fbbc05',
                        '#34a853',
                        '#4285f4',
                        '#94a3b8',
                      ][i],
                    }}
                  >
                    {i + 1}
                  </span>

                  <span className="text-sm text-ink-2 leading-relaxed">
                    {rest.length ? (
                      <>
                        <b className="text-ink">{head}</b>
                        {' — '}
                        {rest.join(' — ')}
                      </>
                    ) : (
                      m
                    )}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {/* Community CTA */}

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-20">
        <div className="reveal rounded-3xl border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-ink">
              Be part of what comes next.
            </h3>

            <p className="mt-2 text-sm text-ink-2 max-w-lg">
              {chapter.tagline} Join the community to hear about every event first.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#f6bd38] border-2 border-neutral-950 text-neutral-950 text-sm font-bold"
              >
                Join the community
                <ArrowRight className="w-4 h-4" />
              </a>
            )}

            <Link
              to="/events"
              className="btn-secondary inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-2 text-ink text-sm font-semibold"
            >
              See events
            </Link>
          </div>
        </div>
      </div>

      {/* Member modal */}

      <MemberModal
        member={open}
        onClose={() => setOpen(null)}
      />
    </div>
  )
}
