import { Link } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { chapter } from '../../data/site'
import { useSite } from '../../lib/queries'
import { NAV_ITEMS } from './BottomNav'
import { PLATFORM_STYLE, SocialIcon } from '../icons/SocialIcon'

const HEX = '50 3, 93 27, 93 73, 50 97, 7 73, 7 27'

export function Footer() {
  const site = useSite()
  const social = site.data?.social ?? []
  const contact = site.data?.settings.contact_email
  const campus = site.data?.settings.campus || chapter.collegeFull
  return (
    <footer className="reveal w-full bg-white dark:bg-[#0b0c0e] select-none border-t border-neutral-200/80 dark:border-neutral-800 pt-12 pb-28 sm:pb-32">
      <div className="w-full px-4 sm:px-8 md:px-12 lg:px-16">
        <div className="w-full flex items-end justify-between px-1 sm:px-2 overflow-x-auto scrollbar-none pb-0">
          <div className="flex items-end gap-3 sm:gap-5 shrink-0">
            <div className="footer-shape-1 flex flex-col items-center gap-1 group cursor-pointer transition-transform duration-500 hover:-translate-y-3 hover:scale-110 active:scale-95">
              <svg className="w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 text-[#00e676] transition-transform duration-300 group-hover:rotate-12" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
                <polygon points={HEX} />
              </svg>
              <div className="w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-[#00e676] rounded-2xl sm:rounded-3xl shadow-xs transition-transform duration-300 group-hover:scale-105" />
            </div>
            <div className="footer-shape-2 flex flex-col items-center gap-1 group cursor-pointer transition-transform duration-500 hover:-translate-y-3 hover:-rotate-6 hover:scale-110 active:scale-95">
              <svg className="w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 text-[#ff6e40] transition-transform duration-300 group-hover:-rotate-12" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
                <polygon points={HEX} />
              </svg>
              <div className="w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-[#f48fb1] rounded-2xl sm:rounded-3xl shadow-xs transition-transform duration-300 group-hover:scale-105" />
            </div>
          </div>
          <div className="flex items-end gap-2.5 sm:gap-4 shrink-0 ml-6">
            <div className="footer-shape-3 group cursor-pointer transition-transform duration-500 hover:-translate-y-3 hover:scale-110 active:scale-95">
              <svg className="w-16 h-16 sm:w-24 sm:h-24 md:w-28 md:h-28 text-[#ffca28] transition-transform duration-500 group-hover:rotate-45" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
                <circle cx="32" cy="50" r="22" />
                <circle cx="68" cy="50" r="22" />
                <circle cx="50" cy="32" r="22" />
                <circle cx="50" cy="68" r="22" />
                <rect x="32" y="32" width="36" height="36" rx="6" />
              </svg>
            </div>
            <div className="footer-shape-4 flex items-end group cursor-pointer transition-transform duration-500 hover:-translate-y-3 active:scale-95">
              <div className="w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-[#4285f4] rounded-full shadow-xs transition-transform duration-500 group-hover:scale-105 group-hover:-translate-x-1" />
              <div className="w-14 h-14 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-[#4285f4] rounded-full shadow-xs -ml-0.5 sm:-ml-1 transition-transform duration-500 group-hover:scale-110 group-hover:translate-x-1" />
            </div>
          </div>
        </div>

        <div className="w-full h-px bg-neutral-300/80 dark:bg-neutral-800 mb-4 sm:mb-6" />

        <div className="w-full my-3 sm:my-5 flex items-center justify-start overflow-visible">
          <svg viewBox="0 0 628 82" className="footer-headline-svg w-full h-auto select-none overflow-visible" fill="none" role="img" aria-label="GDG on Campus">
            <text x="0" y="68" fontFamily="'Product Sans', 'Google Sans', sans-serif" fontWeight="700" fontSize="84" letterSpacing="-2" textLength="622" lengthAdjust="spacingAndGlyphs">
              <tspan fill="#4285f4">G</tspan>
              <tspan fill="#ea4335">D</tspan>
              <tspan fill="#fbbc04">G</tspan>
              <tspan className="fill-[#70757a] dark:fill-[#9aa0a6]"> on </tspan>
              <tspan fill="#4285f4">C</tspan>
              <tspan fill="#ea4335">a</tspan>
              <tspan fill="#fbbc04">m</tspan>
              <tspan fill="#4285f4">p</tspan>
              <tspan fill="#34a853">u</tspan>
              <tspan fill="#ea4335">s</tspan>
            </text>
          </svg>
        </div>

        <div className="w-full h-px bg-neutral-200 dark:bg-neutral-800 mt-6 sm:mt-10 mb-5" />

        <div className="w-full grid gap-6 md:grid-cols-[1.2fr_1fr_1fr] text-xs sm:text-[13px] text-neutral-600 dark:text-neutral-400 font-medium px-1">
          <div className="space-y-2">
            <p className="font-bold text-ink">GDG On Campus · SCOE</p>
            <p>{campus}</p>
            {contact && (
              <a href={`mailto:${contact}`} className="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-[#8ab4f8] transition-colors">
                <Mail className="w-3.5 h-3.5" /> {contact}
              </a>
            )}
            <p className="text-[11px] text-ink-3 max-w-sm leading-relaxed">
              A student-led community. Google, Google Developer Groups and related marks are trademarks of Google LLC; this site is not an official Google product.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-2">
            <p className="font-bold text-ink">Explore</p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 w-max">
              {NAV_ITEMS.map((n) => (
                <Link key={n.to} to={n.to} className="hover:text-blue-600 dark:hover:text-[#8ab4f8] transition-colors">
                  {n.label}
                </Link>
              ))}
              <Link to="/resources" className="hover:text-blue-600 dark:hover:text-[#8ab4f8] transition-colors">Resources</Link>
              <Link to="/privacy" className="hover:text-blue-600 dark:hover:text-[#8ab4f8] transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-blue-600 dark:hover:text-[#8ab4f8] transition-colors">Terms &amp; Conditions</Link>
            </div>
          </nav>
          <div className="flex flex-col gap-2">
            <p className="font-bold text-ink">Follow</p>
            <div className="flex flex-wrap gap-2">
              {social.map((s) => (
                <a
                  key={s.id}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${PLATFORM_STYLE[s.platform].label} ${s.handle}`}
                  className={`w-9 h-9 rounded-xl ${PLATFORM_STYLE[s.platform].bg} text-white flex items-center justify-center hover:-translate-y-0.5 transition-transform`}
                >
                  <SocialIcon platform={s.platform} className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
