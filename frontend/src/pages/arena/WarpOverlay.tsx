import { useEffect, useRef, useSyncExternalStore } from 'react'
import { drawTunnel, feelOf } from './arenaTheme'
import { subscribeWarp, warpStage, warpTheme } from './arenaWarp'

/** The tunnel, full screen, while a player flies from the TV into a room. */
export function WarpOverlay() {
  const stage = useSyncExternalStore(subscribeWarp, warpStage, () => 'off' as const)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const running = stage !== 'off'

  useEffect(() => {
    if (!running) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const theme = warpTheme()
    const feel = feelOf(theme)
    canvas.height = Math.min(feel.rows, window.innerHeight)
    canvas.width = Math.max(60, Math.round((canvas.height * window.innerWidth) / window.innerHeight))
    const started = performance.now()
    let last = started
    let outAt = 0
    let travelled = 0
    let pace = 0
    let raf = 0
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      travelled += (Math.min(50, Math.max(0, now - last)) / 1000) * pace
      last = now
      if (warpStage() === 'out' && !outAt) outAt = now
      pace = drawTunnel(ctx, theme, {
        into: Math.min(1, Math.max(0, now - started) / feel.inMs),
        out: outAt ? Math.min(1, (now - outAt) / feel.outMs) : 0,
        travelled,
      })
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [running])

  if (!running) return null
  return (
    <div className="arena-warp" role="status" aria-label="Entering room">
      <canvas ref={canvasRef} />
    </div>
  )
}
