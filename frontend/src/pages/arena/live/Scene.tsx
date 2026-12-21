import { useEffect, useRef } from 'react'
import { DarkroomScene } from './Darkroom'
import type { RoomLookKey } from '../liveHelpers'

/** What is behind the room: a different place for every channel. Purely decorative. */
export function Scene({ look }: { look: RoomLookKey }) {
  return (
    <div className="lv-scene" data-look={look} key={look} aria-hidden>
      {look === 'image' && <DarkroomScene />}
      {look === 'class' && <div className="lv-signal" />}
      {look === 'mystery' && (
        <>
          <div className="lv-blinds" />
          <div className="lv-rain" />
          <div className="lv-rain lv-rain-near" />
          <div className="lv-lightning" />
        </>
      )}
      {look === 'code' && <CodeRain />}
      {look === 'over' && <Confetti />}
    </div>
  )
}

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

function CodeRain() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const cell = 18
    const glyphs = '01{}[]();<>=+*/&|!?#$%ABCDEF'
    let drops: number[] = []
    const colors = getComputedStyle(canvas) // live: follows theme changes
    const size = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      drops = Array.from({ length: Math.ceil(canvas.width / cell) }, () => Math.random() * -60)
      ctx.font = `${cell}px VT323, monospace`
    }
    const step = () => {
      // Fade what is there, whatever the theme's background is.
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'source-over'
      drops.forEach((y, i) => {
        // The odd red one is a bug.
        ctx.fillStyle = Math.random() < 0.012 ? colors.getPropertyValue('--accent-2') : colors.getPropertyValue('--accent')
        ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)]!, i * cell, y * cell)
        drops[i] = y * cell > canvas.height && Math.random() > 0.96 ? 0 : y + 1
      })
    }
    size()
    if (still()) {
      for (let i = 0; i < 90; i++) step()
      return
    }
    const timer = setInterval(step, 85)
    window.addEventListener('resize', size)
    return () => {
      clearInterval(timer)
      window.removeEventListener('resize', size)
    }
  }, [])
  return <canvas ref={ref} className="lv-coderain" />
}

const PAPER = ['var(--accent)', 'var(--accent-2)', '#ffffff']
function Confetti() {
  return (
    <div className="lv-confetti">
      {Array.from({ length: 46 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 61.8) % 100}%`,
            background: PAPER[i % PAPER.length],
            animationDuration: `${5 + ((i * 7) % 10) * 0.45}s`,
            animationDelay: `${-((i * 13) % 50) / 6}s`,
          }}
        />
      ))}
    </div>
  )
}
