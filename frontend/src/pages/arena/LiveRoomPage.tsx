import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api, errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import type { LiveRoomState } from '../../lib/types'
import { SignInPrompt, Spinner } from '../../components/ui/States'
import { PHASE_LABEL } from './liveHelpers'
import { WaitingScreen } from './WaitingScreen'
import {
  CodeFixScreen,
  FinishedScreen,
  ImageCreation1Screen,
  ImageCreation2Screen,
  MasterclassScreen,
  MurderMysteryScreen,
} from './RoundScreens'

export function LiveRoomPage() {
  const { code = '' } = useParams()
  const roomCode = code.toUpperCase()
  const { user, loading: authLoading } = useAuth()

  const q = useQuery({
    queryKey: ['live-room', roomCode],
    queryFn: () => api.get<LiveRoomState>(`/live/rooms/${roomCode}`),
    enabled: !!user && roomCode.length >= 4,
    refetchInterval: 2000,
  })

  if (authLoading) {
    return (
      <div className="py-20 text-center">
        <Spinner />
      </div>
    )
  }
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-panel p-6 arena-fade-up">
        <SignInPrompt next={`/arena/live/${roomCode}`} title="Sign in to stay in the room" />
      </div>
    )
  }

  if (q.isLoading) {
    return (
      <div className="py-20 text-center">
        <p className="px-title text-[10px] text-[var(--px-cyan)]">
          SYNCING ROOM<span className="px-blink">_</span>
        </p>
      </div>
    )
  }

  if (q.isError || !q.data) {
    return (
      <div className="max-w-lg mx-auto px-panel p-6 space-y-4 text-center arena-fade-up">
        <p className="px-title text-[10px] text-[var(--px-red)]">SYNC FAILED</p>
        <p className="text-xl">{errorMessage(q.error) || 'Could not load room. Join again with the code.'}</p>
        <Link to="/arena" className="px-btn inline-block">
          BACK TO GATE
        </Link>
      </div>
    )
  }

  const state = q.data

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 arena-fade-up">
        <div>
          <p className="px-title text-[9px] text-[var(--px-cyan)]">ROOM {state.code}</p>
          <h1 className="px-title text-[11px] sm:text-xs mt-2">{state.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-lg">
          <span className="px-chip text-[var(--px-yellow)]">
            {PHASE_LABEL[state.phase]}
            {state.phase !== 'waiting' && state.phase !== 'finished' && state.phase !== 'masterclass'
              ? ` / ${state.subphase === 'writing' ? 'PLAY' : state.subphase.toUpperCase()}`
              : ''}
          </span>
          <span className="px-chip text-[var(--px-muted)]">{state.member_count} online</span>
          <span className="px-chip text-[var(--px-green)]">{state.my_points} pts</span>
          <Link to="/arena" className="px-btn px-btn-ghost !py-2 !text-[8px]">
            LEAVE
          </Link>
        </div>
      </header>

      {state.phase === 'waiting' && <WaitingScreen state={state} />}
      {state.phase === 'image_creation_1' && <ImageCreation1Screen state={state} />}
      {state.phase === 'image_creation_2' && <ImageCreation2Screen state={state} />}
      {state.phase === 'masterclass' && <MasterclassScreen state={state} />}
      {state.phase === 'murder_mystery' && <MurderMysteryScreen state={state} />}
      {state.phase === 'code_fix' && <CodeFixScreen state={state} />}
      {state.phase === 'finished' && <FinishedScreen state={state} />}
    </div>
  )
}
