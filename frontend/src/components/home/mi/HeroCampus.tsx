import { useEffect, useRef } from 'react'
import './HeroCampus.css'

// Coordinates are in the picture's own pixels (1152 x 864), so overlays stay aligned at any screen size.
const WINDOWS = [[272, 62], [403, 96], [496, 121], [233, 178], [392, 208], [538, 236], [196, 352], [382, 374], [494, 382], [646, 397], [890, 414], [232, 590], [422, 582], [548, 578]]
const STARS = [[330, 20], [470, 42], [610, 28], [700, 78], [770, 30], [860, 60], [930, 110], [560, 70]]

export function HeroCampus() {
  const box = useRef<HTMLDivElement>(null)

  // The picture drifts gently against the mouse.
  useEffect(() => {
    const el = box.current
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      el.style.translate = `${(0.5 - e.clientX / window.innerWidth) * 26}px ${(0.5 - e.clientY / window.innerHeight) * 16}px`
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  return (
    <div className="campus" aria-hidden="true">
      <div ref={box} className="campus-move">
        <svg viewBox="0 0 1152 864" preserveAspectRatio="xMidYMid slice">
          <image href="/images/hero/scoe-campus.webp" width="1152" height="864" />
          <polyline className="campus-graph" points="715,75 760,58 815,78 850,120 905,62 940,75" pathLength="1" />
          {STARS.map(([x, y], k) => <circle key={k} className="campus-star" cx={x} cy={y} r="2.2" style={{ animationDelay: `${k * -0.7}s` }} />)}
          {WINDOWS.map(([x, y], k) => <ellipse key={k} className="campus-light" cx={x} cy={y} rx="17" ry="20" style={{ animationDelay: `${(k * 1.7) % 9}s` }} />)}
        </svg>
      </div>
      <div className="campus-shade" />
      {Array.from({ length: 14 }, (_, k) => (
        <i key={k} className="campus-petal" style={{ left: `${(k * 37) % 100}%`, animationDelay: `${k * -1.3}s`, animationDuration: `${9 + (k % 5)}s` }} />
      ))}
    </div>
  )
}
