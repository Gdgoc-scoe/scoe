import type { ReactNode } from 'react'
import type { ActivityKey } from '../../data/site'

/**
 * Illustrated slide backgrounds used until real event photos are available.
 * Built only from the Google palette + simple geometry, in the reference footer's shape language.
 */
export function SlideArt({ kind }: { kind: ActivityKey }) {
  return (
    <svg viewBox="0 0 1200 480" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id={`bg-${kind}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14171f" />
          <stop offset="1" stopColor={BG[kind]} />
        </linearGradient>
        <pattern id={`grid-${kind}`} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#ffffff" strokeOpacity="0.05" />
        </pattern>
      </defs>
      <rect width="1200" height="480" fill={`url(#bg-${kind})`} />
      <rect width="1200" height="480" fill={`url(#grid-${kind})`} />
      {ART[kind]}
    </svg>
  )
}

const BG: Record<ActivityKey, string> = {
  learn: '#17305c',
  build: '#173d26',
  connect: '#4a3a0d',
  engage: '#4a1d1a',
}

const HEX = (cx: number, cy: number, r: number) => {
  const pts = [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const a = (Math.PI / 3) * i - Math.PI / 2
      return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`
    })
    .join(' ')
  return pts
}

const ART: Record<ActivityKey, ReactNode> = {
  learn: (
    <g>
      {/* code window */}
      <g transform="translate(640 70)">
        <rect width="460" height="300" rx="22" fill="#ffffff" fillOpacity="0.06" stroke="#ffffff" strokeOpacity="0.14" />
        <circle cx="30" cy="28" r="7" fill="#ea4335" />
        <circle cx="52" cy="28" r="7" fill="#fbbc05" />
        <circle cx="74" cy="28" r="7" fill="#34a853" />
        {[
          [40, 80, 180, '#8ab4f8'],
          [70, 112, 240, '#ffffff'],
          [70, 144, 150, '#81c995'],
          [100, 176, 210, '#ffffff'],
          [100, 208, 120, '#fdd663'],
          [70, 240, 170, '#ffffff'],
        ].map(([x, y, w, c], i) => (
          <rect key={i} x={x as number} y={y as number} width={w as number} height="12" rx="6" fill={c as string} fillOpacity={c === '#ffffff' ? 0.22 : 0.85} />
        ))}
      </g>
      <circle cx="560" cy="360" r="70" fill="#4285f4" />
      <rect x="980" y="330" width="120" height="120" rx="30" fill="#4285f4" fillOpacity="0.5" />
      <polygon points={HEX(1110, 90, 44)} fill="#34a853" />
    </g>
  ),
  build: (
    <g>
      <rect x="700" y="250" width="150" height="150" rx="32" fill="#34a853" />
      <rect x="860" y="250" width="150" height="150" rx="32" fill="#4285f4" />
      <rect x="780" y="90" width="150" height="150" rx="32" fill="#fbbc05" />
      <polygon points={HEX(1080, 150, 60)} fill="#ea4335" />
      <circle cx="620" cy="140" r="26" fill="#ffffff" fillOpacity="0.15" />
      <path d="M560 380 l40 -40 l40 40" fill="none" stroke="#81c995" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  connect: (
    <g>
      {[
        [700, 120, 900, 220],
        [900, 220, 1080, 120],
        [900, 220, 860, 390],
        [700, 120, 640, 320],
        [640, 320, 860, 390],
        [1080, 120, 1110, 340],
        [1110, 340, 860, 390],
      ].map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffffff" strokeOpacity="0.22" strokeWidth="3" />
      ))}
      <circle cx="900" cy="220" r="58" fill="#fbbc05" />
      <circle cx="700" cy="120" r="34" fill="#4285f4" />
      <circle cx="1080" cy="120" r="30" fill="#ea4335" />
      <circle cx="640" cy="320" r="26" fill="#34a853" />
      <circle cx="860" cy="390" r="36" fill="#4285f4" fillOpacity="0.8" />
      <circle cx="1110" cy="340" r="24" fill="#ffffff" fillOpacity="0.3" />
    </g>
  ),
  engage: (
    <g>
      <rect x="650" y="90" width="300" height="120" rx="60" fill="#ea4335" />
      <path d="M700 200 l-20 50 l70 -40z" fill="#ea4335" />
      <rect x="820" y="250" width="300" height="120" rx="60" fill="#ffffff" fillOpacity="0.14" />
      <path d="M1070 360 l20 50 l-70 -40z" fill="#ffffff" fillOpacity="0.14" />
      {[700, 760, 820].map((x, i) => (
        <circle key={x} cx={x + 60} cy="150" r="13" fill="#ffffff" fillOpacity={0.9 - i * 0.2} />
      ))}
      <g transform="translate(1040 80)">
        <circle cx="0" cy="0" r="22" fill="#ffca28" />
        <circle cx="36" cy="0" r="22" fill="#ffca28" />
        <circle cx="18" cy="-18" r="22" fill="#ffca28" />
        <circle cx="18" cy="18" r="22" fill="#ffca28" />
      </g>
      <circle cx="590" cy="380" r="40" fill="#4285f4" />
      <circle cx="640" cy="380" r="40" fill="#4285f4" />
    </g>
  ),
}
