import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, ExternalLink, FileText, FolderGit2, Newspaper } from 'lucide-react'
import type { Resource } from '../../lib/types'
import { EmptyState } from '../ui/PageHeaders'

const HEX = '50 3, 93 27, 93 73, 50 97, 7 73, 7 27'
const TITLE = [
  ['R', '#4285f4'],
  ['e', '#ea4335'],
  ['s', '#fbbc05'],
  ['o', '#4285f4'],
  ['u', '#34a853'],
  ['r', '#ea4335'],
  ['c', '#fbbc05'],
  ['e', '#4285f4'],
  ['s', '#34a853'],
] as const

export const KIND = {
  learning: { label: 'Learning', Icon: BookOpen, color: '#4285f4' },
  documentation: { label: 'Docs', Icon: FileText, color: '#34a853' },
  project: { label: 'Project', Icon: FolderGit2, color: '#fbbc05' },
  publication: { label: 'Publication', Icon: Newspaper, color: '#ea4335' },
} as const

function HexStack({ hex, block }: { hex: string; block: string }) {
  return (
    <div className="flex flex-col items-center gap-1 group transition-transform duration-300 hover:-translate-y-1.5 hover:scale-105" aria-hidden="true">
      <svg className="w-10 h-10 sm:w-12 sm:h-12 drop-shadow-xs transition-transform duration-300 group-hover:rotate-12" style={{ color: hex }} viewBox="0 0 100 100" fill="currentColor">
        <polygon points={HEX} />
      </svg>
      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl shadow-xs" style={{ backgroundColor: block }} />
    </div>
  )
}

/** Section 8 — learning resources, docs, project showcases and publications (admin-managed). */
export function ResourcesSection({ resources }: { resources: Resource[] }) {
  return (
    <section id="resources" className="reveal w-full py-16 sm:py-24 select-none overflow-hidden relative border-t border-neutral-200/80 dark:border-neutral-800">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center text-center mb-10 sm:mb-14">
          <div className="flex items-end justify-center gap-3.5 sm:gap-5 mb-5">
            <HexStack hex="#00e676" block="#00e676" />
            <HexStack hex="#ff6e40" block="#f48fb1" />
          </div>
          <div className="flex items-center justify-center gap-3 sm:gap-6 w-full max-w-2xl">
            <div className="h-px bg-neutral-300 dark:bg-neutral-700 flex-1" />
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight uppercase flex items-center gap-0.5 sm:gap-1 font-google" aria-label="Resources">
              {TITLE.map(([c, color], i) => (
                <span key={i} style={{ color }} aria-hidden="true">
                  {c}
                </span>
              ))}
            </h2>
            <div className="h-px bg-neutral-300 dark:bg-neutral-700 flex-1" />
          </div>
          <p className="mt-4 text-sm text-ink-2 max-w-lg">Hand-picked learning tracks, chapter documentation, member projects and publications.</p>
        </div>

        {resources.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {resources.slice(0, 8).map((r, i) => {
              const k = KIND[r.kind]
              return (
                <a
                  key={r.id}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`reveal stagger-${(i % 4) + 1} group flex flex-col rounded-2xl sm:rounded-3xl border border-line bg-surface p-4 sm:p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:-translate-y-1.5 hover:shadow-[0_12px_28px_-8px_rgba(66,133,244,0.18)] hover:border-[#4285f4]/50 transition-all duration-300`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold border border-line bg-surface-2 text-ink-2">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: k.color }} />
                      {k.label}
                    </span>
                    <ExternalLink className="w-4 h-4 text-ink-3 group-hover:text-ink transition-colors" />
                  </div>
                  <h3 className="mt-3 font-bold text-ink leading-snug">{r.title}</h3>
                  {r.provider && <p className="text-[11px] font-semibold text-ink-3 mt-0.5">{r.provider}{r.level ? ` · ${r.level}` : ''}</p>}
                  <p className="mt-2 text-xs sm:text-[13px] text-ink-2 leading-relaxed line-clamp-3">{r.description}</p>
                </a>
              )
            })}
          </div>
        ) : (
          <EmptyState title="No resources published yet">Learning tracks, documentation and member projects will be listed here.</EmptyState>
        )}

        <div className="mt-10 flex justify-center">
          <Link to="/resources" className="btn-secondary inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-ink text-sm font-semibold">
            Browse all resources <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}
