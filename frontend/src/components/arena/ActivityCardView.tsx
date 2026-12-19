import { Link } from 'react-router-dom'
import { ArrowRight, ExternalLink, FileText, ListChecks, Timer } from 'lucide-react'
import type { ActivityCard } from '../../lib/types'
import { fmtDateTime } from '../../lib/format'
import { cn } from '../../lib/cn'

export const KIND_META = {
  quiz: { label: 'Quiz', Icon: ListChecks, color: '#4285f4', tint: 'bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1f3354] dark:text-[#8ab4f8]' },
  submission: { label: 'Challenge', Icon: FileText, color: '#ea4335', tint: 'bg-[#fce8e6] text-[#d93025] dark:bg-[#4a1f1c] dark:text-[#f28b82]' },
  external: { label: 'AI Playground', Icon: ExternalLink, color: '#34a853', tint: 'bg-[#e6f4ea] text-[#188038] dark:bg-[#173d24] dark:text-[#81c995]' },
} as const

export const STATE_META = {
  live: { label: 'Live', cls: 'bg-[#fce8e6] text-[#d93025] dark:bg-[#4a1f1c] dark:text-[#f28b82]', dot: 'bg-[#ea4335] animate-pulse' },
  scheduled: { label: 'Upcoming', cls: 'bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1f3354] dark:text-[#8ab4f8]', dot: 'bg-[#4285f4]' },
  ended: { label: 'Completed', cls: 'bg-surface-2 text-ink-2', dot: 'bg-neutral-400' },
  inactive: { label: 'Paused', cls: 'bg-surface-2 text-ink-3', dot: 'bg-neutral-400' },
} as const

export function ActivityCardView({ a, showEvent = true }: { a: ActivityCard; showEvent?: boolean }) {
  const k = KIND_META[a.kind]
  const s = STATE_META[a.state]
  return (
    <Link
      to={`/arena/${a.slug}`}
      className="group relative flex flex-col rounded-2xl sm:rounded-3xl border border-line bg-surface p-4 sm:p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_12px_28px_-8px_rgba(66,133,244,0.18)] hover:border-[#4285f4]/50"
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold', k.tint)}>
          <k.Icon className="w-3.5 h-3.5" /> {k.label}
        </span>
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold', s.cls)}>
          <span className={cn('w-1.5 h-1.5 rounded-full', s.dot)} /> {s.label}
        </span>
      </div>
      <h3 className="font-bold text-ink leading-snug text-[15px] sm:text-base">{a.title}</h3>
      {showEvent && a.event_title && <p className="text-[11px] font-semibold text-ink-3 mt-0.5">{a.event_title}</p>}
      <p className="mt-2 text-xs sm:text-[13px] text-ink-2 leading-relaxed line-clamp-2 flex-1">{a.summary || 'Open to see the instructions.'}</p>
      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between gap-2 text-[11.5px] text-ink-3">
        <span className="flex items-center gap-1.5">
          {a.kind === 'quiz' && a.time_limit_seconds ? (
            <>
              <Timer className="w-3.5 h-3.5" /> {Math.round(a.time_limit_seconds / 60)} min · {a.question_count} questions
            </>
          ) : a.state === 'scheduled' && a.starts_at ? (
            <>Opens {fmtDateTime(a.starts_at)}</>
          ) : a.ends_at && a.state === 'live' ? (
            <>Closes {fmtDateTime(a.ends_at)}</>
          ) : a.state === 'ended' ? (
            <>{a.results_published ? 'Results published' : 'Results pending'}</>
          ) : (
            <>Open now</>
          )}
        </span>
        <ArrowRight className="w-4 h-4 text-accent group-hover:translate-x-0.5 transition-transform" />
      </div>
    </Link>
  )
}
