import { CLICK_DOWN, CLICK_RATE, CLICK_UP } from './arenaClick'

/*
 * Arena audio, made in code with Web Audio: the controller click, the TV powering on, the warp into
 * a room, a sting for every round, and "Insert Code", an original 16-bar chiptune loop (gate only).
 *
 * Browsers block audio until the visitor clicks, taps or presses a key (scrolling does not count),
 * so everything stays silent until unlock() is called from one of those.
 */

const KEY = 'arena-sound'
const MUSIC_LEVEL = 0.3
const SFX_LEVEL = 0.55

/* ---- "Insert Code" ----------------------------------------------------------- */

const BPM = 126
const STEP = 60 / BPM / 4 // a 16th note
const STEPS = 16 * 16
export const LOOP_SECONDS = STEPS * STEP
const TAIL = 0.6 // echo that rings past the end, folded back onto the start
const RATE = 32000

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

type Chord = [bass: number, a: number, b: number, c: number]
const Em: Chord = [40, 64, 67, 71]
const C: Chord = [36, 60, 64, 67]
const G: Chord = [43, 62, 67, 71]
const D: Chord = [38, 62, 66, 69]
const Am: Chord = [45, 60, 64, 69]
const B: Chord = [47, 63, 66, 71]
const CHORDS = [Em, C, G, D, Em, C, Am, B, C, D, Em, G, C, D, Em, B]

/** One entry per bar: [step in the bar, MIDI note, length in steps]. */
const LEAD: Array<Array<[number, number, number]>> = [
  [[0, 76, 3], [3, 79, 3], [6, 83, 4], [10, 79, 2], [12, 76, 4]],
  [[0, 79, 3], [3, 76, 3], [6, 72, 4], [10, 74, 2], [12, 76, 4]],
  [[0, 74, 3], [3, 71, 3], [6, 79, 6], [12, 78, 2], [14, 76, 2]],
  [[0, 78, 6], [6, 74, 2], [8, 69, 8]],
  [[0, 76, 3], [3, 79, 3], [6, 83, 4], [10, 79, 2], [12, 76, 4]],
  [[0, 79, 3], [3, 81, 3], [6, 83, 4], [10, 81, 2], [12, 79, 4]],
  [[0, 81, 3], [3, 79, 3], [6, 76, 4], [10, 72, 2], [12, 76, 4]],
  [[0, 75, 6], [6, 78, 2], [8, 83, 8]],
  [[0, 84, 4], [4, 83, 2], [6, 79, 2], [8, 76, 6], [14, 79, 2]],
  [[0, 81, 4], [4, 78, 2], [6, 74, 2], [8, 78, 6], [14, 81, 2]],
  [[0, 83, 6], [6, 79, 2], [8, 76, 8]],
  [[0, 79, 2], [2, 78, 2], [4, 74, 4], [8, 71, 8]],
  [[0, 76, 4], [4, 79, 4], [8, 84, 6], [14, 83, 2]],
  [[0, 81, 4], [4, 78, 4], [8, 74, 6], [14, 76, 2]],
  [[0, 79, 3], [3, 76, 3], [6, 71, 10]],
  [[0, 75, 2], [2, 78, 2], [4, 83, 2], [6, 87, 2], [8, 83, 8]],
]

/** Console-style pulse wave. `duty` sets the character: 0.5 hollow, 0.25 bright, 0.125 thin. */
function pulse(ctx: BaseAudioContext, duty: number) {
  const n = 32
  const real = new Float32Array(n)
  const imag = new Float32Array(n)
  for (let k = 1; k < n; k++) {
    real[k] = (2 / (k * Math.PI)) * Math.sin(Math.PI * k * duty)
  }
  return ctx.createPeriodicWave(real, imag)
}

function noiseBuffer(ctx: BaseAudioContext, seconds: number) {
  const buf = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buf
}

