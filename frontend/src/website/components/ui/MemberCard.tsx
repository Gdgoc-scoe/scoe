import type { MouseEvent } from 'react'
import { ArrowRight, Mail } from 'lucide-react'
import { domainByKey, type Member } from '../../data/team'
import { Avatar } from './Avatar'
import { GithubIcon, LinkedinIcon } from '../icons/BrandIcons'
import { cn } from '../../lib/cn'

const iconBtn =
  'w-8 h-8 rounded-full border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 flex items-center justify-center transition-colors hover:bg-neutral-900 hover:text-white hover:border-neutral-900 dark:hover:bg-white dark:hover:text-black'

function Links({ member }: { member: Member }) {
  const l = member.links ?? {}
  const has = l.github || l.linkedin || l.email
  if (!has) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1a73e8] dark:text-[#8ab4f8]">
        View profile <ArrowRight className="w-3.5 h-3.5" />
      </span>
    )
  }
  const stop = (e: MouseEvent) => e.stopPropagation()
  return (
    <div className="flex items-center gap-1 sm:gap-1.5">
      {l.github && (
        <a onClick={stop} href={l.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className={iconBtn}>
          <GithubIcon className="w-4 h-4" />
        </a>
      )}
      {l.linkedin && (
        <a onClick={stop} href={l.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className={iconBtn}>
          <LinkedinIcon className="w-4 h-4" />
        </a>
      )}
      {l.email && (
        <a onClick={stop} href={`mailto:${l.email}`} aria-label="Email" className={iconBtn}>
          <Mail className="w-4 h-4" />
        </a>
      )}
    </div>
  )
}

/** Organiser-style card: pill badge on top, large portrait, name + one-line intro, links row. */
export function MemberCard({ member, onOpen, size = 'lg' }: { member: Member; onOpen: (m: Member) => void; size?: 'lg' | 'md' }) {
  const d = domainByKey[member.domain]
  const badge = member.domain === 'organizers' ? '★ Organiser' : member.isLead ? '★ Lead' : d.short
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(member)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(member))}
      className={cn(
        'group relative flex flex-col justify-between overflow-hidden bg-white dark:bg-neutral-900/70 border-2 border-neutral-200 dark:border-neutral-800 hover:border-neutral-900 dark:hover:border-neutral-400 hover:-translate-y-1 hover:shadow-[0_10px_28px_rgba(0,0,0,0.12)] transition-all duration-300 cursor-pointer outline-none focus-visible:border-neutral-900 text-left',
        size === 'lg' ? 'rounded-3xl p-2.5 sm:p-3' : 'rounded-2xl p-2 sm:p-3',
      )}
    >
      <div>
        <div className="mb-2 flex justify-center">
          <span
            className="rounded-full px-2 py-0.5 sm:px-3 sm:py-1 text-[9px] sm:text-xs font-bold border border-neutral-900 dark:border-neutral-600 whitespace-nowrap text-white"
            style={{ backgroundColor: d.color }}
          >
            {badge}
          </span>
        </div>
        <Avatar member={member} className={size === 'lg' ? (member.photo ? 'w-full aspect-[5/6]' : 'w-full aspect-[4/3] sm:aspect-[5/6]') : 'w-full aspect-[3/4]'} rounded={size === 'lg' ? 'rounded-2xl' : 'rounded-xl'} />
        <h3 className={cn('font-bold text-neutral-900 dark:text-white leading-tight mt-3 line-clamp-1', size === 'lg' ? 'text-xl sm:text-2xl' : 'text-sm sm:text-base')}>{member.name}</h3>
        <p className="text-neutral-500 dark:text-neutral-400 font-medium text-xs mt-0.5">{member.role}</p>
        {member.bio && <p className="mt-1 text-neutral-600 dark:text-neutral-400 truncate hidden sm:block text-xs sm:text-[13px]">{member.bio}</p>}
      </div>
      <div className="mt-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
        <Links member={member} />
      </div>
    </div>
  )
}
