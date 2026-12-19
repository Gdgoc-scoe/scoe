import { Link } from 'react-router-dom'
import { GdgLogo } from '../icons/BrandIcons'
import { AccountMenu } from './AccountMenu'
import { chapter } from '../../data/site'

export function Header() {
  return (
    <header className="relative z-40 w-full px-4 sm:px-8 lg:px-12 pt-3 sm:pt-5 pb-1 sm:pb-2 flex items-center justify-between gap-3 select-none">
      <Link to="/" className="flex items-center min-w-0" aria-label="GDG on Campus SCOE — home">
        <GdgLogo className="h-10 w-10 sm:w-11 mr-2 shrink-0" />
        <div className="flex flex-col justify-center leading-tight min-w-0">
          <span className="text-[13.5px] sm:text-[16px] font-semibold tracking-tight text-[#3c4043] dark:text-neutral-100">Google Developer Groups</span>
          <span className="text-[10px] sm:text-[12px] font-medium text-neutral-600 dark:text-neutral-400 tracking-tight flex items-center gap-1 sm:gap-1.5 flex-nowrap whitespace-nowrap">
            <span className="text-[#1a73e8] dark:text-[#8ab4f8] font-semibold shrink-0">On Campus</span>
            <span className="text-neutral-400 dark:text-neutral-600 shrink-0">•</span>
            <span className="truncate">{chapter.college}</span>
          </span>
        </div>
      </Link>
      <AccountMenu />
    </header>
  )
}
