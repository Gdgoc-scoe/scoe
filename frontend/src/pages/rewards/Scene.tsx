import { memo } from 'react'
import { PixelSprite } from '../../components/rewards/PixelSprite'

/* Pixel sunset world behind the claw machine: stepped sky, striped sun, drifting clouds,
   a skyline with flickering windows, scrolling ground and a walking robot.
   Everything is static SVG/CSS — no JS loop — and stops under reduced motion. */

// Deterministic pseudo-random so the layout never jumps between renders.
const rnd = (i: number, n: number) => ((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 + 1) % 1

const STARS = Array.from({ length: 40 }, (_, i) => ({ l: rnd(i, 1) * 100, t: rnd(i, 2) * 100, s: rnd(i, 3) > 0.8 ? 3 : 2, d: rnd(i, 4) * 2.4 }))

function Sun() {
  // 24×24 stepped circle with synthwave stripes cut out of the lower half
  const rows: Array<{ y: number; x: number; w: number; c: string }> = []
  const colors = ['#ffec27', '#ffec27', '#ffd23a', '#ffbf3a', '#ffa300', '#ff8a3d', '#ff6a3d', '#ff4a52', '#ff2a5a', '#ff004d']
  for (let y = 0; y < 24; y++) {
    const dy = y - 11.5
    const half = Math.floor(Math.sqrt(Math.max(0, 144 - dy * dy)))
    if (!half) continue
    if (y >= 13 && (y - 13) % 3 === 2) continue // stripe gaps
    rows.push({ y, x: 12 - half, w: half * 2, c: colors[Math.min(colors.length - 1, Math.floor(y / 2.4))]! })
  }
  return (
    <svg className="rw-sun" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
      {rows.map((r) => <rect key={r.y} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />)}
    </svg>
  )
}

function Skyline() {
  const buildings: Array<{ x: number; w: number; h: number }> = []
  let x = 0
  for (let i = 0; x < 400; i++) {
    const w = 14 + Math.floor(rnd(i, 5) * 22)
    buildings.push({ x, w, h: 34 + Math.floor(rnd(i, 6) * 70) })
    x += w + 2
  }
  return (
    <div className="rw-skyline" aria-hidden="true">
      <svg viewBox="0 0 400 120" preserveAspectRatio="none" shapeRendering="crispEdges">
        {buildings.map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={120 - b.h} width={b.w} height={b.h} fill={i % 3 === 0 ? '#2a1a4a' : '#1f1438'} />
            {Array.from({ length: Math.floor(b.h / 9) }, (_, r) =>
              Array.from({ length: Math.floor(b.w / 6) }, (_, c) => {
                const on = rnd(i * 31 + r * 7 + c, 8) > 0.62
                if (!on) return null
                return (
                  <rect
                    key={`${r}-${c}`}
                    className={rnd(i + r + c, 9) > 0.8 ? 'rw-win' : undefined}
                    style={{ animationDelay: `${rnd(i, r + c) * 3}s` }}
                    x={b.x + 2 + c * 6} y={120 - b.h + 4 + r * 9} width={2} height={3}
                    fill={rnd(i, r * c + 1) > 0.5 ? '#ffec27' : '#ffa300'}
                  />
                )
              }),
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}

export const Scene = memo(function Scene() {
  return (
    <>
      <div className="rw-sky" aria-hidden="true" />
      <div className="rw-stars" aria-hidden="true">
        {STARS.map((s, i) => <i key={i} style={{ left: `${s.l}%`, top: `${s.t}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />)}
      </div>
      <Sun />
      <div className="rw-cloud" style={{ top: '12%', animationDuration: '70s', animationDelay: '-20s' }} aria-hidden="true"><PixelSprite name="cloud" size={96} /></div>
      <div className="rw-cloud" style={{ top: '26%', animationDuration: '95s', animationDelay: '-60s', opacity: 0.6 }} aria-hidden="true"><PixelSprite name="cloud" size={64} /></div>
      <div className="rw-cloud" style={{ top: '6%', animationDuration: '120s', animationDelay: '-5s', opacity: 0.45 }} aria-hidden="true"><PixelSprite name="cloud" size={56} /></div>
      <Skyline />
      <div className="rw-ground" aria-hidden="true" />
      <div className="rw-robot" aria-hidden="true">
        <div className="rw-robot-hop relative">
          <span className="a block"><PixelSprite name="robotA" size={40} /></span>
          <span className="b block"><PixelSprite name="robotB" size={40} /></span>
        </div>
      </div>
    </>
  )
})