/** Render the whole tune once. Looping a finished buffer never stutters, however busy the page is. */
export async function renderMusic(): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(1, Math.ceil((LOOP_SECONDS + TAIL) * RATE), RATE)
  const out = ctx.createDynamicsCompressor()
  out.threshold.value = -16
  out.ratio.value = 3
  // Take the edge off the square waves, like a small TV speaker would.
  const warm = ctx.createBiquadFilter()
  warm.type = 'lowpass'
  warm.frequency.value = 7000
  out.connect(warm).connect(ctx.destination)

  const echo = ctx.createDelay(1)
  echo.delayTime.value = STEP * 3
  const feedback = ctx.createGain()
  feedback.gain.value = 0.25
  const wet = ctx.createGain()
  wet.gain.value = 0.28
  echo.connect(feedback).connect(echo)
  echo.connect(wet).connect(out)

  const lead = pulse(ctx, 0.25)
  const arp = pulse(ctx, 0.125)
  const hiss = noiseBuffer(ctx, 0.5)

  const note = (at: number, freq: number, length: number, level: number, wave: PeriodicWave | 'triangle', send = false) => {
    const osc = ctx.createOscillator()
    if (wave === 'triangle') osc.type = 'triangle'
    else osc.setPeriodicWave(wave as PeriodicWave)
    osc.frequency.value = freq
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + 0.004)
    gain.gain.linearRampToValueAtTime(level * 0.6, at + Math.min(0.09, length * 0.5))
    gain.gain.setValueAtTime(level * 0.6, at + length * 0.8)
    gain.gain.linearRampToValueAtTime(0, at + length)
    osc.connect(gain).connect(out)
    if (send) gain.connect(echo)
    osc.start(at)
    osc.stop(at + length + 0.01)
    return osc
  }
  const drum = (at: number, level: number, length: number, type: BiquadFilterType, freq: number) => {
    const src = ctx.createBufferSource()
    src.buffer = hiss
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = freq
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(level, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + length)
    src.connect(filter).connect(gain).connect(out)
    src.start(at, Math.random() * 0.2, length)
  }
  const kick = (at: number) => {
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(170, at)
    osc.frequency.exponentialRampToValueAtTime(45, at + 0.09)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.55, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.16)
    osc.connect(gain).connect(out)
    osc.start(at)
    osc.stop(at + 0.17)
  }

  CHORDS.forEach(([bass, ...triad], bar) => {
    const start = bar * 16 * STEP
    for (const [step, midi, length] of LEAD[bar]!) {
      const at = start + step * STEP
      const osc = note(at, hz(midi), length * STEP * 0.92, 0.17, lead, true)
      // Vibrato on held notes.
      if (length >= 6) {
        const lfo = ctx.createOscillator()
        lfo.frequency.value = 6
        const depth = ctx.createGain()
        depth.gain.setValueAtTime(0, at + 0.18)
        depth.gain.linearRampToValueAtTime(hz(midi) * 0.008, at + 0.35)
        lfo.connect(depth).connect(osc.frequency)
        lfo.start(at)
        lfo.stop(at + length * STEP)
      }
    }
    const up = [triad[0]!, triad[1]!, triad[2]!, triad[1]!]
    for (let s = 0; s < 16; s++) {
      const at = start + s * STEP
      note(at, hz(up[s % 4]!), STEP * 0.7, 0.05, arp)
      if (s % 2 === 0) note(at, hz(bass + (s % 8 === 6 ? 12 : 0)), STEP * 1.7, 0.4, 'triangle')
      if (s === 0 || s === 8 || (s === 10 && bar % 2)) kick(at)
      if (s === 4 || s === 12 || (bar % 8 === 7 && s > 12)) drum(at, 0.26, 0.13, 'bandpass', 1900)
      if (s % 2 === 0) drum(at, s % 4 === 2 ? 0.09 : 0.05, 0.035, 'highpass', 7000)
    }
  })

  const full = await ctx.startRendering()
  const length = Math.round(LOOP_SECONDS * RATE)
  const loop = new AudioBuffer({ length, numberOfChannels: 1, sampleRate: RATE })
  const src = full.getChannelData(0)
  const dst = loop.getChannelData(0)
  dst.set(src.subarray(0, length))
  for (let i = length; i < src.length; i++) dst[i - length]! += src[i]!
  return loop
}

/* ---- Effects: each one schedules itself on `ctx` at time `t` ------------------ */

function decodeClick(ctx: BaseAudioContext, base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  const samples = new Int16Array(bytes.buffer)
  const buf = ctx.createBuffer(1, samples.length, CLICK_RATE)
  buf.getChannelData(0).set(Float32Array.from(samples, (s) => s / 32768))
  return buf
}

