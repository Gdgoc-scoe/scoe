import type { LiveRoomState, LiveRoundKey } from '../../../lib/types'
import { myRound } from '../liveHelpers'
import { PlayerSprite } from './PlayerSprite'
import { useCountUp, useLeaderboard, useSoundOnChange } from './hooks'

/** The top three, rising in from third to first. */
export function Podium({ code }: { code: string }) {
  const rows = (useLeaderboard(code).data ?? []).filter((r) => r.total_points > 0).slice(0, 3)
  if (rows.length === 0) return <p className="lv-big-note">No points on the board yet.</p>
  // Second, first, third: the way a podium stands.
  const order = [1, 0, 2].filter((i) => rows[i])
  return (
    <ol className="lv-podium">
      {order.map((i) => {
        const r = rows[i]!
        return (
          <li key={r.user_id} data-place={i + 1} style={{ order: order.indexOf(i) }}>
            <PlayerSprite id={r.user_id} className="lv-podium-sprite" />
            <span className="lv-podium-name">{r.display_name}</span>
            <span className="lv-podium-step">
              <b>{r.rank}</b>
              <span>{r.total_points} pts</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** Your own result for one round. Turns into a score the moment the host enters it. */
export function MyResult({ state, roundKey }: { state: LiveRoomState; roundKey: LiveRoundKey | 'quiz' }) {
  const mine = myRound(state, roundKey)
  const score = mine?.score ?? null
  const shown = useCountUp(score ?? 0)
  useSoundOnChange(score, (now) => (now != null ? 'coin' : null))
  if (!mine?.submitted) return <p className="lv-result">You didn't send an entry this round. Next one's yours.</p>
  if (score == null)
    return (
      <p className="lv-result">
        Your entry is in. The host is still scoring<span className="px-blink">_</span>
      </p>
    )
  return (
    <p className="lv-result" data-scored>
      You scored <b>{shown}</b> / {mine.max_score}
    </p>
  )
}
