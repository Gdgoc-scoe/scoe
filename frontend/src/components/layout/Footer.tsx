import { Link } from 'react-router-dom'
import { chapter } from '../../data/site'
import { NAV_ITEMS } from './nav'
import { useSite } from '../../lib/queries'
import { GdgLogo } from '../icons/BrandIcons'
import { PLATFORM_STYLE, SocialIcon } from '../icons/SocialIcon'

/** Black rounded footer with a giant wordmark, in the style of my.moodi.org. */
export function Footer() {
  const site = useSite()
  const campus = site.data?.settings.campus || chapter.collegeFull
  const contact = site.data?.settings.contact_email
  const social = site.data?.social ?? []
  return (
    <footer className="mi-footer relative w-full overflow-hidden">
      <div className="mx-auto w-full max-w-[1600px] px-5 sm:px-10 lg:px-16 pt-14 sm:pt-20 pb-8">
        <div className="grid gap-10 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <p className="font-['Anton',Impact,sans-serif] uppercase text-3xl sm:text-4xl leading-none">Learn. Build.<br />Connect. Lead.</p>
            <p className="mt-4 max-w-sm text-white/70 font-google">{chapter.intro}</p>
          </div>
          <nav aria-label="Footer navigation">
            <p className="font-['Anton',Impact,sans-serif] uppercase tracking-wide text-[#fbbc04] text-lg">Explore</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 font-google font-semibold">
              {NAV_ITEMS.map((item) => <li key={item.to}><Link to={item.to}>{item.label}</Link></li>)}
              <li><Link to="/resources">Resources</Link></li>
              <li><Link to="/privacy">Privacy Policy</Link></li>
              <li><Link to="/terms">Terms &amp; Conditions</Link></li>
            </ul>
          </nav>
          <div>
            <p className="font-['Anton',Impact,sans-serif] uppercase tracking-wide text-[#fbbc04] text-lg">Find us</p>
            <address className="mt-3 not-italic text-white/75 font-google leading-relaxed">{campus}</address>
            {contact && <a href={`mailto:${contact}`} className="mt-2 inline-block font-google font-semibold underline underline-offset-4">{contact}</a>}
            {social.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2.5">
                {social.map((l) => (
                  <li key={l.id}>
                    <a href={l.url} target="_blank" rel="noopener noreferrer" aria-label={PLATFORM_STYLE[l.platform].label}
                      className="grid place-items-center w-11 h-11 rounded-full bg-white text-black border-[3px] border-white hover:bg-[#fbbc04] hover:border-[#fbbc04] transition-transform hover:-translate-y-1">
                      <SocialIcon platform={l.platform} className="w-5 h-5" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="mt-14 sm:mt-20 flex items-end justify-between gap-4 border-t border-white/15 pt-8">
          <p className="mi-wordmark" aria-hidden="true"><span className="mi-name">GDGoC SCOE</span></p>
          <GdgLogo className="w-14 h-14 sm:w-24 sm:h-24 mb-1 shrink-0" />
        </div>
        <p className="mt-6 text-xs text-white/50 font-google">GDG On Campus SCOE is a student-led community. Google, Google Developer Groups and related marks are trademarks of Google LLC; this site is not an official Google product.</p>
      </div>
      <div className="h-3 grid grid-cols-4" aria-hidden="true"><span className="bg-[#4285f4]" /><span className="bg-[#ea4335]" /><span className="bg-[#fbbc04]" /><span className="bg-[#34a853]" /></div>
    </footer>
  )
}
