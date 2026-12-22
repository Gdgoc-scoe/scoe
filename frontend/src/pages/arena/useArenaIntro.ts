import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FOCUS_X, FPS, GLASS, GLASS_TRACK, HALF_WIDTH, RING, SCREEN_ON_FRAME, SHEET } from './arenaIntroTrack'
import { arenaSound } from './arenaSound'
import { loadRoom, savedLook, saveLook, type Room, type RoomLook } from './arenaRooms'

/*
 * The Arena intro is a pure function of scroll position: scroll -> time -> picture.
 * Nothing is ever "finished" or locked, so scrolling up simply plays it backwards.
 */

/** When the TV powers on, in seconds. UI cues below are relative to this. */
const SCREEN_ON = SCREEN_ON_FRAME / FPS
/** Seconds after power-on when the loading screen gives way to the enter-code UI. */
const UI_AT = 1.1
/** Seconds after power-on when every part of the UI is in place and usable. */
const LIVE_AT = 2.85
export const INTRO_SECONDS = SCREEN_ON + LIVE_AT + 0.25

/** When the thumb presses and releases the controller button in the footage. */
const PRESS_AT = 1.265
const RELEASE_AT = 1.43
/** The loading bar on the TV: start, duration (after power-on) and number of blocks. */
const LOAD_AT = 0.42
const LOAD_FOR = 0.55
const LOAD_BLOCKS = 17

const FINAL_GLASS_WIDTH = 1530 // scene units, including a little margin
/**
 * On upright phones the picture starts small enough for the TV and the controller to fit across the
 * window, then grows with the zoom until you are inside the screen.
 */
const PORTRAIT_VIEW_WIDTH = 1100 // scene units visible at the start
const PORTRAIT_ZOOM = [58, 118] as const // frames

const CRT_TICK_MS = 1000 / 24

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const steps = (x: number, n: number) => Math.floor(clamp01(x) * n) / n

type Mat = number[] // 3x3, row-major
const mul = (a: Mat, b: Mat): Mat => {
  const out: Mat = []
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      out.push(a[r * 3]! * b[c]! + a[r * 3 + 1]! * b[c + 3]! + a[r * 3 + 2]! * b[c + 6]!)
  return out
}
const toMatrix3d = (m: Mat) =>
  `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, m[8]].join(',')})`

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Sound effects between two moments of the intro. Only the power switch sounds in reverse. */
function playCues(from: number, to: number) {
  const passed = (at: number) => from < at && to >= at
  if (from >= SCREEN_ON && to < SCREEN_ON) arenaSound.play('powerOff')
  if (to <= from) return
  if (passed(PRESS_AT)) arenaSound.play('padDown')
  if (passed(RELEASE_AT)) arenaSound.play('padUp')
  if (passed(SCREEN_ON)) arenaSound.play('powerOn')
  if (passed(SCREEN_ON + UI_AT)) arenaSound.play('ready')
  const block = (t: number) => steps((t - SCREEN_ON - LOAD_AT) / LOAD_FOR, LOAD_BLOCKS)
  if (block(to) > block(from)) arenaSound.playLoad(block(to))
}

