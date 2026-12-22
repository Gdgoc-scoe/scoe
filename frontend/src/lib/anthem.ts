/*
 * "Build It Loud" — an original 8-bar loop for GDGoC SCOE, synthesised live with Web Audio
 * (no audio files). Am – F – C – G at 112 bpm: kick/snare/hats, a saw bass, square chord
 * stabs and a lead melody. Starts only when the visitor presses play.
 */

const BPM = 112
const STEP = 60 / BPM / 4 // 16th note
const BARS = 8
const STEPS = BARS * 16

// MIDI helpers
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
// Chord roots per bar (A2, F2, C3, G2) ×2, and triads (midi) for stabs.
const ROOTS = [45, 41, 48, 43, 45, 41, 48, 43]
const CHORDS = [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62], [57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]]
// Lead: [step, midi, length in steps]. Two 4-bar phrases (question / answer).
const LEAD: Array<[number, number, number]> = [
  [0, 76, 2], [2, 76, 2], [4, 79, 2], [6, 76, 2], [8, 74, 4], [12, 72, 4],
  [16, 72, 2], [18, 74, 2], [20, 76, 4], [24, 77, 2], [26, 76, 2], [28, 74, 4],
  [32, 72, 2], [34, 74, 2], [36, 76, 2], [38, 79, 2], [40, 81, 6], [46, 79, 2],
  [48, 79, 2], [50, 77, 2], [52, 76, 2], [54, 74, 2], [56, 71, 8],
  [64, 76, 2], [66, 76, 2], [68, 79, 2], [70, 76, 2], [72, 74, 4], [76, 72, 4],
  [80, 72, 2], [82, 74, 2], [84, 76, 4], [88, 77, 2], [90, 79, 2], [92, 81, 4],
  [96, 84, 4], [100, 83, 2], [102, 81, 2], [104, 79, 4], [108, 76, 4],
  [112, 79, 2], [114, 77, 2], [116, 76, 2], [118, 74, 2], [120, 76, 8],
]

export class Anthem {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noise: AudioBuffer | null = null
  private timer = 0
  private step = 0
  private nextTime = 0
  playing = false
  private listeners = new Set<() => void>()
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }
  getPlaying = () => this.playing
  private emit() { this.listeners.forEach((f) => f()) }

  private setup() {
    if (this.ctx) return this.ctx
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) throw new Error('Web Audio not supported')
    const ctx = new AC()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 4
    this.master = ctx.createGain()
    this.master.gain.value = 0.32
    this.master.connect(comp).connect(ctx.destination)
    const len = ctx.sampleRate * 0.5
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    this.ctx = ctx
    return ctx
  }

  private env(t: number, peak: number, attack: number, decay: number) {
    const g = this.ctx!.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
    g.connect(this.master!)
    return g
  }

  private kick(t: number) {
    const o = this.ctx!.createOscillator()
    o.frequency.setValueAtTime(150, t)
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18)
    o.connect(this.env(t, 1, 0.002, 0.32))
    o.start(t); o.stop(t + 0.4)
  }
  private snare(t: number) {
    const n = this.ctx!.createBufferSource(); n.buffer = this.noise
    const bp = this.ctx!.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8
    n.connect(bp).connect(this.env(t, 0.55, 0.002, 0.16)); n.start(t); n.stop(t + 0.25)
    const o = this.ctx!.createOscillator(); o.type = 'triangle'; o.frequency.value = 190
    o.connect(this.env(t, 0.35, 0.002, 0.1)); o.start(t); o.stop(t + 0.15)
  }
  private hat(t: number, open = false) {
    const n = this.ctx!.createBufferSource(); n.buffer = this.noise
    const hp = this.ctx!.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000
    n.connect(hp).connect(this.env(t, open ? 0.16 : 0.1, 0.001, open ? 0.18 : 0.04)); n.start(t); n.stop(t + 0.25)
  }
  private tone(t: number, freq: number, dur: number, type: OscillatorType, peak: number, cutoff: number) {
    const o = this.ctx!.createOscillator(); o.type = type; o.frequency.value = freq
    const lp = this.ctx!.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff
    o.connect(lp).connect(this.env(t, peak, 0.01, dur)); o.start(t); o.stop(t + dur + 0.05)
  }

  private schedule(step: number, t: number) {
    const bar = Math.floor(step / 16) % BARS
    const s = step % 16
    // drums
    if (s === 0 || s === 8 || s === 10) this.kick(t)
    if (s === 4 || s === 12) this.snare(t)
    if (s % 2 === 0) this.hat(t, s === 14)
    // bass: driving 8ths on the root, octave jump on the "and" of 4
    if (s % 2 === 0) this.tone(t, hz(ROOTS[bar]! + (s === 14 ? 12 : 0)), STEP * 1.6, 'sawtooth', 0.22, 700)
    // chord stabs on the off-beats
    if (s === 2 || s === 6 || s === 10 || s === 14) for (const m of CHORDS[bar]!) this.tone(t, hz(m), STEP * 1.2, 'square', 0.035, 2400)
    // lead
    for (const [at, m, len] of LEAD) if (at === step % STEPS) {
      this.tone(t, hz(m), STEP * len * 0.9, 'square', 0.07, 3200)
      this.tone(t, hz(m + 12), STEP * len * 0.6, 'triangle', 0.03, 5000)
    }
  }

  start() {
    const ctx = this.setup()
    void ctx.resume()
    if (this.playing) return
    this.playing = true
    this.nextTime = ctx.currentTime + 0.08
    const tick = () => {
      while (this.nextTime < ctx.currentTime + 0.12) {
        this.schedule(this.step, this.nextTime)
        this.nextTime += STEP
        this.step = (this.step + 1) % STEPS
      }
    }
    tick()
    this.timer = window.setInterval(tick, 25)
    this.emit()
  }

  stop() {
    this.playing = false
    clearInterval(this.timer)
    void this.ctx?.suspend()
    this.emit()
  }
}

export const anthem = new Anthem()
