import { useEffect, useRef } from 'react'
import { cn } from '../../lib/cn'

/**
 * InkHalo — soft, coloured ink that blooms behind the cursor.
 *
 * An original canvas effect (no third-party code). It listens to pointer movement on its
 * parent element, so it can sit behind interactive content with `pointer-events: none`
 * and never steals clicks. Blobs are drawn as radial gradients on a low-resolution
 * canvas; the browser's upscaling gives the ink its softness. (A CSS blur looked similar
 * but more than doubled the per-frame cost, so it is deliberately not used.)
 *
 * - Light theme: plain alpha ink on paper. Dark theme: additive blending, so overlapping
 *   colours glow instead of turning muddy.
 * - When the pointer is idle it drifts on its own along a slow looping path.
 * - Stops completely when off-screen, when the tab is hidden, or when the user prefers
 *   reduced motion.
 */
export interface InkHaloProps {
  /** Ink colours, cycled as the cursor moves. Defaults to the Google palette. */
  colors?: readonly string[]
  /** Blob radius in CSS pixels at birth. */
  size?: number
  /** Overall strength of the ink, 0–2. */
  intensity?: number
  /** How long, in seconds, a blob lives before it has fully faded. */
  lifetime?: number
  /** Drift on its own when the pointer is idle. */
  autoplay?: boolean
  /** Seconds without pointer movement before autoplay takes over. */
  idleDelay?: number
  className?: string
}

const GOOGLE = ['#4285f4', '#ea4335', '#fbbc05', '#34a853'] as const
const MAX_BLOBS = 150
const RESOLUTION = 0.5 // canvas pixels per CSS pixel — upscaling does the softening, so no CSS blur is needed

interface Blob {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  grow: number
  life: number
  decay: number
  rgb: string
  seed: number
}

function toRgb(hex: string): string {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
}

