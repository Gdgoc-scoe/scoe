import { mediaUrl } from '../../lib/api'
import { cn } from '../../lib/cn'

const COLORS = ['#4285f4', '#ea4335', '#fbbc05', '#34a853']

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}

/** Profile picture, or initials on a Google-colour disc. */
export function UserAvatar({ name, url, size = 36, className }: { name: string; url: string | null; size?: number; className?: string }) {
  const src = mediaUrl(url)
  const color = COLORS[(name.charCodeAt(0) || 0) % COLORS.length]
  return src ? (
    <img src={src} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" className={cn('rounded-full object-cover shrink-0 bg-surface-2', className)} style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden="true"
      className={cn('rounded-full shrink-0 inline-flex items-center justify-center font-bold text-white', className)}
      style={{ width: size, height: size, backgroundColor: color, fontSize: Math.max(10, size * 0.38) }}
    >
      {initialsOf(name) || '?'}
    </span>
  )
}
