import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ProfileStats } from '../../lib/types'
import { fmtDate } from '../../lib/format'
import { BadgeIcon } from '../ui/Badge'
import { KIND_META } from '../arena/ActivityCardView'

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5">
      <h2 className="text-base font-extrabold text-ink mb-3">{title}</h2>
      {children}
    </section>
  )
}

export function StatTiles({ s }: { s: ProfileStats }) {
  const tiles = [
    { label: 'Total points', value: s.total_points, color: '#4285f4' },
    { label: 'Leaderboard rank', value: s.rank ? `#${s.rank}` : '—', color: '#ea4335' },
    { label: 'Events joined', value: s.events.length, color: '#fbbc05' },
    { label: 'Achievements', value: s.achievements.length, color: '#34a853' },
  ]
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-2xl border border-line bg-surface p-4 border-t-[3px]" style={{ borderTopColor: t.color }}>
          <div className="text-2xl sm:text-3xl font-bold tracking-tight text-ink tabular-nums">{t.value}</div>
          <div className="mt-1 text-xs font-bold text-ink-2">{t.label}</div>
        </div>
      ))}
    </div>
  )
}

export function ProfileStatsView({ s, showHistory }: { s: ProfileStats; showHistory?: boolean }) {
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Panel title="Achievements">
        {s.achievements.length ? (
          <ul className="grid sm:grid-cols-2 gap-2.5">
            {s.achievements.map((a) => (
              <li key={a.code} className="flex items-center gap-3 rounded-2xl border border-line p-3">
                <BadgeIcon b={a} size={34} />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink">{a.name}</span>
                  <span className="block text-xs text-ink-3">{a.description}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">Complete an Arena activity to earn your first badge.</p>
        )}
      </Panel>
      <Panel title="Quiz & competition results">
        {s.attempts.length ? (
          <ul className="divide-y divide-line">
            {s.attempts.map((a, i) => (
              <li key={`${a.activity_id}-${i}`} className="py-2.5 flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <Link to={`/arena/${a.activity_slug}`} className="block truncate text-sm font-bold text-ink hover:underline">{a.activity_title}</Link>
                  <span className="block text-xs text-ink-3">{KIND_META[a.kind].label}{a.event_title ? ` · ${a.event_title}` : ''}</span>
                </span>
                <span className="text-sm font-bold text-ink tabular-nums shrink-0">{a.score != null ? `${a.score}/${a.max_score}` : 'Awaiting score'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">No Arena activity yet. <Link to="/arena" className="text-accent font-semibold">Visit the Arena</Link></p>
        )}
      </Panel>
      <Panel title="Events">
        {s.events.length ? (
          <ul className="divide-y divide-line">
            {s.events.map((e) => (
              <li key={e.event_slug} className="py-2.5 flex items-center justify-between gap-3">
                <Link to={`/events/${e.event_slug}`} className="truncate text-sm font-bold text-ink hover:underline">{e.event_title}</Link>
                <span className="text-xs text-ink-3 shrink-0">{fmtDate(e.starts_at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">No event registrations yet. <Link to="/events" className="text-accent font-semibold">Browse events</Link></p>
        )}
      </Panel>
      {showHistory && (
        <Panel title="Points history">
          {s.history.length ? (
            <ul className="divide-y divide-line max-h-80 overflow-y-auto" data-lenis-prevent>
              {s.history.map((h, i) => (
                <li key={i} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{h.reason}</span>
                    <span className="block text-xs text-ink-3">{fmtDate(h.created_at)}</span>
                  </span>
                  <span className="text-sm font-black text-[#188038] dark:text-[#81c995] tabular-nums">+{h.points}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-3">Points you earn will be listed here.</p>
          )}
        </Panel>
      )}
    </div>
  )
}
