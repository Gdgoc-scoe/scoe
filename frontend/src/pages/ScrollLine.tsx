import { useEffect, useRef } from 'react'

/** A line that fills as you scroll, with a badge riding its tip. Put it first inside a positioned parent. */
export function ScrollLine() {
  const line = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = line.current
    const road = el?.parentElement
    if (!el || !road) return
    const grow = () => {
      const box = road.getBoundingClientRect()
      el.style.height = `${Math.max(0, Math.min(box.height, window.innerHeight * 0.6 - box.top))}px`
    }
    grow()
    window.addEventListener('scroll', grow, { passive: true })
    window.addEventListener('resize', grow)
    return () => {
      window.removeEventListener('scroll', grow)
      window.removeEventListener('resize', grow)
    }
  }, [])

  return (
    <div ref={line} className="scroll-line" aria-hidden="true">
      <span>&lt;&gt;</span>
    </div>
  )
}
