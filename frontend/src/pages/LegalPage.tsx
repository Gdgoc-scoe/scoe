import { CenteredPageHeader } from '../components/ui/PageHeaders'
import { useSite } from '../lib/queries'

const UPDATED = '19 December 2026'

/**
 * Plain-language policies for a student community site. Organisers should review these with
 * the college before launch — they describe what this codebase actually does with data.
 */
export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const site = useSite()
  const contact = site.data?.settings.contact_email
  const contactLine = contact ? (
    <>email <a className="text-accent underline" href={`mailto:${contact}`}>{contact}</a></>
  ) : (
    <>message the organisers through our community channels listed in the footer</>
  )
  const h2 = 'mt-8 text-xl font-bold text-ink'
  const p = 'mt-2 text-[15px] leading-relaxed text-ink-2'
  return (
    <div className="w-full">
      <CenteredPageHeader eyebrow={`Last updated ${UPDATED}`} title={kind === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'} subtitle="GDG On Campus — Sinhgad College of Engineering" />
      <article className="max-w-3xl mx-auto px-5 pb-20">
        {kind === 'privacy' ? (
          <>
            <p className={p}>This policy explains what this website collects and why. You can browse the public pages without an account.</p>
            <h2 className={h2}>What we collect</h2>
            <p className={p}>If you create an account: your name, username, email address, an optional profile picture and GitHub link, and a securely hashed password (or the account ID from Google or GitHub if you sign in with them). When you take part: event registrations, Arena submissions and answers, scores, points and achievements.</p>
            <h2 className={h2}>How we use it</h2>
            <p className={p}>To run events and Arena activities, calculate scores, show leaderboards and your profile, and let organisers manage registrations and results. We do not sell your data or use it for advertising.</p>
            <h2 className={h2}>What is public</h2>
            <p className={p}>Your name, username, profile picture, GitHub link, points, achievements, the events you registered for and your Arena results are visible on leaderboards and your public profile. Your email address is visible only to you and the chapter’s organisers.</p>
            <h2 className={h2}>Cookies</h2>
            <p className={p}>We use one essential cookie to keep you signed in, and a short-lived one during Google/GitHub sign-in. Your theme choice is stored in your browser. No tracking or advertising cookies.</p>
            <h2 className={h2}>Your choices</h2>
            <p className={p}>You can edit your profile at any time. To have your account and data deleted, {contactLine}.</p>
          </>
        ) : (
          <>
            <p className={p}>By creating an account or taking part in Arena activities you agree to these terms.</p>
            <h2 className={h2}>Fair play</h2>
            <p className={p}>Take part honestly. Don’t share quiz answers during an activity, use multiple accounts, automate submissions or try to interfere with the site. Organisers may remove points, results or accounts that break these rules.</p>
            <h2 className={h2}>Your submissions</h2>
            <p className={p}>You keep ownership of what you submit. You allow the chapter to review it for scoring and to show it at the event or in recaps unless you ask us not to.</p>
            <h2 className={h2}>Results</h2>
            <p className={p}>Scores are calculated by the server or by organisers. Organisers’ decisions on results are final, but you can ask them to review a mistake.</p>
            <h2 className={h2}>Conduct</h2>
            <p className={p}>All events and community spaces follow the Google Developer Groups Community Guidelines. Be respectful and inclusive.</p>
            <h2 className={h2}>About this site</h2>
            <p className={p}>This is a student-run community website. Google, Google Developer Groups and related marks are trademarks of Google LLC. This site is not an official Google product. Questions? {contact ? <>Email <a className="text-accent underline" href={`mailto:${contact}`}>{contact}</a>.</> : 'Reach the organisers through our community channels.'}</p>
          </>
        )}
      </article>
    </div>
  )
}
