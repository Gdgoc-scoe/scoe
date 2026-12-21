/* Brand intro: the <> mark opens into <GDGoC SCOE>, closes again, then the screen parts onto the site.
   Plays once per browser session and is skipped for reduced motion. Click, scroll or any key skips
   straight to the exit. Never changes the route. */
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import './Splash.css'

type Point = readonly [number, number]
type Arm = { from: Point; to: Point; color: string; light: string }
// Arms run from each bracket's tip outward, so they draw out of the point of light.
const LEFT: Arm[] = [
  { from: [29, 45], to: [64, 19], color: '#ea4335', light: '#ff7b6e' },
  { from: [29, 45], to: [64, 71], color: '#4285f4', light: '#7aaaff' },
]
const RIGHT: Arm[] = [
  { from: [131, 45], to: [96, 19], color: '#34a853', light: '#5fd17e' },
  { from: [131, 45], to: [96, 71], color: '#fbbc04', light: '#ffd65a' },
]
const WORD = 'GDGoC SCOE'
const EXIT_AT = 4.55 // seconds; skipping jumps here (brackets closed, name hidden)

const SEEN_KEY = 'gdg-splash-seen'

/** Decided once per page load (cached), so React StrictMode's double render can't skip it. */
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

function Bracket({ side, arms }: { side: 'l' | 'r'; arms: Arm[] }) {
  return (
    <svg className={`intro-br intro-br-${side}`} viewBox={side === 'l' ? '20 10 52 70' : '88 10 52 70'}>
      <defs>
        {arms.map((arm, i) => (
          <linearGradient key={i} id={`intro-g-${side}${i}`} gradientUnits="userSpaceOnUse" x1="0" x2="0"
            y1={Math.min(arm.from[1], arm.to[1]) - 7} y2={Math.max(arm.from[1], arm.to[1]) + 7}>
            <stop offset="0" stopColor={arm.light} />
            <stop offset="1" stopColor={arm.color} />
          </linearGradient>
        ))}
      </defs>
      {arms.map((arm, i) => (
        <line key={i} x1={arm.from[0]} y1={arm.from[1]} x2={arm.to[0]} y2={arm.to[1]}
          stroke={`url(#intro-g-${side}${i})`} strokeWidth="13" strokeLinecap="round" pathLength={1} />
      ))}
    </svg>
  )
}

