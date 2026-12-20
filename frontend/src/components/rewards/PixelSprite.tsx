import { memo } from 'react'

/*
 * Original 12×12 pixel-art sprites for the Rewards shop (drawn for this project).
 * Each row is a string; each character is one pixel looked up in PALETTE ('.' = empty).
 * Rendered as SVG rects merged into horizontal runs, with crisp edges, so they stay sharp
 * at any size and cost almost nothing to draw.
 */

const PALETTE: Record<string, string> = {
  K: '#0b0b16', // outline
  W: '#ffffff',
  w: '#d7dbe0',
  Y: '#fbbc05',
  y: '#e08a00',
  B: '#4285f4',
  b: '#1a56c4',
  R: '#ea4335',
  r: '#b3261e',
  G: '#34a853',
  g: '#1e7e34',
}

export const SPRITES = {
  coin: [
    '..KKKK..',
    '.KYYYYK.',
    'KYYWYYyK',
    'KYYWYYyK',
    'KYYWYYyK',
    'KYYYYYyK',
    '.KyyyyK.',
    '..KKKK..',
  ],
  gift: [
    '...KK..KK...',
    '..KRRKKRRK..',
    '...KRKKRK...',
    'KKKKKKKKKKKK',
    'KBBBBRRBBBBK',
    'KBBBBRRBBBBK',
    'KKKKKKKKKKKK',
    '.KBBBRRBBBK.',
    '.KBBBRRBBBK.',
    '.KbbbRRbbbK.',
    '.KbbbrrbbbK.',
    '.KKKKKKKKKK.',
  ],
  trophy: [
    'KKKKKKKKKKKK',
    'KYKYYWYYYKYK',
    'KYKYYWYYYKYK',
    'KYKYYWYYYKYK',
    '.KKYYYYYyKK.',
    '...KYYYyK...',
    '....KYyK....',
    '....KyyK....',
    '...KKKKKK...',
    '..KBBBBBBK..',
    '..KKKKKKKK..',
    '............',
  ],
  shirt: [
    '..KKK..KKK..',
    '.KBBBKKBBBK.',
    'KBBBBBBBBBBK',
    'KBBBBWWBBBBK',
    'KKKBBWWBBKKK',
    '..KBBBBBBK..',
    '..KBBBBBBK..',
    '..KBBBBBBK..',
    '..KbbbbbbK..',
    '..KbbbbbbK..',
    '..KKKKKKKK..',
    '............',
  ],
  sticker: [
    '...KKKKKK...',
    '..KWWWWWWK..',
    '.KWWWWWWWWK.',
    'KWWRWWWWGWWK',
    'KWRWWWWWWGWK',
    'KBWWWWWWWWYK',
    'KWBWWWWWWYWK',
    'KWWBWWWWYWWK',
    '.KWWWWWWWWK.',
    '..KWWWWWWK..',
    '...KKKKKK...',
    '............',
  ],
  mug: [
    '............',
    '.KKKKKKKK...',
    '.KWWWWWWK...',
    '.KRRRRRRKKK.',
    '.KRWRRRRK.K.',
    '.KRWRRRRK.K.',
    '.KRRRRRRKKK.',
    '.KrrrrrrK...',
    '.KrrrrrrK...',
    '..KKKKKK....',
    'KKKKKKKKKK..',
    '............',
  ],
  ticket: [
    '............',
    '............',
    'KKKKKKKKKKKK',
    'KYYYKYYYYYYK',
    '.KYYKYRRRYK.',
    'KYYYKYYYYYYK',
    '.KYYKYRRRYK.',
    'KYYYKYYYYYYK',
    'KyyyKyyyyyyK',
    'KKKKKKKKKKKK',
    '............',
    '............',
  ],
  badge: [
    '.KKK....KKK.',
    '.KBBK..KRRK.',
    '..KBBKKRRK..',
    '...KBBRRK...',
    '....KKKK....',
    '...KYYYYK...',
    '..KYYWYYyK..',
    '..KYWYYYyK..',
    '..KYYYYYyK..',
    '..KyyyyyyK..',
    '...KyyyyK...',
    '....KKKK....',
  ],
  star: [
    '.....KK.....',
    '....KYYK....',
    '....KYYK....',
    'KKKKKYYKKKKK',
    'KYYYYYYYYYYK',
    '.KYYYWYYYyK.',
    '..KYYWYYyK..',
    '..KYYYYYyK..',
    '.KYYYKKYYyK.',
    '.KYyK..KyyK.',
    'KyyK....KyyK',
    'KKK......KKK',
  ],
  chest: [
    '............',
    '..KKKKKKKK..',
    '.KyyyyyyyyK.',
    'KyYYYYYYYYyK',
    'KKKKKYYKKKKK',
    'KyyyKWWKyyyK',
    'KyyyyKKyyyyK',
    'KyYYYYYYYYyK',
    'KyyyyyyyyyyK',
    'KKKKKKKKKKKK',
    '............',
    '............',
  ],
  robotA: [
    '.....RR.....',
    '.....KK.....',
    '..KKKKKKKK..',
    '.KBBBBBBBBK.',
    '.KBWKBBWKBK.',
    '.KBBBBBBBBK.',
    '.KBBRRRRBBK.',
    '..KKKKKKKK..',
    '..KwwwwwwK..',
    '..KwGwwGwK..',
    '..KKKKKKKK..',
    '..KK....KK..',
  ],
  robotB: [
    '.....RR.....',
    '.....KK.....',
    '..KKKKKKKK..',
    '.KBBBBBBBBK.',
    '.KBWKBBWKBK.',
    '.KBBBBBBBBK.',
    '.KBBRRRRBBK.',
    '..KKKKKKKK..',
    '..KwwwwwwK..',
    '..KwGwwGwK..',
    '..KKKKKKKK..',
    '...KK..KK...',
  ],
  clawOpen: [
    '....KKKK....',
    '....KwwK....',
    '..KKKwwKKK..',
    '.KwwwwwwwwK.',
    '.KwKKKKKKwK.',
    'KwK......KwK',
    'KwK......KwK',
    '.KwK....KwK.',
    '..KK....KK..',
    '............',
  ],
  clawClosed: [
    '....KKKK....',
    '....KwwK....',
    '..KKKwwKKK..',
    '.KwwwwwwwwK.',
    '.KwKKKKKKwK.',
    '..KwK..KwK..',
    '...KwKKwK...',
    '....KwwK....',
    '.....KK.....',
    '............',
  ],
  cloud: [
    '....WWWW........',
    '..WWWWWWWW.WWW..',
    '.WWWWWWWWWWWWWW.',
    'WWWWWWWWWWWWWWWW',
    '.wwwwwwwwwwwwww.',
    '................',
  ],
} as const satisfies Record<string, readonly string[]>

export type SpriteName = keyof typeof SPRITES

function runs(rows: readonly string[]) {
  const out: Array<{ x: number; y: number; w: number; fill: string }> = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]!
      let end = x + 1
      while (end < row.length && row[end] === ch) end++
      if (ch !== '.' && PALETTE[ch]) out.push({ x, y, w: end - x, fill: PALETTE[ch]! })
      x = end
    }
  })
  return out
}

export const PixelSprite = memo(function PixelSprite({ name, size = 48, className, title }: { name: SpriteName; size?: number; className?: string; title?: string }) {
  const rows = SPRITES[name]
  const w = rows[0]!.length
  const h = rows.length
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={size}
      height={(size * h) / w}
      shapeRendering="crispEdges"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {runs(rows).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />)}
    </svg>
  )
})