export function createEffects(ctx: BaseAudioContext, out: AudioNode) {
  const down = decodeClick(ctx, CLICK_DOWN)
  const up = decodeClick(ctx, CLICK_UP)
  const hiss = noiseBuffer(ctx, 1)

  const envelope = (t: number, level: number, attack: number, length: number) => {
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(level, t + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    gain.connect(out)
    return gain
  }
  const tone = (t: number, from: number, to: number, length: number, level: number, type: OscillatorType = 'square') => {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(from, t)
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + length)
    osc.connect(envelope(t, level, 0.003, length))
    osc.start(t)
    osc.stop(t + length + 0.01)
  }
  const sample = (t: number, buffer: AudioBuffer, level: number, speed = 1) => {
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.playbackRate.value = speed
    const gain = ctx.createGain()
    gain.gain.value = level
    src.connect(gain).connect(out)
    src.start(t)
  }
  const swish = (t: number, from: number, to: number, length: number, level: number) => {
    const src = ctx.createBufferSource()
    src.buffer = hiss
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 1.2
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + length)
    src.connect(filter).connect(envelope(t, level, length * 0.15, length))
    src.start(t, 0, length)
  }

  return {
    /** The thumb pressing the controller in the footage. */
    padDown(t: number) {
      sample(t, down, 0.9)
      tone(t, 190, 90, 0.05, 0.25, 'sine')
    },
    padUp(t: number) {
      sample(t, up, 0.6)
    },
    /** Buttons and links on the page: the same switch, lighter, with a blip. */
    click(t: number) {
      sample(t, down, 0.5, 1.15)
      tone(t + 0.004, 660, 990, 0.06, 0.11)
    },
    key(t: number) {
      sample(t, up, 0.35, 1.3)
      tone(t, 880, 880, 0.03, 0.05)
    },
    /** CRT power-on: relay thunk, degauss hum shaking itself out, static opening up. */
    powerOn(t: number) {
      sample(t, down, 0.8, 0.55)
      tone(t, 130, 38, 0.28, 0.8, 'sine')
      swish(t + 0.02, 500, 7000, 0.45, 0.3)
      for (const [freq, level] of [[50, 0.4], [100, 0.32], [150, 0.14]] as const) {
        const osc = ctx.createOscillator()
        osc.type = 'triangle'
        osc.frequency.value = freq
        const wobble = ctx.createOscillator()
        wobble.frequency.setValueAtTime(17, t)
        wobble.frequency.linearRampToValueAtTime(7, t + 0.8)
        const depth = ctx.createGain()
        depth.gain.value = freq * 0.06
        wobble.connect(depth).connect(osc.frequency)
        osc.connect(envelope(t, level, 0.02, 0.85))
        osc.start(t)
        wobble.start(t)
        osc.stop(t + 0.9)
        wobble.stop(t + 0.9)
      }
      tone(t + 0.05, 2600, 7800, 0.35, 0.03, 'sine')
    },
    powerOff(t: number) {
      sample(t, up, 0.8, 0.6)
      tone(t, 900, 45, 0.22, 0.16, 'sine')
      swish(t, 5000, 300, 0.2, 0.16)
    },
    /** One block of the loading bar, `n` from 0 to 1. */
    load(t: number, n: number) {
      tone(t, 330 + 440 * n, 330 + 440 * n, 0.03, 0.06)
    },
    /** Boot finished. */
    ready(t: number) {
      ;[64, 71, 76, 79, 83, 88].forEach((midi, i) => tone(t + i * 0.055, hz(midi), hz(midi), i === 5 ? 0.42 : 0.09, 0.14))
      tone(t + 0.275, hz(52), hz(52), 0.5, 0.3, 'triangle')
    },
    /** Flying into the TV: a motor winding up, faster and higher. `land` ends it. */
    warp(t: number, length = 1.5, loud = 1) {
      const spin = ctx.createGain()
      spin.gain.value = 0.6
      const wobble = ctx.createOscillator()
      wobble.frequency.setValueAtTime(7, t)
      wobble.frequency.exponentialRampToValueAtTime(10 + 24 * loud, t + length)
      const depth = ctx.createGain()
      depth.gain.value = 0.4
      wobble.connect(depth).connect(spin.gain)
      // Louder all the way up, cut off by the landing.
      const swell = ctx.createGain()
      swell.gain.setValueAtTime(0.25 * loud, t)
      swell.gain.exponentialRampToValueAtTime(1.1 * loud, t + length - 0.15)
      swell.gain.linearRampToValueAtTime(0, t + length + 0.25)
      spin.connect(swell).connect(out)
      const low = ctx.createBiquadFilter()
      low.type = 'lowpass'
      low.frequency.setValueAtTime(260, t)
      low.frequency.exponentialRampToValueAtTime(900 + 2700 * loud, t + length)
      low.connect(spin)
      for (const detune of [-9, 0, 11]) {
        const osc = ctx.createOscillator()
        osc.type = 'sawtooth'
        osc.detune.value = detune
        osc.frequency.setValueAtTime(48, t)
        osc.frequency.exponentialRampToValueAtTime(150 + 370 * loud, t + length)
        const level = ctx.createGain()
        level.gain.value = 0.22
        osc.connect(level).connect(low)
        osc.start(t)
        osc.stop(t + length + 0.3)
      }
      const air = ctx.createBufferSource()
      air.buffer = hiss
      air.loop = true
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.Q.value = 1.5
      band.frequency.setValueAtTime(250, t)
      band.frequency.exponentialRampToValueAtTime(1500 + 3700 * loud, t + length)
      air.connect(band).connect(spin)
      air.start(t)
      air.stop(t + length + 0.3)
      wobble.start(t)
      wobble.stop(t + length + 0.3)
    },
    land(t: number, loud = 1) {
      tone(t, 170, 36, 0.4, 0.8 * loud, 'sine')
      swish(t, 6000, 220, 0.5, 0.35 * loud)
      ;[76, 83, 88].forEach((midi, i) => tone(t + 0.05 + i * 0.05, hz(midi), hz(midi), 0.3, 0.12))
    },
    /** Changing channel between rounds. */
    channel(t: number) {
      sample(t, down, 0.8, 0.8)
      swish(t, 3200, 1800, 0.2, 0.4)
      tone(t + 0.14, 1250, 300, 0.09, 0.14)
      sample(t + 0.2, up, 0.6, 0.8)
    },
    go(t: number) {
      ;[523, 523, 1046].forEach((freq, i) => tone(t + i * 0.13, freq, freq, i === 2 ? 0.4 : 0.09, 0.22))
    },
    tick(t: number) {
      tone(t, 1050, 1050, 0.05, 0.22)
    },
    tickLast(t: number) {
      tone(t, 1480, 1480, 0.07, 0.24)
      tone(t, 185, 120, 0.09, 0.3, 'triangle')
    },
    /** Camera shutter: the picture appears, then closes. */
    shutter(t: number) {
      sample(t, down, 0.9, 0.9)
      swish(t + 0.01, 5000, 1500, 0.06, 0.4)
      sample(t + 0.11, up, 0.9, 0.7)
    },
    /** An entry stamped and locked in. */
    lock(t: number) {
      tone(t, 150, 50, 0.16, 0.8, 'sine')
      sample(t, down, 0.9, 0.6)
      ;[76, 83].forEach((midi, i) => tone(t + 0.14 + i * 0.08, hz(midi), hz(midi), 0.18, 0.2))
    },
    coin(t: number) {
      tone(t, 988, 988, 0.08, 0.2)
      tone(t + 0.075, 1319, 1319, 0.36, 0.2)
    },
    arrive(t: number) {
      tone(t, 420, 840, 0.09, 0.09)
    },
    typewriter(t: number) {
      sample(t, up, 0.4, 0.95 + Math.random() * 0.2)
    },
    chime(t: number) {
      ;[71, 76, 80].forEach((midi, i) => tone(t + i * 0.17, hz(midi), hz(midi), 0.55, 0.3, 'triangle'))
    },
    /** Murder Mystery: two low notes that should not be next to each other. */
    noir(t: number) {
      for (const [at, freq] of [[0, 110], [0, 116.5], [0.55, 82.4], [0.55, 87.3]] as const) {
        const osc = ctx.createOscillator()
        osc.type = 'triangle'
        osc.frequency.value = freq
        osc.connect(envelope(t + at, 0.42, 0.12, 0.9))
        osc.start(t + at)
        osc.stop(t + at + 1)
      }
      tone(t + 0.55, 1760, 1720, 0.7, 0.07, 'sine')
    },
    /** Code Fix: an old modem finding its line. */
    modem(t: number) {
      const pitches = [1200, 2200, 1200, 980, 1650, 1180, 2100, 1850, 1070, 1270, 2025, 2225]
      pitches.forEach((freq, i) => tone(t + i * 0.045, freq, freq, 0.06, 0.2))
    },
    fanfare(t: number) {
      ;[
        [0, 67], [0.11, 72], [0.22, 76], [0.33, 79], [0.55, 76], [0.66, 79],
      ].forEach(([at, midi], i, all) => {
        const length = i === all.length - 1 ? 0.7 : 0.13
        tone(t + at!, hz(midi!), hz(midi!), length, 0.22)
        tone(t + at!, hz(midi! - 12), hz(midi! - 12), length, 0.3, 'triangle')
      })
    },
    gameOver(t: number) {
      ;[
        [0, 84], [0.16, 79], [0.32, 76], [0.48, 81], [0.6, 83], [0.72, 81], [0.86, 80], [1.0, 84],
      ].forEach(([at, midi], i, all) => {
        const length = i === all.length - 1 ? 1 : 0.15
        tone(t + at!, hz(midi!), hz(midi!), length, 0.2)
        tone(t + at!, hz(midi! - 24), hz(midi! - 24), length, 0.34, 'triangle')
      })
    },
    error(t: number) {
      tone(t, 196, 185, 0.16, 0.32, 'sawtooth')
      tone(t + 0.14, 147, 131, 0.3, 0.32, 'sawtooth')
    },
  }
}

