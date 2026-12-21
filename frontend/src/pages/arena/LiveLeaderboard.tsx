import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { LiveLeaderboardRow } from '../../lib/types'

export function LiveLeaderboard({ code, compact }: { code: string; compact?: boolean }) {
  const q = useQuery({
    queryKey: ['live-lb', code],
    queryFn: () => api.get<LiveLeaderboardRow[]>(`/live/rooms/${code}/leaderboard`),
    refetchInterval: 2500,
  })
  const rows = q.data ?? []

  return (
    <div className={`px-panel ${compact ? 'p-3' : 'p-4'}`}>
      <h3 className="px-title text-[10px] text-[var(--px-yellow)] mb-3">TEMP LEADERBOARD</h3>
      {q.isLoading && <p className="text-[var(--px-muted)] text-lg">Loading scores…</p>}
      {!q.isLoading && rows.length === 0 && (
        <p className="text-[var(--px-muted)] text-lg">No players yet. Be the first!</p>
      )}
      {rows.length > 0 && (
        <table className="px-board">
          <thead>
            <tr>
              <th>#</th>
              <th>PLAYER</th>
              <th>PTS</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, compact ? 8 : 20).map((r) => (
              <tr key={r.user_id} className={r.is_me ? 'me' : undefined}>
                <td>{r.rank}</td>
                <td>
                  {r.display_name}
                  {r.is_me ? ' ★' : ''}
                </td>
                <td>{r.total_points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
