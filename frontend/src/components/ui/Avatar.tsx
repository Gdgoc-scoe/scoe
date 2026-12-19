import { domainByKey, initials, type Member } from '../../data/team'
import { cn } from '../../lib/cn'

/**
 * Member portrait. Uses `member.photo` when provided; otherwise a neutral initials tile
 * in the member's domain colour (no stock photos or invented faces).
 */
export function Avatar({ member, className, rounded = 'rounded-2xl' }: { member: Member; className?: string; rounded?: string }) {
  const d = domainByKey[member.domain]
  if (member.photo) {
    return (
      <div className={cn('overflow-hidden bg-neutral-100 dark:bg-neutral-800', rounded, className)}>
        <img src={member.photo} alt={member.name} loading="lazy" className="w-full h-full object-cover" style={{ objectPosition: '50% 25%' }} />
      </div>
    )
  }
  return (
    <div
      className={cn('relative overflow-hidden flex items-center justify-center', rounded, className)}
      style={{ background: `linear-gradient(160deg, ${d.tint} 0%, #ffffff 100%)` }}
      role="img"
      aria-label={`${member.name} — photo coming soon`}
    >
      <div className="absolute inset-0 dark:bg-neutral-900/85" />
      <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-25" style={{ backgroundColor: d.color }} />
      <div className="absolute -left-4 bottom-6 w-12 h-12 rounded-2xl rotate-12 opacity-20" style={{ backgroundColor: d.color }} />
      <span className="relative font-google font-bold tracking-tight text-5xl sm:text-6xl" style={{ color: d.color }}>
        {initials(member.name)}
      </span>
    </div>
  )
}
