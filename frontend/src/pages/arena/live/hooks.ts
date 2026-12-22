import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import type { LiveLeaderboardRow, LiveRoomState } from '../../../lib/types'
import { arenaSound, type SoundName } from '../arenaSound'
import { clockSkew, remainingSeconds } from '../liveHelpers'

/** One shared query, however many parts of the screen show the board. */
export function useLeaderboard(code: string) {
  return useQuery({
    queryKey: ['live-lb', code],
    queryFn: () => api.get<LiveLeaderboardRow[]>(`/live/rooms/${code}/leaderboard`),
    refetchInterval: 8000,
  })
}

/** Seconds left in this phase, ticking smoothly between server polls. */
export function useCountdown(state: LiveRoomState) {
  const skew = useRef<{ stamp: string; ms: number } | null>(null)
  if (skew.current?.stamp !== state.server_now) {
    // Network delay only ever makes the skew look smaller, so the largest reading is the best one.
    // Without this the clock would wobble a little on every poll.
    const ms = clockSkew(state)
    skew.current = { stamp: state.server_now, ms: Math.max(ms, skew.current?.ms ?? ms) }
  }
  const read = () => remainingSeconds(state, skew.current!.ms)
  const [left, setLeft] = useState(read)
  useEffect(() => {
    setLeft(read())
    const t = setInterval(() => setLeft(read()), 100)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase_deadline_at, state.server_now])
  return left
}

/** Tick through the last seconds, once each. */
export function useCountdownSound(left: number | null, from: number) {
  const second = left == null ? null : Math.ceil(left)
  const previous = useRef(second)
  useEffect(() => {
    const before = previous.current
    previous.current = second
    if (second == null || before == null || second >= before || second > from || second < 1) return
    arenaSound.play(second <= 3 ? 'tickLast' : 'tick')
  }, [second, from])
}

/** Play a sound when a value changes (never on first render). */
export function useSoundOnChange<T>(value: T, sound: (now: T, before: T) => SoundName | null | undefined) {
  const previous = useRef(value)
  useEffect(() => {
    const before = previous.current
    if (Object.is(before, value)) return
    previous.current = value
    const name = sound(value, before)
    if (name) arenaSound.play(name)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
}

/** Count up to a number instead of jumping to it. */
export function useCountUp(target: number, ms = 900) {
  const [shown, setShown] = useState(target)
  const current = useRef(target)
  useEffect(() => {
    const from = current.current
    if (from === target) return
    const started = performance.now()
    let raf = 0
    const run = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - started) / ms))
      current.current = Math.round(from + (target - from) * (1 - (1 - p) ** 3))
      setShown(current.current)
      if (p < 1) raf = requestAnimationFrame(run)
    }
    raf = requestAnimationFrame(run)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return shown
}
