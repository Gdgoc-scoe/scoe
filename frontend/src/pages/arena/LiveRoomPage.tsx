import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api, ApiError, errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import type { LiveRoomState } from '../../lib/types'
import { SignInPrompt } from '../../components/ui/States'
import { SoundButton, useArenaAudio } from './ArenaAudio'
import { DEFAULT_THEME, SCREEN_OF, screenVars } from './arenaTheme'
import { warpArrived } from './arenaWarp'
import { CHANNELS, channelOf } from './liveHelpers'
import { ChannelCard } from './live/ChannelCard'
import { useCountUp } from './live/hooks'
import { Scene } from './live/Scene'
import { QuizScreen } from './QuizScreen'
import { WaitingScreen } from './WaitingScreen'
import {
  FinishedScreen,
  ImageCreation1Screen,
  ImageCreation2Screen,
  MasterclassScreen,
  MurderMysteryScreen,
} from './RoundScreens'
import './arena-live.css'
import './arena-places.css'

const SCREENS = {
  waiting: WaitingScreen,
  image_creation_1: ImageCreation1Screen,
  image_creation_2: ImageCreation2Screen,
  masterclass: MasterclassScreen,
  murder_mystery: MurderMysteryScreen,
  quiz: QuizScreen,
  finished: FinishedScreen,
}

export function LiveRoomPage() {
  const { code = '' } = useParams()
  const roomCode = code.toUpperCase()
  const { user, loading: authLoading } = useAuth()
  useArenaAudio()

  const q = useQuery({
    queryKey: ['live-room', roomCode],
    queryFn: () => api.get<LiveRoomState>(`/live/rooms/${roomCode}`),
    enabled: !!user && roomCode.length >= 4,
    refetchInterval: 5000,
  })

  const settled = !authLoading && (!user || !q.isLoading)
  useEffect(() => {
    if (settled) warpArrived()
  }, [settled])
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  if (authLoading || (user && q.isLoading)) {
    return (
      <p className="lv-notice" role="status">
        TUNING IN<span className="px-blink">_</span>
      </p>
    )
  }
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-panel p-6 mt-16">
        <SignInPrompt next={`/arena/live/${roomCode}`} title="Sign in to stay in the room" />
      </div>
    )
  }

  // One missed update must not throw a player out of a running round: keep the last picture and
  // keep trying. Only a real "no" from the server (room gone, not allowed) ends it.
  const refused = q.error instanceof ApiError && q.error.status >= 400 && q.error.status < 500 && q.error.status !== 429
  if (!q.data || refused) {
    return (
      <div className="lv-notice" role="alert">
        <p>NO SIGNAL</p>
        <p className="lv-big-note">{errorMessage(q.error) || 'Could not load the room. Join again with the code.'}</p>
        <Link to="/arena" className="px-btn">
          BACK TO THE TV
        </Link>
      </div>
    )
  }

  const state = q.data
  const Screen = SCREENS[state.phase]
  const channel = channelOf(state.phase)
  const theme = (state.theme ?? DEFAULT_THEME)[SCREEN_OF[channel.look]]

  return (
    <div className="lv-room" data-look={channel.look} style={screenVars(theme)}>
      <Scene look={channel.look} />
      <Hud state={state} offline={q.isError} />
      {/* Keyed so each channel comes on like a TV picture. */}
      <div key={state.phase} className="lv-picture">
        <Screen state={state} />
      </div>
      <ChannelCard state={state} />
    </div>
  )
}

function Hud({ state, offline }: { state: LiveRoomState; offline: boolean }) {
  const points = useCountUp(state.my_points)
  const { index } = channelOf(state.phase)
  return (
    <header className="lv-hud">
      <div className="lv-hud-room">
        <p>Room {state.code}</p>
        <h1>{state.title}</h1>
      </div>

      <ol className="lv-channels" aria-label="Rounds">
        {CHANNELS.map((c, i) => (
          <li
            key={c.phase}
            data-state={i < index ? 'past' : i === index ? 'now' : 'next'}
            aria-current={i === index ? 'step' : undefined}
          >
            <span>{c.short}</span>
          </li>
        ))}
      </ol>

      <div className="lv-hud-side">
        {offline ? <span className="lv-offline">Reconnecting…</span> : <span>{state.member_count} in room</span>}
        <span className="lv-hud-points">
          <b key={state.my_points}>{points}</b> pts
        </span>
        <SoundButton className="lv-hud-button" />
        <Link to="/arena" className="lv-hud-button">
          Leave
        </Link>
      </div>
    </header>
  )
}
