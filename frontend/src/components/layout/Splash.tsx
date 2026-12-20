/* Brand splash — originally by Mansi (src/website), adapted: once per session, no redirect. */
import { useEffect, useRef, useState } from 'react'
import './Splash.css'

type Point = readonly [number, number]
const arms: { a: Point; b: Point; start: Point; bend: Point; color: string }[] = [
  { a: [64, 19], b: [29, 45], start: [10, 36], bend: [-15, -12], color: '#ea4335' },
  { a: [29, 45], b: [64, 71], start: [42, 84], bend: [-6, 101], color: '#4285f4' },
  { a: [96, 19], b: [131, 45], start: [118, 5], bend: [173, -9], color: '#34a853' },
  { a: [131, 45], b: [96, 71], start: [153, 62], bend: [176, 98], color: '#fbbc04' },
]

const clamp = (x: number) => Math.max(0, Math.min(1, x))
const smooth = (x: number) => { const p = clamp(x); return p * p * (3 - 2 * p) }
const out = (x: number) => 1 - Math.pow(1 - clamp(x), 3)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function curve(a: Point, c: Point, b: Point, t: number): Point {
  const u = 1 - t
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]
}

const SEEN_KEY = 'gdg-splash-seen'

/** Plays once per browser session; skipped for reduced motion. Never changes the route.
 *  Decided once per page load (cached), so React StrictMode's double render can't skip it. */
let skipDecision: boolean | null = null
function shouldSkip(): boolean {
  if (skipDecision !== null) return skipDecision
  skipDecision = decide()
  return skipDecision
}
function decide(): boolean {
  try {
    if (sessionStorage.getItem(SEEN_KEY)) return true
    sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* storage blocked — still show it */
  }
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function Splash({ onComplete }: { onComplete?: () => void }) {
  const [gone, setGone] = useState(shouldSkip)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (gone) onComplete?.()
  }, [gone, onComplete])

  useEffect(() => {
    if (gone || !root.current) return
    const el = root.current
    const wrap = el.querySelector<HTMLElement>('.orbit-mark-wrap')!
    const air = el.querySelector<HTMLElement>('.orbit-atmosphere')!
    const rule = el.querySelector<HTMLElement>('.orbit-rule')!
    const lines = Array.from(el.querySelectorAll<SVGLineElement>('.orbit-arm'))
    const trails = Array.from(el.querySelectorAll<SVGPathElement>('.orbit-trail'))
    const letters = Array.from(el.querySelectorAll<HTMLElement>('.orbit-word span'))
    let frame = 0
    const start = performance.now()
    function draw(now: number) {
      const t = (now - start) / 1000
      arms.forEach((arm, i) => {
        const delay = i * 0.075
        const p = out((t - delay) / 0.9)
        const grow = smooth((t - 0.35 - delay) / 0.62)
        const a = curve(arm.start, arm.bend, arm.a, p)
        const b: Point = [mix(a[0], arm.b[0], grow), mix(a[1], arm.b[1], grow)]
        const line = lines[i]
        line.setAttribute('x1', String(a[0]))
        line.setAttribute('y1', String(a[1]))
        line.setAttribute('x2', String(b[0]))
        line.setAttribute('y2', String(b[1]))
        line.style.opacity = String(smooth((t - delay * 0.65) / 0.22))
        trails[i].style.opacity = String(0.24 * Math.sin(Math.PI * p))
      })
      wrap.style.transform = `scale(${1 + 0.035 * Math.sin(Math.PI * smooth((t - 1.02) / 0.5))})`
      air.style.opacity = String(smooth((t - 0.25) / 0.7) * (1 - smooth((t - 2.15) / 0.65)) * 0.7)
      letters.forEach((letter, i) => {
        const q = out((t - 1.05 - i * 0.035) / 0.48)
        letter.style.opacity = String(q)
        letter.style.transform = `translateY(${(1 - q) * 17}px)`
        letter.style.filter = `blur(${(1 - q) * 3}px)`
      })
      const r = smooth((t - 1.55) / 0.5)
      rule.style.transform = `scaleX(${r})`
      rule.style.opacity = String(r)
      el.style.opacity = String(1 - smooth((t - 2.15) / 0.85))
      if (t < 3.15) frame = requestAnimationFrame(draw)
      else setGone(true)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [gone])

  if (gone) return null
  return (
    <div ref={root} className="orbit-splash" aria-hidden="true">
      <div className="orbit-atmosphere" />
      <div className="orbit-lockup">
        <div className="orbit-mark-wrap">
          <svg viewBox="0 0 160 90" fill="none">
            {arms.map((arm, i) => <path key={i} className="orbit-trail" stroke={arm.color} d={`M${arm.start.join(' ')} Q${arm.bend.join(' ')} ${arm.a.join(' ')}`} />)}
            {arms.map((arm, i) => <line key={i} className="orbit-arm" stroke={arm.color} />)}
          </svg>
        </div>
        <div className="orbit-word">
          {Array.from('GDG SCOE').map((letter, i) => <span key={i} style={{ color: ['#4285f4', '#ea4335', '#fbbc04'][i] }}>{letter === ' ' ? '\u00a0' : letter}</span>)}
        </div>
        <div className="orbit-rule" />
      </div>
    </div>
  )
}
