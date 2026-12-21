import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { mediaUrl } from '../../lib/api'
import type { LiveRoomState, LiveRoundKey } from '../../lib/types'
import { getMasterclassConfig, getRoundConfig, myRound, ROUND_BADGE } from './liveHelpers'
import { LiveLeaderboard } from './LiveLeaderboard'
import { Countdown } from './live/Countdown'
import { Camera, Print } from './live/Darkroom'
import { MyResult, Podium } from './live/Podium'
import { PlayerSprite } from './live/PlayerSprite'
import { LockedIn, Submit } from './live/Submit'
import { useCountUp, useLeaderboard } from './live/hooks'

interface ScreenProps {
  state: LiveRoomState
}

/** Shared frame for the four playable rounds. */
function Round({ state, roundKey, children }: ScreenProps & { roundKey: LiveRoundKey; children: ReactNode }) {
  const cfg = getRoundConfig(state, roundKey)
  return (
    <div className="lv-main">
      <section className="lv-stage" data-subphase={state.subphase}>
        <div className="lv-stage-head">
          <div>
            <p className="lv-kicker">{ROUND_BADGE[roundKey]}</p>
            <h2 className="lv-title">{cfg.title}</h2>
          </div>
          <Countdown state={state} cfg={cfg} />
        </div>
        {/* Keyed so that each step of the round makes its own entrance. */}
        <div key={state.subphase} className="lv-stage-body">
          {state.subphase === 'results' ? (
            <div className="lv-results">
              <MyResult state={state} roundKey={roundKey} />
              <Podium code={state.code} />
            </div>
          ) : (
            children
          )}
        </div>
      </section>
      <LiveLeaderboard code={state.code} />
    </div>
  )
}

function Idle({ art, title, line }: { art: ReactNode; title: string; line: string }) {
  return (
    <div className="lv-idle">
      {art}
      <p className="lv-idle-title">
        {title}
        <span className="px-blink">_</span>
      </p>
      <p className="lv-big-note">{line}</p>
    </div>
  )
}

/* ---- Image Creation: a darkroom ----------------------------------------------- */

function ImageScreen({ state, roundKey }: ScreenProps & { roundKey: 'image_creation_1' | 'image_creation_2' }) {
  const cfg = getRoundConfig(state, roundKey)
  const img = cfg.reference_image_url ? mediaUrl(cfg.reference_image_url) : null
  return (
    <Round state={state} roundKey={roundKey}>
      {state.subphase === 'idle' && (
        <Idle
          art={<Camera />}
          title="LOADING FILM"
          line={cfg.instructions || 'A picture is about to appear, and then disappear. Remember everything.'}
        />
      )}
      {state.subphase === 'reveal' && (
        <div className="lv-reveal">
          {img ? (
            <Print>
              <img src={img} alt="Picture to memorise" />
              <p className="lv-reveal-line">Memorise it. You'll recreate it in ChatGPT.</p>
            </Print>
          ) : (
            <p className="lv-big-note">The host hasn't added a picture for this round yet.</p>
          )}
        </div>
      )}
      {state.subphase === 'writing' &&
        (myRound(state, roundKey)?.submitted ? (
          <div className="lv-reveal">
            <Print className="dr-sent">
              <LockedIn stamp="LOCKED IN" line="Your picture is with the host. Watch the board." />
            </Print>
          </div>
        ) : (
          <>
            <p className="lv-lead">The picture is gone. Recreate it from memory.</p>
            <Submit code={state.code} roundKey={roundKey} chatgptUrl={cfg.chatgpt_url} mode="image" />
          </>
        ))}
    </Round>
  )
}
export const ImageCreation1Screen = ({ state }: ScreenProps) => <ImageScreen state={state} roundKey="image_creation_1" />
export const ImageCreation2Screen = ({ state }: ScreenProps) => <ImageScreen state={state} roundKey="image_creation_2" />

/* ---- Masterclass: live broadcast ---------------------------------------------- */

export function MasterclassScreen({ state }: ScreenProps) {
  const cfg = getMasterclassConfig(state)
  const tips = cfg.tips?.length ? cfg.tips : ['Stay curious', 'Prompt with constraints', 'Iterate fast']
  const [tip, setTip] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTip((i) => (i + 1) % tips.length), 7000)
    return () => clearInterval(t)
  }, [tips.length])
  const text = tips[tip % tips.length]!

  return (
    <div className="lv-main">
      <section className="lv-stage lv-broadcast">
        <div className="lv-stage-head">
          <p className="lv-onair">ON AIR</p>
          <div className="lv-meter" aria-hidden>
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} style={{ animationDuration: `${0.7 + ((i * 5) % 7) * 0.13}s`, animationDelay: `${-i * 0.21}s` }} />
            ))}
          </div>
        </div>
        <div className="lv-broadcast-body">
          <p className="lv-kicker">{cfg.title}</p>
          <h2 className="lv-headline">{cfg.headline}</h2>
          <p className="lv-big-note">{cfg.body}</p>
        </div>
        <div className="lv-teletext">
          <p>
            Prompt tip {(tip % tips.length) + 1}/{tips.length}
          </p>
          <p key={tip} className="lv-typed" style={{ animationTimingFunction: `steps(${Math.max(1, text.length)})` }}>
            {text}
          </p>
        </div>
        <div className="lv-bars" aria-hidden />
      </section>
      <LiveLeaderboard code={state.code} />
    </div>
  )
}

