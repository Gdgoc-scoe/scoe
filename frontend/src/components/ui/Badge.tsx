import { Award, Compass, Footprints, Medal, Mic, Rocket, Sparkles, Star, Target, Trophy, Zap, type LucideIcon } from 'lucide-react'
import type { Badge } from '../../lib/types'

const ICONS: Record<string, LucideIcon> = { award: Award, compass: Compass, footprints: Footprints, medal: Medal, mic: Mic, rocket: Rocket, sparkles: Sparkles, star: Star, target: Target, trophy: Trophy, zap: Zap }

export function BadgeIcon({ b, size = 22 }: { b: Badge; size?: number }) {
  const Icon = ICONS[b.icon] ?? Award
  return (
    <span title={b.name} className="inline-flex items-center justify-center rounded-full text-white shrink-0" style={{ width: size, height: size, backgroundColor: b.color }}>
      <Icon style={{ width: size * 0.55, height: size * 0.55 }} aria-hidden="true" />
      <span className="sr-only">{b.name}</span>
    </span>
  )
}
