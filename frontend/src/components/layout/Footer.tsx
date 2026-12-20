import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { chapter } from '../../data/site'
import { NAV_ITEMS } from './BottomNav'
import { useSite } from '../../lib/queries'
import './Footer.css'

const strokes = [
  { d: 'M40 9 L18 25', color: '#ea4335' },
  { d: 'M18 25 L40 41', color: '#4285f4' },
  { d: 'M60 9 L82 25', color: '#34a853' },
  { d: 'M82 25 L60 41', color: '#fbbc04' },
]

function FooterMark({ draw }: { draw: boolean }) {
  return (
    <svg className={`footer-stroke-mark${draw ? ' is-drawing' : ''}`} viewBox="8 0 84 50" role="img" aria-label="GDG brackets">
      {strokes.map(({ d, color }, i) => (
        <path key={color} d={d} pathLength={1} stroke={color} style={{ animationDelay: `${i * 0.12}s` }} />
      ))}
    </svg>
  )
}

export function Footer() {
  const site = useSite()
  const campus = site.data?.settings.campus || chapter.collegeFull
  const contact = site.data?.settings.contact_email
  const bottom = useRef<HTMLSpanElement>(null)
  const [draw, setDraw] = useState(false)

  useEffect(() => {
    const element = bottom.current
    if (!element) return
    if (!('IntersectionObserver' in window)) {
      setDraw(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setDraw(entry.isIntersecting)
    }, { rootMargin: '0px 0px 64px 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <footer className="chapter-footer relative w-full border-t border-neutral-200/80 pb-24 pt-8 dark:border-neutral-800 sm:pb-28 sm:pt-12">
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 md:px-12 lg:px-16">
        <div className="footer-brand-panel">
          <div className="footer-brand-copy">
            <div className="footer-brand-label"><span /> SCOE Chapter</div>
            <div className="footer-brand-title">GDG on Campus</div>
            <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400 sm:text-base">{campus}</p>
          </div>
          <FooterMark draw={draw} />
        </div>
        <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-neutral-300/60 pt-5 text-xs font-medium text-neutral-600 dark:border-neutral-800 dark:text-neutral-400 sm:flex-row sm:text-[13px]">
          <span>GDGoC · SCOE</span>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {NAV_ITEMS.map((item) => <Link key={item.to} to={item.to} className="transition-colors hover:text-blue-600 dark:hover:text-[#8ab4f8]">{item.label}</Link>)}
          </nav>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-600 dark:text-neutral-400">
          {contact && <a href={`mailto:${contact}`} className="hover:underline">{contact}</a>}
          {site.data?.social.map((link) => <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{link.platform}</a>)}
          <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
          <Link to="/terms" className="hover:underline">Terms &amp; Conditions</Link>
        </div>
      </div>
      <span ref={bottom} className="pointer-events-none absolute bottom-0 left-0 h-px w-px" aria-hidden="true" />
    </footer>
  )
}
