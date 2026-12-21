import { useEffect, useRef } from 'react'

/** Scroll progress line with a badge that rides its visible tip. */
export function ScrollLine() {
  const line = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = line.current
    const road = el?.parentElement
    if (!el || !road) return
    const grow = () => {
      const box = road.getBoundingClientRect()
      // Keep the badge below the section heading and month marker when the timeline first enters view.
      el.style.height = `${Math.max(140, Math.min(box.height, window.innerHeight * 0.6 - box.top))}px`
    }
    grow()
    window.addEventListener('scroll', grow, { passive: true })
    window.addEventListener('resize', grow)
    return () => {
      window.removeEventListener('scroll', grow)
      window.removeEventListener('resize', grow)
    }
  }, [])

  return <div ref={line} className="scroll-line" aria-hidden="true"><span>&lt;&gt;</span></div>
}
