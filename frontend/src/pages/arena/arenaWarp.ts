import type { WarpTheme } from '../../lib/types'
import { arenaSound } from './arenaSound'
import { DEFAULT_THEME, feelOf } from './arenaTheme'

/*
 * The jump from the TV on the gate into a live room. The overlay (WarpOverlay) lives in ArenaLayout,
 * which stays mounted while the page underneath changes, so the flight never cuts.
 */
export type WarpStage = 'off' | 'in' | 'out'

/** The tunnel hides the page from just over halfway in, so the route can change unseen. */
const SWITCH_AT = 0.6
/** Never leave anyone stuck in the tunnel. */
const GIVE_UP_MS = 5000

let stage: WarpStage = 'off'
let theme: WarpTheme = DEFAULT_THEME.warp
let landed = false
let earliest = 0
let timers: number[] = []
const listeners = new Set<() => void>()

function set(next: WarpStage) {
  stage = next
  const root = document.documentElement
  root.classList.toggle('arena-warping', next === 'in')
  root.dataset.warp = theme.intensity
  root.style.setProperty('--warp-in', `${feelOf(theme).inMs}ms`)
  listeners.forEach((fn) => fn())
}

export const warpStage = () => stage
export const warpTheme = () => theme
export function subscribeWarp(fn: () => void) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export function warpTo(go: () => void, look: WarpTheme = DEFAULT_THEME.warp) {
  if (stage !== 'off') return
  theme = look
  const { inMs, loud } = feelOf(theme)
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    arenaSound.land(loud)
    go()
    return
  }
  landed = false
  earliest = performance.now() + inMs
  arenaSound.warp(inMs / 1000, loud)
  set('in')
  timers = [window.setTimeout(go, inMs * SWITCH_AT), window.setTimeout(open, GIVE_UP_MS)]
}

/** The room is on screen and ready to be seen. */
export function warpArrived() {
  if (stage !== 'in' || landed) return
  landed = true
  timers.push(window.setTimeout(open, Math.max(0, earliest - performance.now())))
}

function open() {
  if (stage !== 'in') return
  timers.forEach(clearTimeout)
  const { outMs, loud } = feelOf(theme)
  arenaSound.land(loud)
  set('out')
  timers = [window.setTimeout(() => set('off'), outMs)]
}
