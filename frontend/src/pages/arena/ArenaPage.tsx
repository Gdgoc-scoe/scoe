import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { api, errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import type { LiveRoomState } from '../../lib/types'
import { SignInPrompt } from '../../components/ui/States'

export function ArenaPage() {
  const { user, loading } = useAuth()
  const nav = useNavigate()
  const [code, setCode] = useState('')
  const join = useMutation({
    mutationFn: () => api.post<LiveRoomState>('/live/join', { code: code.trim().toUpperCase() }),
    onSuccess: (room) => nav(`/arena/live/${room.code}`),
  })

  return (
    <div className="arena-gate">
      <div className="arena-gate-hero arena-fade-up">
        <p className="px-title text-[9px] sm:text-[10px] text-[var(--px-cyan)] mb-3 tracking-widest">
          SECTOR // LIVE EVENT
        </p>
        <h1 className="arena-hero-title px-title">
          <span className="arena-hero-glitch" data-text="ARENA">
            ARENA
          </span>
        </h1>
        <p className="arena-hero-sub text-2xl sm:text-3xl text-[var(--px-muted)] max-w-xl mx-auto mt-4">
          Drop into a live room. Open ChatGPT. Upload proof. Climb the board.
        </p>

        <div className="flex flex-wrap justify-center gap-2 mt-6">
          <span className="px-chip text-[var(--px-cyan)]">ROOM CODE</span>
          <span className="px-chip text-[var(--px-pink)]">CHATGPT ROUNDS</span>
          <span className="px-chip text-[var(--px-yellow)]">UPLOAD PROOF</span>
        </div>
      </div>

      <div className="arena-cabinet px-panel px-panel-glow arena-fade-up" style={{ animationDelay: '0.12s' }}>
        <div className="arena-cabinet-bezel" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <div className="relative z-[1]">
          <p className="px-title text-[9px] text-[var(--px-yellow)] mb-4">INSERT CODE TO START</p>

          {loading ? (
            <p className="text-xl text-[var(--px-muted)]">Booting player profile…</p>
          ) : !user ? (
            <div className="space-y-4 arena-sign-in">
              <p className="text-xl text-[var(--px-yellow)]">
                Sign in to join a room. Google/GitHub appear only when OAuth is configured.
              </p>
              <SignInPrompt next="/arena" title="Sign in to enter Arena" />
            </div>
          ) : (
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault()
                join.mutate()
              }}
            >
              <label className="block">
                <span className="px-title text-[8px] text-[var(--px-cyan)]">ROOM CODE</span>
                <input
                  className="px-input mt-2 arena-code-input"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))}
                  placeholder="ABC123"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={12}
                  required
                  autoFocus
                />
              </label>
              {join.isError && <p className="text-[var(--px-red)] text-lg">{errorMessage(join.error)}</p>}
              <button type="submit" className="px-btn w-full sm:w-auto" disabled={join.isPending || code.trim().length < 4}>
                {join.isPending ? 'WARPING…' : 'ENTER ROOM ▶'}
              </button>
            </form>
          )}
        </div>

        <div className="arena-cabinet-marquee" aria-hidden>
          <div className="arena-marquee-track">
            <span>IMAGE CREATION · MASTERCLASS · MURDER MYSTERY · CODE FIX · </span>
            <span>IMAGE CREATION · MASTERCLASS · MURDER MYSTERY · CODE FIX · </span>
          </div>
        </div>
      </div>

      <p className="text-center text-lg text-[var(--px-muted)] mt-8 arena-fade-up" style={{ animationDelay: '0.2s' }}>
        Host opens rooms in Admin → Live.{' '}
        <Link to="/leaderboard" className="text-[var(--px-cyan)] underline underline-offset-4">
          Season board
        </Link>
      </p>
    </div>
  )
}
