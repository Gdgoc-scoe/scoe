/*
 * Tiny 8-bit sound effects (Web Audio square/triangle waves). Off by default; the choice is
 * remembered per browser. The audio context is only created after the member turns sound on.
 */

const KEY = 'gdg-rewards-sound'
let ctx: AudioContext | null = null

export function soundEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on'
  } catch {
    return false
  }
}

export function setSoundEnabled(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    /* storage blocked — sound still toggles for this visit */
  }
  enabled = on
}

let enabled = soundEnabled()

function tone(freq: number, dur = 0.08, type: OscillatorType = 'square', delay = 0, vol = 0.05) {
  if (!enabled) return
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(vol, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + dur)
  } catch {
    /* audio unavailable — stay silent */
  }
}

export const sfx = {
  select: () => tone(620, 0.04, 'square', 0, 0.035),
  open: () => { tone(240, 0.06, 'square'); tone(360, 0.07, 'triangle', 0.04) },
  coin: () => { tone(988, 0.07, 'square'); tone(1319, 0.16, 'square', 0.065) },
  win: () => [523, 659, 784, 1046, 1318].forEach((n, i) => tone(n, i === 4 ? 0.28 : 0.08, 'square', i * 0.065, 0.055)),
  error: () => { tone(200, 0.1, 'sawtooth', 0, 0.045); tone(140, 0.16, 'sawtooth', 0.08, 0.045) },
  move: () => [0, 1, 2, 3, 4, 5, 6].forEach((i) => tone(180 + (i % 2) * 30, 0.05, 'square', i * 0.1, 0.03)),
  drop: () => [0, 1, 2, 3, 4, 5, 6].forEach((i) => tone(520 - i * 45, 0.06, 'triangle', i * 0.1, 0.04)),
  grab: () => { tone(140, 0.08, 'square', 0, 0.06); tone(90, 0.1, 'square', 0.06, 0.06) },
}