function buildTimeline(el: HTMLElement, done: () => void): gsap.core.Timeline {
  const q = gsap.utils.selector(el)
  const word = el.querySelector<HTMLElement>('.intro-word')!
  const L = el.querySelector<SVGSVGElement>('.intro-br-l')!
  const R = el.querySelector<SVGSVGElement>('.intro-br-r')!
  const blur = el.querySelector<SVGFEGaussianBlurElement>('#intro-mb-blur')!
  const letters = q('.intro-word span')

  // Size everything from the wordmark's font size so it scales from phones to desktops.
  const F = parseFloat(getComputedStyle(word).fontSize)
  const H = F * 1.3, u = H / 70, bw = 52 * u, W = window.innerWidth
  for (const br of [L, R]) { br.style.height = `${H}px`; br.style.width = `${bw}px` }
  gsap.set(q('.intro-dot'), { width: 13 * u, height: 13 * u, xPercent: -50, yPercent: -50 })
  gsap.set(q('.intro-ring'), { width: 60 * u, height: 60 * u, xPercent: -50, yPercent: -50 })
  const pad = 0.2 * F, travel = W * 0.502 * 1.01
  const closed = { l: -60 * u, r: 8 * u }
  const open = { l: -word.getBoundingClientRect().width / 2 - pad - bw, r: word.getBoundingClientRect().width / 2 + pad }
  gsap.set([L, R], { yPercent: -50 })
  gsap.set(L, { x: closed.l })
  gsap.set(R, { x: closed.r })
  gsap.set(letters, { yPercent: 115 })

  // Film grain shimmer
  gsap.to(q('.intro-grain'), {
    x: () => gsap.utils.random(-60, 60), y: () => gsap.utils.random(-60, 60),
    duration: 0.08, repeat: -1, repeatRefresh: true, ease: 'steps(1)',
  })

  const tl = gsap.timeline({ defaults: { ease: 'expo.inOut' } })
  // Sideways motion blur on the brackets while they move fast
  const mb = { x: 0 }
  const setBlur = () => blur.setAttribute('stdDeviation', `${mb.x.toFixed(2)} 0`)
  const streak = (at: number, peak: number, dur: number) => {
    tl.to(mb, { x: peak, duration: dur * 0.45, ease: 'power2.in', onUpdate: setBlur }, at)
    tl.to(mb, { x: 0, duration: dur * 0.55, ease: 'power2.out', onUpdate: setBlur }, at + dur * 0.45)
  }

  // 1. A point of light splits in two and draws the brackets out from their tips
  tl.fromTo(q('.intro-dot'), { scale: 0 }, { scale: 1, duration: 0.45, ease: 'expo.out' }, 0.15)
  tl.to(q('.intro-dot-l'), { x: -51 * u, duration: 0.6 }, 0.5)
  tl.to(q('.intro-dot-r'), { x: 51 * u, duration: 0.6 }, 0.5)
  tl.set(q('.intro-br line'), { opacity: 1 }, 1.02)
  tl.to(q('.intro-br line'), { strokeDashoffset: 0, duration: 0.6, ease: 'expo.out' }, 1.02)
  tl.to(q('.intro-dot'), { opacity: 0, scale: 0.6, duration: 0.35, ease: 'power2.out' }, 1.05)
  tl.to(q('.intro-glow'), { opacity: 0.7, duration: 0.8, ease: 'power2.out' }, 1.0)
  // 2. Glide open; the name rises out of a mask from the centre and tightens as it lands
  tl.to(L, { x: open.l, duration: 0.95 }, 1.7)
  tl.to(R, { x: open.r, duration: 0.95 }, 1.7)
  streak(1.7, 5, 0.95)
  tl.fromTo(word, { letterSpacing: '0.22em' }, { letterSpacing: '0.02em', duration: 1.0, ease: 'expo.out' }, 1.95)
  tl.to(letters, { yPercent: 0, duration: 0.85, ease: 'expo.out', stagger: { each: 0.04, from: 'center' } }, 1.95)
  tl.to(q('.intro-glow'), { opacity: 1, scale: 1.15, duration: 1.2, ease: 'power2.out' }, 1.8)
  tl.set(q('.intro-shine'), { opacity: 1 }, 2.75)
  tl.to(q('.intro-shine'), { backgroundPosition: '-50% 0', duration: 0.8, ease: 'power2.inOut' }, 2.75)
  tl.set(q('.intro-shine'), { opacity: 0 }, 3.55)
  // 3. The name lifts away and the brackets close back into the mark
  tl.to(letters, { yPercent: -115, duration: 0.5, ease: 'expo.in', stagger: { each: 0.03, from: 'edges' } }, 3.35)
  tl.to(L, { x: closed.l, duration: 0.8 }, 3.5)
  tl.to(R, { x: closed.r, duration: 0.8 }, 3.5)
  streak(3.5, 5, 0.8)
  tl.fromTo(q('.intro-ring'), { scale: 0.6, opacity: 0.7 },
    { scale: 2.4, opacity: 0, duration: 0.9, ease: 'expo.out', immediateRender: false }, 4.18)
  tl.to([L, R], { scale: 1.06, duration: 0.25, ease: 'power2.out', yoyo: true, repeat: 1 }, 4.12)
  // 4. The halves part with the brackets riding their edges
  tl.set(el, { pointerEvents: 'none' }, EXIT_AT)
  tl.to(L, { x: closed.l - travel, duration: 1.0 }, EXIT_AT)
  tl.to(R, { x: closed.r + travel, duration: 1.0 }, EXIT_AT)
  tl.to(q('.intro-half-l'), { xPercent: -101, boxShadow: '30px 0 60px rgba(0,0,0,.45)', duration: 1.0 }, EXIT_AT)
  tl.to(q('.intro-half-r'), { xPercent: 101, boxShadow: '-30px 0 60px rgba(0,0,0,.45)', duration: 1.0 }, EXIT_AT)
  streak(EXIT_AT, 8, 1.0)
  tl.call(done, undefined, EXIT_AT + 1.0)
  return tl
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
    let tl: gsap.core.Timeline | null = null
    let cancelled = false
    const ctx = gsap.context(() => {}, el)
    // Measure only once Anton has loaded (capped, so a slow font never holds the site back).
    const fontReady = document.fonts?.load ? document.fonts.load('400 100px Anton').catch(() => undefined) : Promise.resolve()
    Promise.race([fontReady, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      if (cancelled) return
      ctx.add(() => { tl = buildTimeline(el, () => setGone(true)) })
    })
    const skip = () => { if (tl && tl.time() < EXIT_AT - 0.05) tl.seek(EXIT_AT - 0.05) }
    window.addEventListener('keydown', skip)
    window.addEventListener('wheel', skip, { passive: true })
    window.addEventListener('touchmove', skip, { passive: true })
    el.addEventListener('pointerdown', skip)
    return () => {
      cancelled = true
      window.removeEventListener('keydown', skip)
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchmove', skip)
      el.removeEventListener('pointerdown', skip)
      ctx.revert()
    }
  }, [gone])

  if (gone) return null
  return (
    <div ref={root} className="intro" aria-hidden="true">
      <svg width="0" height="0" className="intro-defs">
        <filter id="intro-mb" x="-60%" y="-20%" width="220%" height="140%">
          <feGaussianBlur id="intro-mb-blur" stdDeviation="0 0" />
        </filter>
      </svg>
      <div className="intro-half intro-half-l"><div className="intro-glow" /><div className="intro-grain" /></div>
      <div className="intro-half intro-half-r"><div className="intro-glow" /><div className="intro-grain" /></div>
      <div className="intro-stage">
        <div className="intro-ring" />
        <div className="intro-word">
          {Array.from(WORD).map((ch, i) => <span key={i} className={i > 5 ? 'is-y' : undefined}>{ch === ' ' ? '\u00a0' : ch}</span>)}
        </div>
        <div className="intro-shine">{WORD}</div>
        <Bracket side="l" arms={LEFT} />
        <Bracket side="r" arms={RIGHT} />
        <div className="intro-dot intro-dot-l" />
        <div className="intro-dot intro-dot-r" />
      </div>
    </div>
  )
}