export function useArenaIntro() {
  const [still] = useState(reducedMotion)
  const [loaded, setLoaded] = useState(false)
  /** 'ready' at the very top, 'opening' while the card builds, 'live' once the form is usable. */
  const [phase, setPhase] = useState<'ready' | 'playing' | 'opening' | 'live'>(still ? 'live' : 'ready')

  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const screenRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLSpanElement>(null)
  const roomRef = useRef<Room | null>(null)
  const [look, setLook] = useState<RoomLook>(savedLook)
  const autoplayRef = useRef(0)

  // The room keeps its current look until the new one has arrived, so switching never blanks it.
  useEffect(() => {
    let alive = true
    loadRoom(look)
      .then((room) => {
        if (alive) roomRef.current = room
      })
      .catch(() => {
        /* No picture, but the enter-code form still works. */
      })
      .finally(() => {
        if (alive) setLoaded(true)
      })
    return () => {
      alive = false
    }
  }, [look])

  const chooseLook = useCallback((next: RoomLook) => {
    saveLook(next)
    setLook(next)
  }, [])

  const scrollRange = useCallback(() => {
    const track = trackRef.current
    const stage = stageRef.current
    if (!track || !stage) return { top: 0, length: 1 }
    return {
      top: track.getBoundingClientRect().top + window.scrollY,
      length: Math.max(1, track.offsetHeight - stage.offsetHeight),
    }
  }, [])

  const stopAutoplay = useCallback(() => {
    cancelAnimationFrame(autoplayRef.current)
    autoplayRef.current = 0
  }, [])

  /** Play from here to the end by moving the scroll position, so both controls stay in sync. */
  const play = useCallback(
    (speed = 1) => {
      stopAutoplay()
      const { top, length } = scrollRange()
      let at = clamp01((window.scrollY - top) / length)
      let last = performance.now()
      const run = (now: number) => {
        at = Math.min(1, at + (Math.min(100, Math.max(0, now - last)) / 1000 / INTRO_SECONDS) * speed)
        last = now
        const range = scrollRange()
        window.scrollTo({ top: range.top + at * range.length, behavior: 'instant' })
        autoplayRef.current = at < 1 ? requestAnimationFrame(run) : 0
      }
      autoplayRef.current = requestAnimationFrame(run)
    },
    [scrollRange, stopAutoplay],
  )

  // Any scroll input from the visitor takes over from autoplay.
  useEffect(() => {
    const keys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])
    const onKey = (e: KeyboardEvent) => {
      if (keys.has(e.key)) stopAutoplay()
    }
    window.addEventListener('wheel', stopAutoplay, { passive: true })
    window.addEventListener('touchstart', stopAutoplay, { passive: true })
    window.addEventListener('pointerdown', stopAutoplay)
    window.addEventListener('keydown', onKey)
    return () => {
      stopAutoplay()
      window.removeEventListener('wheel', stopAutoplay)
      window.removeEventListener('touchstart', stopAutoplay)
      window.removeEventListener('pointerdown', stopAutoplay)
      window.removeEventListener('keydown', onKey)
    }
  }, [stopAutoplay])

  // The renderer. Runs before paint so the first frame is never half laid out.
  useLayoutEffect(() => {
    if (!loaded) return
    const stage = stageRef.current
    const canvas = canvasRef.current
    const screen = screenRef.current
    if (!stage || !canvas || !screen) return
    const ctx = canvas.getContext('2d')

    const find = <T extends Element>(sel: string) => screen.querySelector<T>(sel)
    const all = (sel: string) => Array.from(screen.querySelectorAll<HTMLElement>(sel))
    const content = find<HTMLElement>('.crt-content')!
    const glass = find<HTMLElement>('.crt-glass')!
    const beam = find<HTMLElement>('.crt-beam')!
    const flash = find<HTMLElement>('.crt-flash')!
    const bar = find<HTMLElement>('.crt-bar')!
    const boot = find<HTMLElement>('.crt-boot')!
    const bootFill = find<HTMLElement>('.crt-boot-fill')!
    const bootLine = find<HTMLElement>('.crt-boot-line')!
    const bootPct = find<HTMLElement>('.crt-boot-pct')!
    const card = find<HTMLElement>('.crt-card')!
    const title = find<HTMLElement>('.crt-title')!
    const svgFilter = find<SVGFilterElement>('#arena-crt-filter')!
    const noise = find<SVGElement>('[data-crt=noise]')!
    const bend = find<SVGElement>('[data-crt=bend]')!
    const tear = find<SVGElement>('[data-crt=tear]')!
    const displace = find<SVGElement>('[data-crt=displace]')!
    const red = find<SVGElement>('[data-crt=red]')!

    let vw = 1
    let vh = 1
    let base = 1 // screen px per scene unit once zoomed in
    let glassTop = 0
    let glassHeight = 1
    let shown = -1 // last tick rendered
    let shownFrame = -1
    let shownRoom: Room | null = null
    let time = -1
    let currentPhase = ''

    const layout = () => {
      const wasAtEnd = currentPhase === 'live'
      vw = stage.clientWidth
      vh = stage.clientHeight
      base = vh / 1080
      canvas.width = vw
      canvas.height = vh

      const px = ([x, y]: [number, number]): [number, number] => [
        (x - 960) * base + vw / 2,
        (y - 540) * base + vh / 2,
      ]
      const path = (pts: Array<[number, number]>) =>
        `M${pts.map((p) => px(p).map((n) => n.toFixed(1)).join(' ')).join('L')}Z`
      const xs = GLASS.map((p) => px(p)[0])
      const ys = GLASS.map((p) => px(p)[1])
      const left = Math.min(...xs)
      glassTop = Math.min(...ys)
      glassHeight = Math.max(...ys) - glassTop
      const glassWidth = Math.max(...xs) - left
      screen.style.clipPath = `path('${path(GLASS)}')`
      screen.style.setProperty('--glass-x', `${left}px`)
      screen.style.setProperty('--glass-y', `${glassTop}px`)
      screen.style.setProperty('--glass-w', `${glassWidth}px`)
      screen.style.setProperty('--glass-h', `${glassHeight}px`)

      // The card is as big as the glass. On windows narrower than the glass we end up
      // "inside" the screen, so the card takes the visible part of it instead.
      const fitsGlass = vw >= FINAL_GLASS_WIDTH * base
      const portrait = vw < vh
      // Is there wall beside the TV to hold the look switch once zoomed in?
      stage.dataset.wall = (vw - FINAL_GLASS_WIDTH * base) / 2 >= 84 ? 'yes' : 'no'
      const cardWidth = fitsGlass ? 1476 * base : vw
      const unit = portrait ? Math.min(vw / 720, vh / 1180) : Math.min(base, vw / 1500)
      screen.dataset.fit = fitsGlass ? 'glass' : 'window'
      screen.dataset.layout = portrait ? 'portrait' : 'landscape'
      screen.style.setProperty('--card-w', `${cardWidth}px`)
      screen.style.setProperty('--u', `${unit}px`)
      screen.style.setProperty('--boot-u', `${unit * 1.25}px`)
      const ring = find<SVGPathElement>('.crt-ring path')!
      ring.setAttribute('d', path(RING))
      ring.setAttribute('stroke-width', String(9 * base))

      for (const [k, v] of Object.entries({ x: left, y: glassTop, width: glassWidth, height: glassHeight }))
        svgFilter.setAttribute(k, String(v))
      noise.setAttribute('baseFrequency', `0.00001 ${(0.07 / Math.max(base, 0.4)).toFixed(4)}`)

      shown = -1
      if (wasAtEnd && !still) {
        const { top, length } = scrollRange()
        window.scrollTo({ top: top + length, behavior: 'instant' })
      }
    }

    // A tiny copy of the frame, blown up: soft light to fill the window above and below the picture.
    const backdrop = document.createElement('canvas')
    backdrop.width = 16
    backdrop.height = 24
    const backdropCtx = backdrop.getContext('2d')

    const drawRoom = (frame: number, scale: number, camX: number) => {
      if (!ctx) return
      ctx.fillStyle = '#0a0a09'
      ctx.fillRect(0, 0, vw, vh)
      const room = roomRef.current
      if (!room) return
      const top = vh / 2 - 540 * scale
      if (top > 1 && backdropCtx) {
        const span = vw / scale // scene units across the window
        const fit = backdrop.width / span
        room.draw(backdropCtx, frame, backdrop.width / 2 - (camX + 240) * fit, 0, 2400 * fit, backdrop.height)
        backdropCtx.fillStyle = 'rgba(8, 8, 12, 0.6)'
        backdropCtx.fillRect(0, 0, backdrop.width, backdrop.height)
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(backdrop, 0, 0, vw, vh)
      }
      ctx.imageSmoothingEnabled = !room.pixelated
      room.draw(ctx, frame, vw / 2 - (camX + 240) * scale, top, 2400 * scale, 1080 * scale)
      if (top > 1 && backdropCtx) {
        // Blend the picture's top and bottom edges into the backdrop.
        ctx.imageSmoothingEnabled = true
        const slices = 24
        const slice = Math.ceil((1080 * scale * 0.16) / slices)
        const ky = backdrop.height / vh
        for (let i = 0; i < slices; i++) {
          ctx.globalAlpha = (1 - (i + 0.5) / slices) ** 1.5
          for (const y of [top + i * slice, vh - top - (i + 1) * slice])
            ctx.drawImage(backdrop, 0, y * ky, backdrop.width, slice * ky, 0, y, vw, slice)
        }
        ctx.globalAlpha = 1
      }
    }

    /** Everything on the TV glass, `u` seconds after it powers on. */
    const drawScreen = (u: number) => {
      const wide = 1 - (1 - clamp01(u / 0.12)) ** 3
      const tall = 0.008 + 0.992 * clamp01((u - 0.12) / 0.16) ** 2
      const opening = u < 0.3
      glass.style.background = opening ? '#000' : 'none'
      bar.style.opacity = opening ? '0' : '1'
      beam.style.visibility = opening ? 'inherit' : 'hidden'
      beam.style.transform = `scale(${wide}, ${tall})`
      flash.style.opacity = opening
        ? '0'
        : String(0.8 * Math.exp(-(u - 0.3) * 11) + (u >= UI_AT ? 0.18 * Math.exp(-(u - UI_AT) * 14) : 0))

      const loading = clamp01((u - LOAD_AT) / LOAD_FOR)
      boot.style.visibility = u > 0.3 && u < UI_AT ? 'inherit' : 'hidden'
      bootFill.style.width = `${steps(loading, LOAD_BLOCKS) * 100}%`
      bootLine.textContent = u < 0.62 ? 'PLAYER 1 CONNECTED' : 'LOADING LIVE ROOM'
      bootPct.textContent = `${Math.round(loading * 100)}%`

      const t = u - UI_AT
      card.style.visibility = t >= 0 ? 'inherit' : 'hidden'
      const open = steps(t / 0.3, 8)
      for (const el of all('.crt-ring, .crt-frame'))
        el.style.clipPath = open < 1 ? `inset(${50 * (1 - open)}% 0)` : 'none'
      const drop = steps((t - 0.1) / 0.25, 6)
      title.style.transform = drop < 1 ? `translateY(${-75 * (1 - drop)}%)` : 'none'
      title.style.opacity = String(drop && 0.2 + 0.8 * drop)
      for (const el of all('[data-at]'))
        el.style.visibility = t >= Number(el.dataset.at) ? 'inherit' : 'hidden'
      for (const el of all('[data-type]')) {
        const [from, len] = el.dataset.type!.split(' ').map(Number) as [number, number]
        const p = steps((t - from) / len, el.textContent!.length)
        el.style.clipPath = p < 1 ? `inset(-10% ${100 * (1 - p)}% -10% 0)` : 'none'
      }
    }

    const render = (t: number) => {
      const tick = Math.round(t * FPS)
      const wanted = Math.min(SHEET.frames - 1, tick)
      const room = roomRef.current
      // The UI follows the frame actually on show, so the two can never drift apart.
      const frame = room ? room.ready(wanted) : wanted
      if (tick === shown && frame === shownFrame && room === shownRoom) return
      shown = tick
      shownFrame = frame
      shownRoom = room
      const settled = frame === SHEET.frames - 1
      // Fill the window at the start; end with the glass touching top and bottom.
      const cover = Math.max(base, vw / (2 * HALF_WIDTH[frame]!))
      const ultraWide = vw / vh > 2.22 ? clamp01((frame - 70) / 45) : 0
      let scale = settled ? base : cover + (base - cover) * ultraWide
      const small = vw / PORTRAIT_VIEW_WIDTH
      if (!settled && small < base) {
        const [from, to] = PORTRAIT_ZOOM
        const p = clamp01((frame - from) / (to - from))
        scale = small * (base / small) ** (p * p * (3 - 2 * p))
      }
      const slack = Math.max(0, HALF_WIDTH[frame]! - vw / 2 / scale)
      const camX = settled ? 960 : 960 + Math.min(slack, Math.max(-slack, FOCUS_X[frame]! - 960))
      drawRoom(frame, scale, camX)

      const on = tick >= SCREEN_ON_FRAME && frame >= SCREEN_ON_FRAME
      screen.style.visibility = on ? 'visible' : 'hidden'
      if (on) {
        if (settled) screen.style.transform = 'none' // crisp text, exact clicks
        else {
          const toScene = [1 / base, 0, 960 - vw / 2 / base, 0, 1 / base, 540 - vh / 2 / base, 0, 0, 1]
          const toWindow = [scale, 0, vw / 2 - camX * scale, 0, scale, vh / 2 - 540 * scale, 0, 0, 1]
          const track = GLASS_TRACK[frame - SCREEN_ON_FRAME]!
          screen.style.transform = toMatrix3d(mul(toWindow, mul(track, toScene)))
        }
        drawScreen((tick - SCREEN_ON_FRAME) / FPS)
      }

      const next =
        !on && tick > 2 ? 'playing' // after a big jump the picture can lag a moment behind
        : tick >= (SCREEN_ON + LIVE_AT) * FPS ? 'live'
        : tick >= (SCREEN_ON + UI_AT) * FPS ? 'opening'
        : tick <= 2 ? 'ready'
        : 'playing'
      if (next !== currentPhase) {
        currentPhase = next
        setPhase(next)
      }
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${clamp01(t / INTRO_SECONDS)})`
    }

    /* ---- CRT refresh: wobbling lines, a rolling bar, colour split, the odd tear ---- */
    let crtAt = 0
    let crtTick = 0
    let kick = 0
    let nextKick = 30
    let slow = 0
    const setBand = (el: SVGElement, y: number, h: number) => {
      el.setAttribute('y', String(y))
      el.setAttribute('height', String(h))
    }
    const crt = () => {
      crtTick++
      if (--nextKick <= 0) {
        kick = 1
        nextKick = 24 + Math.random() * 40
        setBand(tear, glassTop + Math.random() * glassHeight * 0.85, glassHeight * 0.07)
      }
      const jitter = (amount: number) => (Math.random() * 2 - 1) * amount * base
      content.style.transform = `translate(${jitter(1.4 + kick * 6)}px, ${jitter(0.9 + kick * 3)}px)`
      const travel = glassHeight * 1.3
      const y = glassTop - glassHeight * 0.15 + ((crtTick * glassHeight * 0.028) % travel)
      bar.style.transform = `translateY(${y - glassTop}px)`
      screen.style.setProperty('--crt-dim', (Math.random() * 0.06).toFixed(3))
      if (screen.dataset.crt === 'full') {
        noise.setAttribute('seed', String(crtTick % 997))
        setBand(bend, y, glassHeight * 0.06)
        if (kick < 0.3) setBand(tear, glassTop - glassHeight, 1)
        displace.setAttribute('scale', String((26 + kick * 50) * base))
        red.setAttribute('dx', String((1.6 + kick * 4) * base))
      }
      kick = kick > 0.15 ? kick * 0.55 : 0
    }

    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(100, Math.max(0, now - last))
      last = now
      let target = INTRO_SECONDS
      if (!still) {
        const { top, length } = scrollRange()
        target = clamp01((window.scrollY - top) / length) * INTRO_SECONDS
      }
      // Glide towards the scroll position: wheel notches become smooth motion, both ways.
      const before = time
      if (time < 0 || autoplayRef.current || Math.abs(target - time) < 0.004) time = target
      else time += (target - time) * (1 - Math.exp(-dt / 90))
      if (before >= 0) playCues(before, time)
      // Music once the TV has booted; it stops if you scroll back out of the screen.
      arenaSound.music(time >= SCREEN_ON + LIVE_AT || (arenaSound.playingMusic() && time >= SCREEN_ON + UI_AT))
      render(time)

      if (still || shown < SCREEN_ON_FRAME) return
      if (now - crtAt >= CRT_TICK_MS) {
        crtAt = now
        crt()
      }
      // Slow device: drop the per-line warp, keep the light effects.
      slow = Math.max(0, slow + (dt > 34 ? 1 : -0.5))
      if (slow > 40) screen.dataset.crt = 'lite'
    }

    // The per-line warp is heavy, and hard to read at phone size. Touch devices get the light version,
    // and so does Safari, which can draw nothing at all for an SVG filter on page content.
    const safari = /^((?!chrome|chromium|crios|fxios|edg|android).)*safari/i.test(navigator.userAgent)
    const light = safari || window.matchMedia?.('(pointer: coarse)').matches
    screen.dataset.crt = still ? 'off' : light ? 'lite' : 'full'
    layout()
    raf = requestAnimationFrame(loop)
    const observer = new ResizeObserver(layout)
    observer.observe(stage)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      arenaSound.music(false)
    }
  }, [loaded, scrollRange, still])

  return { still, loaded, phase, play, look, chooseLook, trackRef, stageRef, canvasRef, screenRef, progressRef }
}
