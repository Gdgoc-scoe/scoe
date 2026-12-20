import { useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'

const REVEAL_SELECTOR = '.reveal, .reveal-left, .reveal-right, .reveal-scale, .section-heading-accent'

/**
 * Adds `is-in-view` to every reveal element once it scrolls into view.
 * Re-scans when `key` changes (route change) and watches for newly mounted nodes.
 */
export function useRevealOnScroll(key: string) {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in-view')
            io.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    const scan = () =>
      document.querySelectorAll(REVEAL_SELECTOR).forEach((el) => {
        if (!el.classList.contains('is-in-view')) io.observe(el)
      })
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [key])
}

let lenisInstance: Lenis | null = null
export const getLenis = () => lenisInstance

/** Smooth scrolling, as on the reference (Lenis). Disabled for reduced-motion users. */
export function useLenis() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true })
    lenisInstance = lenis
    let raf = 0
    const loop = (t: number) => {
      lenis.raf(t)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
      lenisInstance = null
    }
  }, [])
}

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const lenis = getLenis()
  if (lenis) lenis.scrollTo(el, { offset: -12 })
  else el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function scrollToTop(immediate = true) {
  const lenis = getLenis()
  if (lenis) lenis.scrollTo(0, { immediate })
  else window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' })
}

/** 0 → 1 page scroll progress. */
export function useScrollProgress() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      if (ref.current) ref.current.style.transform = `scaleX(${p})`
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])
  return ref
}

export interface Countdown {
  days: number
  hours: number
  minutes: number
  seconds: number
  done: boolean
}

export function useCountdown(targetIso: string): Countdown {
  const target = new Date(targetIso).getTime()
  const calc = (): Countdown => {
    const diff = Math.max(0, target - Date.now())
    return {
      days: Math.floor(diff / 86_400_000),
      hours: Math.floor((diff / 3_600_000) % 24),
      minutes: Math.floor((diff / 60_000) % 60),
      seconds: Math.floor((diff / 1000) % 60),
      done: diff === 0,
    }
  }
  const [state, setState] = useState(calc)
  useEffect(() => {
    let id = 0
    // Tick exactly when the displayed second changes (not on a drifting 1 s interval),
    // and skip the state update entirely when nothing visible changed.
    const tick = () => {
      const next = calc()
      setState((prev) =>
        prev.days === next.days && prev.hours === next.hours && prev.minutes === next.minutes && prev.seconds === next.seconds && prev.done === next.done
          ? prev
          : next,
      )
      if (next.done) return
      const untilNextSecond = (target - Date.now()) % 1000
      id = window.setTimeout(tick, untilNextSecond + 15)
    }
    tick()
    return () => window.clearTimeout(id)
  }, [target])
  return state
}

/** Lock body scroll while a modal is open (also pauses Lenis). */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return
    const lenis = getLenis()
    lenis?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
      lenis?.start()
    }
  }, [locked])
}
