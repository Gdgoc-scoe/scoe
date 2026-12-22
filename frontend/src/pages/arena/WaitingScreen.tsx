import type { LiveRoomState } from '../../lib/types'
import { LiveLeaderboard } from './LiveLeaderboard'
import { Arcade } from './live/Arcade'
import { PlayerSprite } from './live/PlayerSprite'
import { useLeaderboard, useSoundOnChange } from './live/hooks'

const CROWD = 24
const STEPS = [
  ['1', 'Open ChatGPT or Gemini when the round goes live'],
  ['2', 'Make your answer there'],
  ['3', 'Bring it back here and lock it in'],
]

/** The lobby: everyone who has joined stands around waiting, and new players drop in. */
export function WaitingScreen({ state }: { state: LiveRoomState }) {
  const players = useLeaderboard(state.code).data ?? []
  const me = players.find((p) => p.is_me)
  // You are always in the crowd, however big it gets.
  const others = players.filter((p) => !p.is_me).slice(0, CROWD - 1)
  const middle = Math.floor(others.length / 2)
  const crowd = me ? [...others.slice(0, middle), me, ...others.slice(middle)] : others
  useSoundOnChange(state.member_count, (now, before) => (now > before ? 'arrive' : null))

  return (
    <div className="lv-main">
      <section className="lv-stage lv-lobby">
        <Arcade />
        <div className="ar-marquee">
          <p className="ar-topper">Room code</p>
          <p className="ar-bulbs" aria-label={`Room code ${state.code}`}>
            {state.code.split('').map((char, i) => (
              <span key={i} aria-hidden data-zero={char === '0' || undefined} style={{ animationDelay: `${300 + i * 110}ms` }}>
                {char}
              </span>
            ))}
          </p>
          <p className="ar-lightbox">Waiting for the host to press start</p>
        </div>

        <div className="lv-crowd">
          <ul data-many={crowd.length > 10 || undefined}>
            {crowd.map((p, i) => (
              <li key={p.user_id} data-me={p.is_me || undefined}>
                <span className="lv-crowd-name">{p.is_me ? 'You' : p.display_name.split(' ')[0]}</span>
                <span className="lv-crowd-bob" style={{ animationDelay: `${-(i * 0.37) % 1.4}s` }}>
                  <PlayerSprite id={p.user_id} />
                </span>
              </li>
            ))}
          </ul>
          {state.member_count > crowd.length && crowd.length > 0 && (
            <p className="lv-muted">and {state.member_count - crowd.length} more</p>
          )}
        </div>

        <ol className="lv-howto">
          {STEPS.map(([n, text]) => (
            <li key={n}>
              <b>{n}</b> <span>{text}</span>
            </li>
          ))}
        </ol>
      </section>
      <LiveLeaderboard code={state.code} />
    </div>
  )
}
