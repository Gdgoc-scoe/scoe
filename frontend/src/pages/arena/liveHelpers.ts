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

/** Remaining seconds until deadline, corrected with server_now skew. */
export function remainingSeconds(state: LiveRoomState, nowMs = Date.now()): number | null {
  if (!state.phase_deadline_at) return null
  const server = new Date(state.server_now).getTime()
  const deadline = new Date(state.phase_deadline_at).getTime()
  const skew = server - Date.now()
  const left = Math.ceil((deadline - (nowMs + skew)) / 1000)
  return Math.max(0, left)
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
  image_creation_1: 'IMAGE CREATION · ROUND 1',
  image_creation_2: 'IMAGE CREATION · ROUND 2',
  murder_mystery: 'MURDER MYSTERY',
  code_fix: 'CODE FIX',
}
