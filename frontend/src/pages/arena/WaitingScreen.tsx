import type { LiveRoomState } from '../../lib/types'
import { LiveLeaderboard } from './LiveLeaderboard'

export function WaitingScreen({ state }: { state: LiveRoomState }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] arena-fade-up">
      <div className="px-panel px-panel-glow p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute inset-0 px-scan opacity-40" aria-hidden />
        <div className="relative">
          <p className="px-title text-[10px] text-[var(--px-cyan)] mb-4">ROOM {state.code}</p>
          <h2 className="px-title text-sm sm:text-base text-[var(--px-white)] mb-4">{state.title}</h2>
          <p className="text-2xl sm:text-3xl text-[var(--px-muted)] mb-6">
            You&apos;re synced. When the host starts a round, this screen flips for everyone.
          </p>
          <div className="flex flex-wrap gap-3 text-xl mb-6">
            <span className="px-chip text-[var(--px-green)]">
              PLAYERS <b>{state.member_count}</b>
            </span>
            <span className="px-chip text-[var(--px-yellow)]">
              YOUR PTS <b>{state.my_points}</b>
            </span>
          </div>
          <p className="text-xl text-[var(--px-pink)] mb-6">
            WAITING FOR HOST <span className="px-blink">█</span>
          </p>
          <ol className="space-y-2 text-lg text-[var(--px-muted)] list-decimal list-inside">
            <li>Open the ChatGPT link when the round goes live</li>
            <li>Create your result there</li>
            <li>Come back and upload a screenshot / paste content</li>
          </ol>
        </div>
      </div>
      <LiveLeaderboard code={state.code} />
    </div>
  )
}
