import { NavLink } from 'react-router-dom'
import { Calendar, Gamepad2, Gift, House, Info, Trophy } from 'lucide-react'
import { cn } from '../../lib/cn'

export const NAV_ITEMS = [
  { to: '/', label: 'Home', Icon: House, end: true },
  { to: '/events', label: 'Events', Icon: Calendar, end: false },
  { to: '/arena', label: 'Arena', Icon: Gamepad2, end: false },
  { to: '/leaderboard', label: 'Leaderboard', Icon: Trophy, end: false },
  { to: '/rewards', label: 'Rewards', Icon: Gift, end: false },
  { to: '/about', label: 'About', Icon: Info, end: false },
] as const

/**
 * Floating glass pill with the blue → yellow → green outline.
 * Pages reserve space at the bottom (Layout's pb) so it never covers content.
 */
export function BottomNav() {
  return (
    <nav aria-label="Main" className="fixed bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-16px)]">
      <div className="p-[1.5px] sm:p-[2px] rounded-full bg-linear-to-r from-[#4285F4] via-[#FBBC05] to-[#34A853] shadow-[0_8px_28px_rgba(32,33,36,0.14),0_2px_10px_rgba(66,133,244,0.16)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.55)]">
        <ul className="flex items-center gap-0 min-[361px]:gap-0.5 sm:gap-1 rounded-full bg-glass backdrop-blur-xl backdrop-saturate-150 px-1 py-1 sm:px-2 sm:py-1.5">
          {NAV_ITEMS.map(({ to, label, Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-full whitespace-nowrap select-none transition-all duration-300 ease-out',
                    'min-w-[56px] px-1.5 py-1.5 sm:min-w-0 sm:px-3.5 sm:py-2 text-[10px] sm:text-[13px] tracking-tight',
                    // six tabs: tighten only on narrow phones so every label fits (320px and up)
                    'max-[420px]:min-w-0 max-[420px]:px-[7px] max-[360px]:px-[5px] max-[360px]:text-[9px]',
                    isActive
                      ? 'bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#4285f4]/20 dark:text-[#8ab4f8] font-semibold shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400 font-medium hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 active:scale-95',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="w-[18px] h-[18px] sm:w-[17px] sm:h-[17px] shrink-0" strokeWidth={isActive ? 2.3 : 1.9} aria-hidden="true" />
                    <span className="leading-tight">{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
