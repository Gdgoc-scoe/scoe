import { NavLink } from 'react-router-dom'
import { CalendarDays, Gamepad2, House, Layers, Trophy, Users } from 'lucide-react'
import { navItems } from '../../data/site'
import { cn } from '../../lib/cn'

const icons = { home: House, users: Users, calendar: CalendarDays, trophy: Trophy, arena: Gamepad2, layers: Layers }

const accents = {
  blue: 'bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1f3354] dark:text-[#8ab4f8]',
  red: 'bg-[#fce8e6] text-[#d93025] dark:bg-[#4a1f1c] dark:text-[#f28b82]',
  yellow: 'bg-[#fef7e0] text-[#b06000] dark:bg-[#43360f] dark:text-[#fdd663]',
  green: 'bg-[#e6f4ea] text-[#188038] dark:bg-[#173d24] dark:text-[#81c995]',
} as const

/** Floating bottom dock with the four-colour gradient ring. */
export function BottomNav() {
  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-4 left-1/2 z-50 w-auto max-w-[94vw] -translate-x-1/2 sm:bottom-6 sm:max-w-none"
    >
      <div className="relative p-[1.5px] sm:p-[2px] rounded-full bg-linear-to-r from-[#4285F4] via-[#EA4335] via-[#FBBC05] to-[#34A853] shadow-[0_8px_28px_rgba(32,33,36,0.14),0_2px_10px_rgba(66,133,244,0.16)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-0.5 sm:gap-1 bg-white dark:bg-[#141518] text-neutral-800 dark:text-neutral-200 px-1 py-1.5 sm:px-2 sm:py-1.5 rounded-full overflow-hidden">
          {navItems.map((item) => {
            const Icon = icons[item.icon]
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex min-w-[46px] shrink-0 select-none flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-full px-1.5 py-2 text-[8.5px] font-medium tracking-tight transition-all duration-300 ease-out cursor-pointer sm:min-w-0 sm:flex-row sm:gap-1.5 sm:px-3.5 sm:text-[13px]',
                    isActive
                      ? cn(accents[item.accent], 'font-semibold shadow-xs scale-[1.04]')
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100/80 dark:hover:bg-neutral-800 active:scale-90',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn('w-[17px] h-[17px] shrink-0 transition-colors', !isActive && 'text-neutral-500 dark:text-neutral-400')}
                      strokeWidth={isActive ? 2.3 : 1.9}
                    />
                    <span className="leading-tight">{item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