/* ---- Player ------------------------------------------------------------------ */

type Effects = ReturnType<typeof createEffects>
export type SoundName = Exclude<keyof Effects, 'load' | 'warp' | 'land'>

class ArenaSound {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicGain: GainNode | null = null
  private effects: Effects | null = null
  private tune: Promise<AudioBuffer> | null = null
  private source: AudioBufferSourceNode | null = null
  private wantMusic = false
  private enabled = readPreference()
  private listeners = new Set<() => void>()

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  /** True once sound is both switched on and allowed by the browser. */
  isOn = () => this.enabled && this.ctx?.state === 'running'
  private emit = () => this.listeners.forEach((fn) => fn())

  /** Render the tune ahead of time. Needs no permission, so do it while the page loads. */
  prepare = () => {
    if (!this.enabled || this.tune) return
    this.tune = renderMusic()
    this.tune.catch(() => {})
  }

  /** Call from a click, tap or key press. Safe to call often. */
  unlock = () => {
    if (!this.enabled) return
    if (!this.ctx) {
      const AC = window.AudioContext
      if (!AC) return
      const ctx = new AC()
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -8
      limiter.ratio.value = 8
      this.master = ctx.createGain()
      this.master.connect(limiter).connect(ctx.destination)
      const fx = ctx.createGain()
      fx.gain.value = SFX_LEVEL
      fx.connect(this.master)
      this.musicGain = ctx.createGain()
      this.musicGain.gain.value = 0
      this.musicGain.connect(this.master)
      this.effects = createEffects(ctx, fx)
      ctx.addEventListener('statechange', this.emit)
      this.ctx = ctx
    }
    if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume().catch(() => {})
    this.syncMusic()
  }

