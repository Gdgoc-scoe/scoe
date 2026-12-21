import { memo } from 'react'

/*
 * A little creature for every player, always the same one for the same id. Half of each row is
 * drawn and mirrored: # body, o eye, p pupil, m mouth, . empty.
 */
const HEADS = [
  ['...#..', '....#.', '..####'],
  ['.#....', '.##...', '.#####'],
  ['##....', '###...', '.#####'],
  ['......', '...###', '..####'],
  ['.#..#.', '.##.##', '.#####'],
  ['.....#', '....##', '..####'],
]
const EYES = [
  ['##oo##', '##op##'],
  ['#ooo##', '#oop##'],
  ['######', '##pp##'],
]
const MOUTHS = [
  ['######', '####mm'],
  ['######', '###mmm'],
  ['##m###', '###mmm'],
]
const FEET = [
  [['.#####', '.##..#'], ['.#####', '..##.#']],
  [['#.####', '..##..'], ['#.####', '.##...']],
  [['######', '#.#.#.'], ['######', '.#.#.#']],
]
const COLORS = ['#33e0ff', '#ff4d9e', '#ffe566', '#5cff8d', '#ff8a4d', '#a98bff']

function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return (h ^ (h >>> 13)) >>> 0
}

function toPath(rows: string[], wanted: string, top: number) {
  let d = ''
  rows.forEach((half, y) => {
    const row = half + half.slice(0, -1).split('').reverse().join('')
    for (let x = 0; x < row.length; x++) if (wanted.includes(row[x]!)) d += `M${x} ${y + top}h1v1h-1z`
  })
  return d
}

export const spriteColor = (id: string) => COLORS[(hash(id) >>> 11) % COLORS.length]!

export const PlayerSprite = memo(function PlayerSprite({ id, className }: { id: string; className?: string }) {
  const h = hash(id)
  const top = [...HEADS[h % HEADS.length]!, ...EYES[(h >>> 4) % EYES.length]!, ...MOUTHS[(h >>> 7) % MOUTHS.length]!]
  const [stepA, stepB] = FEET[(h >>> 9) % FEET.length]!
  return (
    <svg className={`lv-sprite ${className ?? ''}`} viewBox="0 0 11 9" shapeRendering="crispEdges" fill={spriteColor(id)} aria-hidden>
      <path d={toPath(top, '#', 0)} />
      <path d={toPath(top, 'o', 0)} fill="#fff" />
      <path d={toPath(top, 'pm', 0)} fill="#0b0b14" />
      <path className="lv-step-a" d={toPath(stepA!, '#', 7)} />
      <path className="lv-step-b" d={toPath(stepB!, '#', 7)} />
    </svg>
  )
})