export function InkHalo({
  colors = GOOGLE,
  size = 90,
  intensity = 1,
  lifetime = 1.9,
  autoplay = true,
  idleDelay = 1.5,
  className,
}: InkHaloProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const host = canvas?.parentElement
    if (!canvas || !host) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return // e.g. jsdom in tests

    const reduceQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
    const palette = colors.map(toRgb)
    const blobs: Blob[] = []

    let width = 0
    let height = 0
    let raf = 0
    let running = false
    let visible = true
    let colorCursor = Math.random() * palette.length
    let last: { x: number; y: number } | null = null
    let lastPointerAt = -Infinity
    let lastFrame = 0
    let clock = Math.random() * 100
    let auto: { x: number; y: number } | null = null

    const resize = () => {
      const rect = host.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.max(1, Math.round(width * RESOLUTION))
      canvas.height = Math.max(1, Math.round(height * RESOLUTION))
      ctx.setTransform(RESOLUTION, 0, 0, RESOLUTION, 0, 0)
    }

    const spawn = (x: number, y: number, dx: number, dy: number) => {
      colorCursor = (colorCursor + 0.07) % palette.length
      const speed = Math.min(Math.hypot(dx, dy), 60)
      blobs.push({
        x: x + (Math.random() - 0.5) * size * 0.25,
        y: y + (Math.random() - 0.5) * size * 0.25,
        vx: dx * 0.06 + (Math.random() - 0.5) * 0.6,
        vy: dy * 0.06 + (Math.random() - 0.5) * 0.6,
        r: size * (0.45 + Math.random() * 0.35) * (0.8 + speed / 120),
        grow: size * (0.55 + Math.random() * 0.5),
        life: 1,
        decay: 1 / (lifetime * (0.75 + Math.random() * 0.5)),
        rgb: palette[Math.floor(colorCursor)],
        seed: Math.random() * 1000,
      })
      if (blobs.length > MAX_BLOBS) blobs.splice(0, blobs.length - MAX_BLOBS)
    }

    // Lay down blobs along the path from the previous point, so fast moves stay continuous.
    const stroke = (x: number, y: number, from: { x: number; y: number } | null) => {
      if (!from) {
        spawn(x, y, 0, 0)
        return
      }
      const dx = x - from.x
      const dy = y - from.y
      const dist = Math.hypot(dx, dy)
      if (dist < size * 0.12) return
      const steps = Math.min(5, Math.ceil(dist / (size * 0.4)))
      for (let i = 1; i <= steps; i++) spawn(from.x + (dx * i) / steps, from.y + (dy * i) / steps, dx / steps, dy / steps)
    }

    const frame = (now: number) => {
      raf = 0
      const dt = Math.min(0.05, lastFrame ? (now - lastFrame) / 1000 : 1 / 60)
      lastFrame = now
      clock += dt

      // Autoplay: a slow looping path around the middle while nobody is pointing.
      if (autoplay && now - lastPointerAt > idleDelay * 1000) {
        const next = {
          x: width * (0.5 + 0.3 * Math.sin(clock * 0.55)),
          y: height * (0.46 + 0.2 * Math.sin(clock * 0.9 + 1.3)),
        }
        stroke(next.x, next.y, auto)
        if (!auto || Math.hypot(next.x - auto.x, next.y - auto.y) >= size * 0.12) auto = next
      } else {
        auto = null
      }

      const dark = document.documentElement.classList.contains('dark')
      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over'
      const strength = (dark ? 0.3 : 0.42) * intensity
      for (let i = blobs.length - 1; i >= 0; i--) {
        const b = blobs[i]
        b.life -= b.decay * dt
        if (b.life <= 0) {
          blobs.splice(i, 1)
          continue
        }
        // Ink drifts and curls a little as it spreads.
        b.vx = b.vx * 0.95 + Math.sin(clock * 0.8 + b.seed) * 0.04
        b.vy = b.vy * 0.95 + Math.cos(clock * 0.7 + b.seed) * 0.04
        b.x += b.vx * dt * 60
        b.y += b.vy * dt * 60
        b.r += b.grow * dt * b.life
        const a = strength * Math.pow(b.life, 1.4)
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r)
        g.addColorStop(0, `rgba(${b.rgb},${a})`)
        g.addColorStop(0.45, `rgba(${b.rgb},${a * 0.55})`)
        g.addColorStop(1, `rgba(${b.rgb},0)`)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
        ctx.fill()
      }

      if (running) raf = requestAnimationFrame(frame)
    }

    const shouldRun = () => visible && document.visibilityState === 'visible' && !reduceQuery?.matches
    const sync = () => {
      const want = shouldRun()
      if (want && !running) {
        running = true
        lastFrame = 0
        raf = requestAnimationFrame(frame)
      } else if (!want && running) {
        running = false
        if (raf) cancelAnimationFrame(raf)
        raf = 0
        blobs.length = 0
        ctx.clearRect(0, 0, width, height)
      }
    }

    const onMove = (e: PointerEvent) => {
      if (!running) return
      const rect = host.getBoundingClientRect()
      const p = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      // Start a fresh stroke after a pause so ink doesn't jump across the section.
      const from = performance.now() - lastPointerAt > 250 ? null : last
      stroke(p.x, p.y, from)
      if (!from || Math.hypot(p.x - from.x, p.y - from.y) >= size * 0.12) last = p
      lastPointerAt = performance.now()
    }
    const onLeave = () => {
      last = null
    }

    resize()
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
    ro?.observe(host)
    const io =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            sync()
          })
        : null
    io?.observe(host)
    host.addEventListener('pointermove', onMove, { passive: true })
    host.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', sync)
    reduceQuery?.addEventListener('change', sync)
    sync()

    return () => {
      running = false
      if (raf) cancelAnimationFrame(raf)
      ro?.disconnect()
      io?.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', sync)
      reduceQuery?.removeEventListener('change', sync)
    }
  }, [colors, size, intensity, lifetime, autoplay, idleDelay])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none select-none w-full h-full opacity-75 dark:opacity-90',
        className,
      )}
    />
  )
}