  toggle = () => {
    const on = !this.isOn()
    this.enabled = on
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off')
    } catch {
      /* Not remembered, still works for this visit. */
    }
    if (on) {
      this.unlock()
      this.play('click')
    } else {
      this.syncMusic(true)
      void this.ctx?.suspend()
    }
    this.emit()
  }

  play = (name: SoundName) => {
    // `resume()` may still be settling right after the first click: that sound should still play.
    if (this.enabled && this.ctx && this.effects && !document.hidden) this.effects[name](this.ctx.currentTime + 0.005)
  }
  warp = (length: number, loud: number) => {
    if (this.enabled && this.ctx && !document.hidden) this.effects?.warp(this.ctx.currentTime + 0.005, length, loud)
  }
  land = (loud: number) => {
    if (this.enabled && this.ctx && !document.hidden) this.effects?.land(this.ctx.currentTime + 0.005, loud)
  }
  playLoad = (n: number) => {
    if (this.isOn()) this.effects?.load(this.ctx!.currentTime + 0.005, n)
  }

  music = (on: boolean) => {
    if (this.wantMusic === on) return
    this.wantMusic = on
    this.syncMusic()
  }

  playingMusic = () => this.wantMusic

  /** Hiding the tab. */
  pause = (paused: boolean) => {
    if (!this.ctx || !this.enabled) return
    if (paused) void this.ctx.suspend()
    else void this.ctx.resume().catch(() => {})
  }

  private syncMusic(stopNow = false) {
    const { ctx, musicGain } = this
    if (!ctx || !musicGain) return
    if (this.wantMusic && this.enabled && !stopNow) {
      if (this.source) return
      this.prepare()
      void this.tune?.then((buffer) => {
        if (!this.wantMusic || !this.enabled || this.source) return
        const src = ctx.createBufferSource()
        src.buffer = buffer
        src.loop = true
        src.connect(musicGain)
        const t = ctx.currentTime
        musicGain.gain.cancelScheduledValues(t)
        musicGain.gain.setValueAtTime(0, t)
        musicGain.gain.linearRampToValueAtTime(MUSIC_LEVEL, t + 0.8)
        src.start(t)
        this.source = src
      }, () => {})
    } else if (this.source) {
      const t = ctx.currentTime
      musicGain.gain.cancelScheduledValues(t)
      musicGain.gain.setTargetAtTime(0, t, 0.08)
      this.source.stop(stopNow ? t : t + 0.5)
      this.source = null
    }
  }
}

function readPreference() {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

export const arenaSound = new ArenaSound()
