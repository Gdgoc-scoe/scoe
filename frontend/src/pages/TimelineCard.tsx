import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/** A timeline card that stays hidden until it scrolls into view, then swings in. */
export function TimelineCard({ soon, style, children }: { soon: boolean; style: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  // Without IntersectionObserver (old browsers, tests) the card is simply visible.
  const [seen, setSeen] = useState(() => !('IntersectionObserver' in window))

  useEffect(() => {
    if (seen || !ref.current) return
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: 0.25 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [seen])

  return (
    <article ref={ref} className={`stop${soon ? ' soon' : ''}${seen ? ' in' : ''}`} style={style}>
      {children}
    </article>
  )
}
