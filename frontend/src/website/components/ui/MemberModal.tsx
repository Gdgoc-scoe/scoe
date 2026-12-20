import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Mail, X } from 'lucide-react'
import { domainByKey, type Member } from '../../data/team'
import { Avatar } from './Avatar'
import { GithubIcon, LinkedinIcon } from '../icons/BrandIcons'
import { useScrollLock } from '../../lib/hooks'

/** Profile dialog — split panel like the reference (portrait left, introduction right). */
export function MemberModal({ member, onClose }: { member: Member | null; onClose: () => void }) {
  useScrollLock(!!member)
  useEffect(() => {
    if (!member) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [member, onClose])

  if (!member) return null
  const d = domainByKey[member.domain]
  const links = member.links ?? {}

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-label={member.name}>
      <button type="button" aria-label="Close profile" onClick={onClose} className="absolute inset-0 bg-neutral-900/45 backdrop-blur-[3px] cursor-default page-fade-enter" />
      <div data-lenis-prevent className="page-fade-enter relative w-full sm:max-w-3xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141518] border border-neutral-900 dark:border-neutral-700 shadow-[0_30px_80px_rgba(0,0,0,0.3)] grid sm:grid-cols-[0.9fr_1.1fr]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-neutral-900 hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="p-4 sm:p-5 bg-[#f3f7fe] dark:bg-[#161b24] flex flex-col">
          <Avatar member={member} className="w-full aspect-[4/5]" />
          <h3 className="mt-4 text-2xl font-bold text-neutral-900 dark:text-white tracking-tight leading-tight">{member.name}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full px-3 py-1 text-xs font-bold border border-neutral-900 dark:border-neutral-600 text-white" style={{ backgroundColor: d.color }}>
              {member.domain === 'organizers' ? 'Organiser' : member.isLead ? 'Lead' : d.short}
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">{member.year ?? d.name}</span>
          </div>
        </div>
        <div className="p-5 sm:p-8 flex flex-col justify-center">
          <span className="text-[11px] font-bold tracking-[0.14em] text-[#1a73e8] dark:text-[#8ab4f8] uppercase">Introduction</span>
          <p className="mt-3 text-[15px] sm:text-base text-neutral-800 dark:text-neutral-200 leading-relaxed">
            {member.bio ?? `${member.role} in the ${d.name} domain of GDG On Campus SCOE.`}
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-3">
              <dt className="text-neutral-500 dark:text-neutral-400 font-semibold">Role</dt>
              <dd className="mt-0.5 text-neutral-900 dark:text-white font-bold">{member.role}</dd>
            </div>
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-3">
              <dt className="text-neutral-500 dark:text-neutral-400 font-semibold">Domain</dt>
              <dd className="mt-0.5 text-neutral-900 dark:text-white font-bold">{d.name}</dd>
            </div>
          </dl>
          {(links.github || links.linkedin || links.email) && (
            <div className="mt-6 flex items-center gap-2">
              {links.github && (
                <a href={links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="w-9 h-9 rounded-full border border-neutral-300 dark:border-neutral-600 flex items-center justify-center hover:bg-neutral-900 hover:text-white transition-colors">
                  <GithubIcon className="w-4 h-4" />
                </a>
              )}
              {links.linkedin && (
                <a href={links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="w-9 h-9 rounded-full border border-neutral-300 dark:border-neutral-600 flex items-center justify-center hover:bg-neutral-900 hover:text-white transition-colors">
                  <LinkedinIcon className="w-4 h-4" />
                </a>
              )}
              {links.email && (
                <a href={`mailto:${links.email}`} aria-label="Email" className="w-9 h-9 rounded-full border border-neutral-300 dark:border-neutral-600 flex items-center justify-center hover:bg-neutral-900 hover:text-white transition-colors">
                  <Mail className="w-4 h-4" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