/* ---- Murder Mystery: a case file ---------------------------------------------- */

export function MurderMysteryScreen({ state }: ScreenProps) {
  const cfg = getRoundConfig(state, 'murder_mystery')
  const template =
    (cfg.answer_template || '').replace(/<room-code>/gi, state.code).replace(/\{room\}/gi, state.code) ||
    'ROOM:\nPLAYER:\nCULPRIT:\nWEAPON:\nLOCATION:\nMOTIVE:\nKEY_CLUE:'
  return (
    <Round state={state} roundKey="murder_mystery">
      {(state.subphase === 'idle' || state.subphase === 'reveal') && (
        <Idle
          art={
            <div className="lv-folder" aria-hidden>
              <span className="lv-folder-tab">CASE {state.code}</span>
              <span className="lv-folder-stamp">SEALED</span>
              <span className="lv-torch" />
            </div>
          }
          title="THE CASE IS SEALED"
          line={cfg.instructions || 'The host opens the file soon. Trust nobody in this room.'}
        />
      )}
      {state.subphase === 'writing' &&
        (myRound(state, 'murder_mystery')?.submitted ? (
          <LockedIn stamp="CASE FILED" line="Your accusation is on record. Watch the board." />
        ) : (
          <>
            <p className="lv-lead">{cfg.instructions || 'Question the suspects in ChatGPT, then name the culprit.'}</p>
            <Submit
              code={state.code}
              roundKey="murder_mystery"
              chatgptUrl={cfg.chatgpt_url}
              mode="answer"
              placeholder={template}
            />
          </>
        ))}
    </Round>
  )
}

/* ---- Code Fix: a terminal with bugs in it ------------------------------------- */

function Bug({ style }: { style?: React.CSSProperties }) {
  return (
    <svg className="lv-bug" style={style} viewBox="0 0 11 8" shapeRendering="crispEdges" aria-hidden>
      <path fill="#ff5c5c" d="M3 1h5v1h1v4H8v1H3V6H2V2h1z" />
      <path fill="#0a0305" d="M5 1h1v6H5zM3 3h1v1H3zM7 4h1v1H7z" />
      <path className="lv-step-a" fill="#ff5c5c" d="M1 1h1v1H1zM0 4h2v1H0zM1 7h1v1H1zM9 1h1v1H9zM9 4h2v1H9zM9 7h1v1H9zM4 0h1v1H4z" />
      <path className="lv-step-b" fill="#ff5c5c" d="M0 2h2v1H0zM1 4h1v1H1zM0 6h2v1H0zM9 2h2v1H9zM9 4h1v1H9zM9 6h2v1H9zM6 0h1v1H6z" />
    </svg>
  )
}

export function CodeFixScreen({ state }: ScreenProps) {
  const cfg = getRoundConfig(state, 'code_fix')
  return (
    <Round state={state} roundKey="code_fix">
      {(state.subphase === 'idle' || state.subphase === 'reveal') && (
        <Idle
          art={
            <div className="lv-terminal" aria-hidden>
              <p>&gt; run arena.exe</p>
              <p>&gt; loading challenge</p>
              <p className="lv-red">! something is moving in the code</p>
              <Bug style={{ top: '18%', animationDuration: '9s' }} />
              <Bug style={{ top: '52%', animationDuration: '13s', animationDelay: '-6s' }} />
              <Bug style={{ top: '76%', animationDuration: '7s', animationDelay: '-3s' }} />
            </div>
          }
          title="COMPILING BUGS"
          line={cfg.instructions || 'Broken code is on its way. Get ChatGPT ready.'}
        />
      )}
      {state.subphase === 'writing' &&
        (myRound(state, 'code_fix')?.submitted ? (
          <LockedIn stamp="PATCH SENT" line="Your fix is with the host. Watch the board." />
        ) : (
          <>
            <p className="lv-lead">{cfg.instructions || 'Find the bug with ChatGPT and bring back working code.'}</p>
            <Submit
              code={state.code}
              roundKey="code_fix"
              chatgptUrl={cfg.chatgpt_url}
              mode="code"
              placeholder="Paste your fixed code here…"
            />
          </>
        ))}
    </Round>
  )
}

/* ---- Game over ---------------------------------------------------------------- */

export function FinishedScreen({ state }: ScreenProps) {
  const me = useLeaderboard(state.code).data?.find((r) => r.is_me)
  const points = useCountUp(state.my_points)
  return (
    <div className="lv-main">
      <section className="lv-stage lv-over">
        <p className="lv-over-title">GAME OVER</p>
        <Podium code={state.code} />
        <div className="lv-over-me">
          {me && <PlayerSprite id={me.user_id} />}
          <p>
            You finished {me ? <b>#{me.rank}</b> : null} with <b>{points} pts</b>
          </p>
        </div>
        <div className="lv-over-links">
          <Link to="/arena" className="px-btn">
            Enter a new code
          </Link>
          <Link to="/leaderboard" className="px-btn px-btn-ghost">
            Season board
          </Link>
        </div>
      </section>
      <LiveLeaderboard code={state.code} final />
    </div>
  )
}
