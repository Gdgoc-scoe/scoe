import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme, type ThemePreference } from '../../lib/theme'
import { cn } from '../../lib/cn'

const options: Array<{ value: ThemePreference; label: string; Icon: typeof Sun }> = [
  { value: 'light', label: 'Light theme', Icon: Sun },
  { value: 'dark', label: 'Dark theme', Icon: Moon },
  { value: 'system', label: 'Use system theme', Icon: Monitor },
]

/** Three-state Light / Dark / System switch styled like the reference's pill controls. */
export function ThemeToggle() {
  return (
    <>
      <CycleButton />
      <Segmented />
    </>
  )
}

/** Phones: one button that cycles Light → Dark → System, keeping the header uncluttered. */
function CycleButton() {
  const { preference, setPreference } = useTheme()
  const i = options.findIndex((o) => o.value === preference)
  const current = options[i]!
  const next = options[(i + 1) % options.length]!
  return (
    <button
      type="button"
      onClick={() => setPreference(next.value)}
      aria-label={`${current.label} (tap for ${next.label.toLowerCase()})`}
      title={current.label}
      className="sm:hidden shrink-0 w-9 h-9 rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-[#1a73e8] dark:text-[#8ab4f8] flex items-center justify-center active:scale-90 transition-transform shadow-[0_2px_10px_rgba(0,0,0,0.04)]"
    >
      <current.Icon className="w-4 h-4" strokeWidth={2.2} />
    </button>
  )
}

function Segmented() {
  const { preference, setPreference } = useTheme()
  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className="hidden sm:inline-flex shrink-0 items-center gap-0.5 p-1 rounded-full border border-neutral-200 bg-white/90 dark:bg-neutral-900/90 dark:border-neutral-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)]"
    >
      {options.map(({ value, label, Icon }) => {
        const active = preference === value
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => setPreference(value)}
            className={cn(
              'w-8 h-8 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all duration-300 active:scale-90 cursor-pointer',
              active
                ? 'bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1f3354] dark:text-[#8ab4f8] shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800',
            )}
          >
            <Icon className="w-4 h-4" strokeWidth={active ? 2.3 : 1.9} />
          </button>
        )
      })}
    </div>
  )
}
