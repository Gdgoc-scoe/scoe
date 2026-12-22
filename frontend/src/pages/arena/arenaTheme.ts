import type { CSSProperties } from 'react'
import type { ArenaTheme, ScreenTheme, WarpTheme } from '../../lib/types'
import type { RoomLookKey } from './liveHelpers'

/** Same values as the backend's ArenaTheme, for rooms served before it had one. */
export const DEFAULT_THEME: ArenaTheme = {
  warp: { intensity: 'calm', speed: 1, colors: ['#4cc9f0', '#7b6cf6', '#2a6fdb'], background: '#05060f' },
  lobby: { accent: '#4cd7f6', second: '#8b7cf8', background: '#070b16' },
  image: { accent: '#ff6b57', second: '#ffb48a', background: '#150609' },
  masterclass: { accent: '#ffd166', second: '#5cc8ff', background: '#0a1030' },
  mystery: { accent: '#e6d3a8', second: '#ef4b5a', background: '#0a0d14' },
  quiz: { accent: '#ffd23f', second: '#ff4f8b', background: '#22061c' },
  finished: { accent: '#ffd166', second: '#f062c0', background: '#130822' },
}

export type ScreenKey = Exclude<keyof ArenaTheme, 'warp'>

export const SCREEN_OF: Record<RoomLookKey, ScreenKey> = {
  lobby: 'lobby',
  image: 'image',
  class: 'masterclass',
  mystery: 'mystery',
  quiz: 'quiz',
  over: 'finished',
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** CSS variables for a room screen. Panels, borders and quiet text are mixed from these three. */
export function screenVars(theme: ScreenTheme): CSSProperties {
  const onAccent = contrast(theme.accent, '#07080d') >= contrast(theme.accent, '#ffffff') ? '#07080d' : '#ffffff'
  return {
    '--accent': theme.accent,
    '--accent-2': theme.second,
    '--ground': theme.background,
    '--on-accent': onAccent,
  } as CSSProperties
}

/* ---- Warp ------------------------------------------------------------------- */

const FEEL = {
  calm: { inMs: 1500, outMs: 900, rings: 9, twist: 0.1, line: 2.2, streaks: 16, pace: 0.5, rows: 420, loud: 0.5 },
  normal: { inMs: 1400, outMs: 750, rings: 12, twist: 0.5, line: 3.4, streaks: 28, pace: 0.85, rows: 300, loud: 0.75 },
  wild: { inMs: 1300, outMs: 650, rings: 16, twist: 1.5, line: 5, streaks: 46, pace: 1.35, rows: 150, loud: 1 },
}
export const feelOf = (warp: WarpTheme) => {
  const feel = FEEL[warp.intensity]
  return { ...feel, inMs: feel.inMs / warp.speed, outMs: feel.outMs / warp.speed, pace: feel.pace * warp.speed }
}

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/**
 * One frame of the tunnel.
 * `into` 0 to 1: the page dissolves and the tunnel gathers pace. `out` 0 to 1: it gives way to the room.
 * Returns how far to travel per second, so that speed eases in and out instead of jumping.
 */
export function drawTunnel(
  ctx: CanvasRenderingContext2D,
  warp: WarpTheme,
  { into, out, travelled }: { into: number; out: number; travelled: number },
) {
  const { width: w, height: h } = ctx.canvas
  const feel = feelOf(warp)
  const wild = warp.intensity === 'wild'
  const px = h / 420 // line widths are designed for 420 rows
  const cx = w / 2
  const cy = h / 2

  ctx.globalCompositeOperation = 'source-over'
  ctx.clearRect(0, 0, w, h)
  ctx.globalAlpha = smooth(into * 1.9)
  ctx.fillStyle = warp.background
  ctx.fillRect(0, 0, w, h)

  // Light at the far end.
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, h * 0.55)
  glow.addColorStop(0, `${warp.colors[0]}55`)
  glow.addColorStop(1, `${warp.colors[0]}00`)
  ctx.globalAlpha = smooth(into)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  ctx.lineCap = 'round'
  for (let i = 0; i < feel.streaks; i++) {
    const angle = i * 2.399
    const at = (i * 0.137 + travelled * 0.8) % 1
    const from = at * at * w * 0.72
    const to = from + (6 + 70 * at) * px * (0.3 + into)
    ctx.globalAlpha = at * smooth(into) * 0.55
    ctx.strokeStyle = i % 4 ? '#ffffff' : warp.colors[i % warp.colors.length]!
    ctx.lineWidth = (wild ? 2.4 : 1.1) * px
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * from, cy + Math.sin(angle) * from)
    ctx.lineTo(cx + Math.cos(angle) * to, cy + Math.sin(angle) * to)
    ctx.stroke()
  }

  const shift = travelled * feel.rings
  const first = Math.floor(shift)
  for (let i = feel.rings; i >= 0; i--) {
    const depth = (i + 1 - (shift % 1)) / (feel.rings + 1)
    const size = 0.13 / depth - 0.12
    if (size <= 0.005) continue
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(depth * feel.twist * smooth(into))
    // Fade in at the far end, and out again as a ring passes you.
    ctx.globalAlpha = smooth((1 - depth) * 2.2) * smooth(into * 2.2) * (wild ? 1 : smooth((1.7 - size) / 0.9))
    ctx.strokeStyle = warp.colors[(first + i) % warp.colors.length]!
    const line = Math.max(1, feel.line * px * (0.35 + size * 2.6))
    for (const [width, alpha] of wild ? [[line, 1]] : [[line * 4, 0.16], [line, 1]]) {
      ctx.save()
      ctx.globalAlpha *= alpha!
      ctx.lineWidth = width!
      ctx.beginPath()
      ctx.roundRect((-w * size) / 2, (-h * size) / 2, w * size, h * size, Math.min(w, h) * size * 0.14)
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  }

  if (out > 0) {
    ctx.globalCompositeOperation = 'destination-out'
    if (wild) {
      // The picture opens like a TV switching on.
      ctx.globalAlpha = 1
      const wide = w * smooth(out / 0.3)
      const tall = h * Math.max(0.015, smooth((out - 0.25) / 0.75))
      ctx.fillRect(cx - wide / 2, cy - tall / 2, wide, tall)
    } else {
      // The far light grows until it is the room.
      const reach = Math.hypot(cx, cy) * 1.7 * smooth(out)
      const hole = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, reach))
      hole.addColorStop(0, '#000')
      hole.addColorStop(0.45, '#000')
      hole.addColorStop(1, 'transparent')
      ctx.globalAlpha = 1
      ctx.fillStyle = hole
      ctx.fillRect(0, 0, w, h)
      ctx.globalAlpha = smooth((out - 0.5) * 2)
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, w, h)
    }
  }
  return feel.pace * (0.25 + 0.75 * smooth(into)) * (1 - 0.6 * smooth(out))
}
