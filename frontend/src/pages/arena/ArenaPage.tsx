import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import type { LiveRoomState } from '../../lib/types'
import { SoundButton, useArenaAudio } from './ArenaAudio'
import { arenaSound } from './arenaSound'
import { warpTo } from './arenaWarp'
import type { RoomLook } from './arenaRooms'
import { INTRO_SECONDS, useArenaIntro } from './useArenaIntro'
import './arena-intro.css'

const BOOT_MS = 2000
/** Scroll distance per second of intro, in viewport heights. */
const VH_PER_SECOND = 55
const TICKER = 'MASTERCLASS · MURDER MYSTERY · QUIZ · IMAGE CREATION · '

export function ArenaPage() {
  const { user, loading } = useAuth()
  const nav = useNavigate()
  const qc = useQueryClient()
  const [code, setCode] = useState('')
  const intro = useArenaIntro()
  const { phase, still } = intro
  const live = phase === 'live'
  const inputRef = useRef<HTMLInputElement>(null)

  const join = useMutation({
    mutationFn: () => api.post<LiveRoomState>('/live/join', { code: code.trim().toUpperCase() }),
    onSuccess: (room) => {
      // The room opens on this state straight away: no loading screen after the warp.
      qc.setQueryData(['live-room', room.code], room)
      warpTo(() => nav(`/arena/live/${room.code}`), room.theme?.warp)
    },
    onError: () => arenaSound.play('error'),
  })

  useArenaAudio()

  // Fetch the tune and the room's code early, so neither holds anything up later.
  useEffect(() => {
    arenaSound.prepare()
    void import('./LiveRoomPage').catch(() => {})
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  // Ready to type when the screen is up. Not on touch, where it would pop the keyboard.
  useEffect(() => {
    if (live && user && window.matchMedia?.('(pointer: fine)').matches) {
      inputRef.current?.focus({ preventScroll: true })
    }
  }, [live, user])

  const player = user ? user.name?.split(' ')[0] || user.username || 'PLAYER' : 'GUEST'

  return (
    <div
      ref={intro.trackRef}
      className="arena-intro"
      data-phase={phase}
      style={{ height: still ? '100dvh' : `calc(100dvh + ${Math.round(INTRO_SECONDS * VH_PER_SECOND)}lvh)` }}
    >
      <div ref={intro.stageRef} className="arena-intro-stage">
        <canvas ref={intro.canvasRef} className="arena-intro-room" aria-hidden />

        {/* The TV glass. Tracked to the footage while zooming, plain HTML once settled. */}
        <div ref={intro.screenRef} className="crt-screen" inert={!live}>
          <CrtFilter />
          <div className="crt-content">
            <div className="crt-backdrop" aria-hidden />

            <div className="crt-boot" aria-hidden>
              <p className="crt-boot-title">ARENA</p>
              <p className="crt-boot-line">PLAYER 1 CONNECTED</p>
              <div className="crt-boot-bar">
                <div className="crt-boot-fill" />
              </div>
              <p className="crt-boot-pct">0%</p>
            </div>

            <svg className="crt-ring" aria-hidden>
              <path />
            </svg>

            <section className="crt-card" aria-label="Enter room code">
              <div className="crt-frame" aria-hidden />
              <div className="crt-topline">
                <Link to="/" className="crt-link" data-at="0.85">← CAMPUS</Link>
                <span className="crt-sector" data-type="0 0.3">SECTOR // LIVE EVENT</span>
                <span className="crt-corner" data-at="0.85">
                  <span className="crt-player">{player}</span>
                  <SoundButton className="crt-link" />
                </span>
              </div>

              <h1 className="crt-title">ARENA</h1>
              <p className="crt-tagline">
                <span data-type="0.3 0.4">Drop into a live room. Open ChatGPT or Gemini. </span>
                <span data-type="0.7 0.3">Upload proof. Climb the board.</span>
              </p>
              <ul className="crt-chips">
                <li data-at="0.8" className="is-cyan">ROOM CODE</li>
                <li data-at="0.9" className="is-pink">CHATGPT ROUNDS</li>
                <li data-at="1" className="is-yellow">UPLOAD PROOF</li>
              </ul>

              {user ? (
                <form
                  className="crt-form"
                  onSubmit={(e) => {
                    e.preventDefault()
                    join.mutate()
                  }}
                >
                  <p className="crt-insert" data-type="0.95 0.35">INSERT CODE TO START</p>
                  <label className="crt-label" htmlFor="arena-code" data-at="1.15">ROOM CODE</label>
                  <input
                    id="arena-code"
                    ref={inputRef}
                    className="crt-box crt-input"
                    data-at="1.25"
                    data-long={code.length > 8 || undefined}
                    value={code}
                    onChange={(e) => {
                      const next = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)
                      if (next !== code) arenaSound.play('key')
                      setCode(next)
                    }}
                    placeholder="ABC123"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={12}
                    required
                  />
                  <div className="crt-actions" data-at="1.55">
                    <button type="submit" className="crt-btn" disabled={join.isPending || code.trim().length < 4}>
                      {join.isPending ? 'WARPING…' : 'ENTER ROOM ▶'}
                    </button>
                    {join.isError ? (
                      <p className="crt-note is-error" role="alert">{errorMessage(join.error)}</p>
                    ) : (
                      <p className="crt-note">
                        Host opens rooms in Admin → Live.{' '}
                        <Link to="/leaderboard" className="crt-link">Season board</Link>
                      </p>
                    )}
                  </div>
                </form>
              ) : (
                <div className="crt-form">
                  <p className="crt-insert" data-type="0.95 0.35">SIGN IN TO START</p>
                  <p className="crt-label" data-at="1.15">PLAYER LOGIN</p>
                  <div className="crt-box crt-message" data-at="1.25">
                    {loading ? 'Booting player profile…' : 'Sign in to join a live room. Your account keeps your scores and points.'}
                  </div>
                  <div className="crt-actions" data-at="1.55">
                    {!loading && (
                      <Link to={`/login?next=${encodeURIComponent('/arena')}`} className="crt-btn">SIGN IN ▶</Link>
                    )}
                    <p className="crt-note">
                      Just watching?{' '}
                      <Link to="/leaderboard" className="crt-link">Season board</Link>
                    </p>
                  </div>
                </div>
              )}

              <div className="crt-ticker" data-at="1.65" aria-hidden>
                <div>{TICKER.repeat(4)}</div>
              </div>
            </section>
          </div>

          <div className="crt-glass" aria-hidden>
            <div className="crt-bar" />
            <div className="crt-flash" />
            <div className="crt-beam" />
          </div>
        </div>

        {/* A way home without playing the intro. Once the TV is on, its own "Campus" link takes over. */}
        {(phase === 'ready' || phase === 'playing') && (
          <Link to="/" className="arena-back">← HOME</Link>
        )}
        <div className="arena-corner">
          <LookSwitch look={intro.look} onChoose={intro.chooseLook} />
          {(phase === 'ready' || phase === 'playing') && <SoundButton className="arena-sound" />}
        </div>

        {(phase === 'ready' || phase === 'playing') && (
          <div className="arena-intro-hud">
            {phase === 'ready' && (
              <>
                <button type="button" className="px-btn arena-intro-play" onClick={() => intro.play()}>
                  ▶ PLAY INTRO
                </button>
                <p className="px-title">OR SCROLL</p>
              </>
            )}
            <div className="arena-intro-progress" aria-hidden>
              <span ref={intro.progressRef} />
            </div>
            <button type="button" className="px-btn px-btn-ghost arena-intro-skip" onClick={() => intro.play(5)}>
              SKIP ▶▶
            </button>
          </div>
        )}
      </div>

      {!still && <BootScreen loaded={intro.loaded} />}
    </div>
  )
}

const LOOKS: Array<[RoomLook, string]> = [
  ['clean', 'CLEAN'],
  ['pixel', 'PIXEL'],
]

/** Switch the room between the original footage and the pixel-art version. */
function LookSwitch({ look, onChoose }: { look: RoomLook; onChoose: (look: RoomLook) => void }) {
  return (
    // Stops here so that switching looks does not interrupt "Play intro".
    <div className="arena-look" role="group" aria-label="Room style" onPointerDown={(e) => e.stopPropagation()}>
      {LOOKS.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={look === id} onClick={() => onChoose(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** Bends each line of the picture sideways, then pulls red and blue slightly apart. */
function CrtFilter() {
  return (
    <svg className="crt-defs" aria-hidden>
      <filter id="arena-crt-filter" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feTurbulence data-crt="noise" type="fractalNoise" baseFrequency="0.00001 0.07" numOctaves={1} result="n" />
        {/* Calm the noise and centre it on "no shift" (0.5). */}
        <feColorMatrix in="n" values="0.42 0 0 0 0.29  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 1" result="lines" />
        <feFlood data-crt="bend" floodColor="rgb(255,128,128)" result="bendFlat" />
        <feGaussianBlur in="bendFlat" stdDeviation="0 14" result="bend" />
        <feFlood data-crt="tear" floodColor="rgb(0,128,128)" result="tear" />
        <feMerge result="map">
          <feMergeNode in="lines" />
          <feMergeNode in="bend" />
          <feMergeNode in="tear" />
        </feMerge>
        <feDisplacementMap
          data-crt="displace"
          in="SourceGraphic"
          in2="map"
          scale={20}
          xChannelSelector="R"
          yChannelSelector="G"
          result="warped"
        />
        <feColorMatrix in="warped" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
        <feOffset data-crt="red" in="r" dx={2} dy={0} result="rShift" />
        <feColorMatrix in="warped" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
        <feBlend in="rShift" in2="gb" mode="screen" />
      </filter>
    </svg>
  )
}

/** Cartridge loader. Stays up until the intro frames are ready, then fades out. */
function BootScreen({ loaded }: { loaded: boolean }) {
  const [pct, setPct] = useState(0)
  const [gone, setGone] = useState(false)
  const done = pct >= 1 && loaded

  useEffect(() => {
    const started = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / BOOT_MS)
      setPct(Math.floor(t * 12) / 12)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    // Hold the page still while loading, so the intro starts from its first frame.
    document.documentElement.classList.toggle('arena-intro-loading', !done)
    const t = done ? setTimeout(() => setGone(true), 500) : undefined
    return () => {
      clearTimeout(t)
      document.documentElement.classList.remove('arena-intro-loading')
    }
  }, [done])

  if (gone) return null
  return (
    <div className="arena-intro-boot" data-done={done || undefined} role="status" aria-live="polite">
      <div className="arena-intro-boot-scan" aria-hidden />
      <div className="arena-intro-boot-grid" aria-hidden />
      <div className="arena-intro-boot-panel px-panel px-panel-glow">
        <p className="px-title text-[9px] text-[var(--px-cyan)] mb-3 tracking-widest">ARENA OS // v0.9</p>
        <p className="px-title text-sm sm:text-base text-[var(--px-yellow)] leading-relaxed">
          PIXEL GATE
          <span className="px-blink">_</span>
        </p>
        <p className="text-xl text-[var(--px-muted)] mt-3 mb-6">Loading cartridge…</p>
        <div className="arena-intro-meter" aria-hidden>
          <div className="arena-intro-meter-fill" style={{ width: `${pct * 100}%` }} />
          <div className="arena-intro-meter-blocks">
            {Array.from({ length: 12 }).map((_, i) => (
              <span key={i} className={i < pct * 12 ? 'on' : undefined} />
            ))}
          </div>
        </div>
        <ul className="arena-intro-logs px-title text-[7px] sm:text-[8px] text-[var(--px-muted)] mt-5 text-left space-y-2">
          <li className={pct > 0.1 ? 'lit' : undefined}>{'>'} INIT VRAM</li>
          <li className={pct > 0.35 ? 'lit' : undefined}>{'>'} MOUNT PIXEL LAYER</li>
          <li className={pct > 0.6 ? 'lit' : undefined}>{'>'} SYNC INTRO REEL</li>
          <li className={pct > 0.85 && loaded ? 'lit' : undefined}>{'>'} READY PLAYER</li>
        </ul>
      </div>
    </div>
  )
}
