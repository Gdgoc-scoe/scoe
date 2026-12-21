import type { CSSProperties } from 'react'
import type { LiveRoomState, LiveRoundConfig } from '../../../lib/types'
import { formatClock } from '../liveHelpers'
import { useCountdown, useCountdownSound } from './hooks'

const BLOCKS = 24

/** The clock and a fuse of blocks burning down. Loud for the last ten seconds. */
export function Countdown({ state, cfg }: { state: LiveRoomState; cfg: LiveRoundConfig }) {
  const left = useCountdown(state)
  const looking = state.subphase === 'reveal'
  const running = looking || state.subphase === 'writing'
  useCountdownSound(running ? left : null, looking ? 5 : 10)
  if (!running || left == null) return null

  const total = Math.max(1, looking ? cfg.view_seconds : cfg.write_seconds)
  const lit = Math.ceil(Math.min(1, left / total) * BLOCKS)
  const seconds = Math.ceil(left)
  return (
    <div
      className="lv-clock"
      style={{ '--left': Math.min(1, left / total) } as CSSProperties}
      data-urgent={seconds <= (looking ? 5 : 10) || undefined} data-done={seconds === 0 || undefined}>
      <p className="lv-clock-label">{seconds === 0 ? "Time's up" : looking ? 'Look' : 'Time left'}</p>
      <p className="lv-clock-digits" role="timer">{formatClock(seconds)}</p>
      <div className="lv-fuse" aria-hidden>
        {Array.from({ length: BLOCKS }, (_, i) => (
          <i key={i} data-on={i < lit || undefined} data-tip={i === lit - 1 || undefined} />
        ))}
      </div>
    </div>
  )
}
