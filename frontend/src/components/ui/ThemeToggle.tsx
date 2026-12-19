import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme, type ThemePreference } from '../../lib/theme'
import { useAuth } from '../../lib/auth'
import { api } from '../../lib/api'
import { cn } from '../../lib/cn'

export const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; Icon: typeof Sun }> = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
]

/** System / Light / Dark selector. Saves locally and, when signed in, to the profile. */
export function ThemeSelector({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const { preference, setPreference } = useTheme()
  const { user, setUser } = useAuth()
  const choose = (v: ThemePreference) => {
    setPreference(v)
    if (user && user.theme_preference !== v) {
      api.patch<typeof user>('/me', { theme_preference: v }).then(setUser).catch(() => {})
    }
  }
  return (
    <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-3 gap-1 p-1 rounded-full border border-line bg-surface-2">
      {THEME_OPTIONS.map(({ value, label, Icon }) => {
        const active = preference === value
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => choose(value)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-all cursor-pointer',
              size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-[13px]',
              active ? 'bg-accent-soft text-accent shadow-xs' : 'text-ink-2 hover:text-ink hover:bg-surface',
            )}
          >
            <Icon className="w-3.5 h-3.5" strokeWidth={active ? 2.3 : 1.9} />
            {label}
          </button>
        )
      })}
    </div>
  )
}
