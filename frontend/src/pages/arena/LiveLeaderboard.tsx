import type { LiveLeaderboardRow } from '../../lib/types'
import { PlayerSprite } from './live/PlayerSprite'
import { useCountUp, useLeaderboard, useSoundOnChange } from './live/hooks'

const LIMIT = 10

/** Live scores. Rows slide to their new place when the ranking changes. */
export function LiveLeaderboard({ code, final }: { code: string; final?: boolean }) {
  const q = useLeaderboard(code)
  const rows = q.data ?? []
  const me = rows.find((r) => r.is_me)
  const top = rows.slice(0, LIMIT)
  // Outside the top? You still get to see where you are.
  const pinned = me && !top.includes(me) ? me : null
  useSoundOnChange(me?.rank, (now, before) => (now && before && now < before ? 'coin' : null))

  return (
    <section className="lv-board" aria-label={final ? 'Final scores' : 'Live scores'}>
      <h3 className="lv-board-title">
        {final ? 'Final scores' : 'High scores'}
        {!final && <span className="lv-live-dot" aria-hidden />}
      </h3>
      {q.isLoading && <p className="lv-muted">Loading scores…</p>}
      {!q.isLoading && rows.length === 0 && (
        <p className="lv-muted">{q.isError ? 'Scores are not loading. Trying again…' : 'No players yet. Be the first!'}</p>
      )}
      {top.length > 0 && (
        <ol className="lv-rows" style={{ height: `calc(var(--row) * ${top.length})` }}>
          {top.map((r, i) => (
            <Row key={r.user_id} row={r} index={i} />
          ))}
        </ol>
      )}
      {pinned && (
        <ol className="lv-rows lv-rows-me" start={pinned.rank}>
          <Row row={pinned} index={0} />
        </ol>
      )}
      {rows.length > LIMIT && <p className="lv-muted lv-board-more">{rows.length} players in this room</p>}
    </section>
  )
}

function Row({ row, index }: { row: LiveLeaderboardRow; index: number }) {
  const points = useCountUp(row.total_points)
  const medal = row.total_points > 0 && row.rank <= 3 ? row.rank : undefined
  return (
    <li
      className="lv-row"
      data-me={row.is_me || undefined}
      data-medal={medal}
      style={{ transform: `translateY(calc(var(--row) * ${index}))` }}
    >
      <span className="lv-rank">{row.rank}</span>
      <PlayerSprite id={row.user_id} />
      <span className="lv-name">
        {row.display_name}
        {row.is_me && <b> you</b>}
      </span>
      {/* Remounting on a new total replays the flash. */}
      <span key={row.total_points} className="lv-points">
        {points}
      </span>
    </li>
  )
}
