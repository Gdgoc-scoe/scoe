import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'

/* Small, dependency-free effects for the Rewards shop. Everything respects reduced motion. */

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Counts up/down to `value` (ease-out), so the coin meter ticks like an arcade score. */
export function useCountUp(value: number | undefined, duration = 650) {
  const [shown, setShown] = useState(value ?? 0)
  const from = useRef(value ?? 0)
  useEffect(() => {
    if (value === undefined) return
    if (prefersReducedMotion()) {
      from.current = value
      setShown(value)
      return
    }
    const start = performance.now()
    const a = from.current
    let raf = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 4)
      setShown(Math.round(a + (value - a) * eased))
      if (t < 1) raf = requestAnimationFrame(step)
      else from.current = value
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return shown
}

/** Gentle 3D tilt that follows the pointer (mouse/pen only; off for touch and reduced motion). */
export function useTilt<T extends HTMLElement>(max = 9) {
  const ref = useRef<T>(null)
  const raf = useRef(0)
  const enabled = useRef(false)
  useEffect(() => {
    enabled.current = typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReducedMotion()
  }, [])
  const onPointerMove = (e: ReactPointerEvent<T>) => {
    if (!enabled.current || !ref.current) return
    const el = ref.current
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`)
      el.style.setProperty('--lift', '-6px')
    })
  }
  const onPointerLeave = () => {
    cancelAnimationFrame(raf.current)
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--lift', '0px')
  }
  return { ref, onPointerMove, onPointerLeave }
}

const CONFETTI = ['#4285f4', '#ea4335', '#fbbc05', '#34a853', '#ffffff']

/** One-shot burst of square pixel confetti from the middle of the screen. */
export function PixelConfetti({ fire }: { fire: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (!fire || prefersReducedMotion()) return
    setActive(true)
  }, [fire])

  useEffect(() => {
    if (!active) return
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const w = (c.width = window.innerWidth)
    const h = (c.height = window.innerHeight)
    const parts = Array.from({ length: 110 }, () => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9
      const speed = 7 + Math.random() * 9
      return {
        x: w / 2, y: h * 0.55,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        s: Math.random() > 0.5 ? 8 : 5,
        c: CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!,
        life: 70 + Math.random() * 40,
      }
    })
    let raf = 0
    let frame = 0
    const tick = () => {
      frame++
      ctx.clearRect(0, 0, w, h)
      let alive = 0
      for (const p of parts) {
        if (frame > p.life) continue
        alive++
        p.vy += 0.32
        p.vx *= 0.99
        p.x += p.vx
        p.y += p.vy
        ctx.globalAlpha = Math.max(0, Math.min(1, (p.life - frame) / 25))
        ctx.fillStyle = p.c
        ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.s, p.s) // snap to a 2px grid
      }
      if (alive) raf = requestAnimationFrame(tick)
      else setActive(false)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active])

  if (!active) return null
  return createPortal(<canvas ref={canvas} aria-hidden="true" className="fixed inset-0 z-[70] pointer-events-none [image-rendering:pixelated]" />, document.body)
}

// Deterministic "random" star field so it doesn't jump between renders.
const STARS = Array.from({ length: 34 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 + 1) % 1
  return { left: r(1) * 100, top: r(2) * 100, size: r(3) > 0.75 ? 4 : 2, delay: r(4) * 3, color: CONFETTI[Math.floor(r(5) * 4)]! }
})

/** Twinkling pixel stars behind the arcade screen (pure CSS animation). */
export function StarField() {
  return (
    <div className="px-stars" aria-hidden="true">
      {STARS.map((s, i) => (
        <span key={i} style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, background: s.color, animationDelay: `${s.delay}s` }} />
      ))}
    </div>
  )
}
