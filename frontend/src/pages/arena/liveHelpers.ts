import type {
  LiveMasterclassConfig,
  LiveRoomState,
  LiveRoundConfig,
  LiveRoundKey,
  MyRoundStatus,
  RoomPhase,
} from '../../lib/types'

export const PLAYABLE_PHASES: LiveRoundKey[] = [
  'image_creation_1',
  'image_creation_2',
  'murder_mystery',
  'code_fix',
]

export function roundKeyFromPhase(phase: RoomPhase): LiveRoundKey | null {
  if (PLAYABLE_PHASES.includes(phase as LiveRoundKey)) return phase as LiveRoundKey
  return null
}

export function getRoundConfig(state: LiveRoomState, key: LiveRoundKey): LiveRoundConfig {
  const block = state.config?.[key]
  if (block && typeof block === 'object' && 'title' in block) {
    return block as LiveRoundConfig
  }
  return {
    title: key,
    instructions: '',
    view_seconds: 20,
    write_seconds: 180,
    max_points: 100,
  }
}

export function getMasterclassConfig(state: LiveRoomState): LiveMasterclassConfig {
  const block = state.config?.masterclass
  if (block && typeof block === 'object' && 'headline' in block) {
    return block as LiveMasterclassConfig
  }
  return {
    title: 'Masterclass',
    headline: 'Mentor session in progress',
    body: 'Hang tight while the hosts teach. The next challenge unlocks when they advance the room.',
    tips: ['Be specific in your prompts', 'Iterate — one change at a time'],
  }
}

export function myRound(state: LiveRoomState, key: LiveRoundKey): MyRoundStatus | undefined {
  return state.my_rounds.find((r) => r.round_key === key)
}

/** How far the server's clock is ahead of this device's. Measure it when a response arrives. */
export function clockSkew(state: LiveRoomState, receivedAt = Date.now()): number {
  return new Date(state.server_now).getTime() - receivedAt
}

/** Seconds until the deadline on the server's clock (not rounded). */
export function remainingSeconds(state: LiveRoomState, skew: number, nowMs = Date.now()): number | null {
  if (!state.phase_deadline_at) return null
  return Math.max(0, (new Date(state.phase_deadline_at).getTime() - nowMs - skew) / 1000)
}

export function formatClock(total: number): string {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export const PHASE_LABEL: Record<RoomPhase, string> = {
  waiting: 'LOBBY',
  image_creation_1: 'IMAGE · R1',
  image_creation_2: 'IMAGE · R2',
  masterclass: 'MASTERCLASS',
  murder_mystery: 'MURDER MYSTERY',
  code_fix: 'CODE FIX',
  finished: 'GAME OVER',
}

export const ROUND_BADGE: Record<LiveRoundKey, string> = {
  image_creation_1: 'Image creation, round 1',
  image_creation_2: 'Image creation, round 2',
  murder_mystery: 'Murder mystery',
  code_fix: 'Code fix',
}

export type RoomLookKey = 'lobby' | 'image' | 'class' | 'mystery' | 'code' | 'over'

/** Each phase is a TV channel with its own look, sound and one-line pitch. */
export const CHANNELS: Array<{
  phase: RoomPhase
  look: RoomLookKey
  short: string
  name: string
  line: string
}> = [
  { phase: 'waiting', look: 'lobby', short: 'Lobby', name: 'LOBBY', line: 'Waiting for players' },
  { phase: 'image_creation_1', look: 'image', short: 'Image 1', name: 'IMAGE CREATION', line: 'Round 1. Remember what you see' },
  { phase: 'image_creation_2', look: 'image', short: 'Image 2', name: 'IMAGE CREATION', line: 'Round 2. Look closer this time' },
  { phase: 'masterclass', look: 'class', short: 'Class', name: 'MASTERCLASS', line: 'Eyes on the host' },
  { phase: 'murder_mystery', look: 'mystery', short: 'Mystery', name: 'MURDER MYSTERY', line: 'Somebody in here did it' },
  { phase: 'code_fix', look: 'code', short: 'Code', name: 'CODE FIX', line: 'Something in here is broken' },
  { phase: 'finished', look: 'over', short: 'End', name: 'GAME OVER', line: 'Final scores are in' },
]

export function channelOf(phase: RoomPhase) {
  const index = Math.max(0, CHANNELS.findIndex((c) => c.phase === phase))
  return { ...CHANNELS[index]!, index }
}
