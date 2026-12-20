import { Link } from 'react-router-dom'
import { GdgLogo } from '../icons/BrandIcons'
import { AccountMenu } from '../../../components/layout/AccountMenu'
import { ThemeToggle } from '../ui/ThemeToggle'
import { chapter } from '../../data/site'
import './CommunityHeader.css'

export function Header() {
  return (
    <header className="community-header relative z-40 flex w-full items-center justify-between gap-3 select-none">
      <Link to="/" className="flex min-w-0 items-center" aria-label="GDG on Campus SCOE — home">
        <GdgLogo className="mr-2 h-10 w-10 shrink-0 sm:h-11 sm:w-11" />
        <div className="flex min-w-0 flex-col justify-center leading-tight">
          <span className="text-[13.5px] font-semibold tracking-tight text-[#3c4043] dark:text-neutral-100 sm:text-base">Google Developer Groups</span>
          <span className="flex flex-nowrap items-center gap-1 whitespace-nowrap text-[10px] font-medium tracking-tight text-neutral-600 dark:text-neutral-400 sm:gap-1.5 sm:text-xs">
            <span className="shrink-0 font-semibold text-[#1a73e8] dark:text-[#8ab4f8]">On Campus</span>
            <span className="shrink-0 text-neutral-400 dark:text-neutral-600">•</span>
            <span className="truncate">{chapter.college}</span>
          </span>
        </div>
      </Link>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <AccountMenu />
      </div>
    </header>
  )
}
