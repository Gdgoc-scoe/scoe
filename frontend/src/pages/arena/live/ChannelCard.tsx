import { useEffect, useRef, useState } from 'react'
import type { LiveRoomState, RoomSubphase } from '../../../lib/types'
import { arenaSound, type SoundName } from '../arenaSound'
import { channelOf, type RoomLookKey } from '../liveHelpers'

const STING: Partial<Record<RoomLookKey, SoundName>> = {
  class: 'chime',
  mystery: 'noir',
  quiz: 'fanfare',
  over: 'gameOver',
}

interface Card {
  id: number
  kind: 'channel' | 'cue'
  title: string
  line?: string
  number?: string
  look: RoomLookKey
}

/** When the host moves the room on: static, the new channel's name, and its sound. */
export function ChannelCard({ state }: { state: LiveRoomState }) {
  const { phase, subphase } = state
  const previous = useRef({ phase, subphase })
  const [card, setCard] = useState<Card | null>(null)

  useEffect(() => {
    const before = previous.current
    if (before.phase === phase && before.subphase === subphase) return
    previous.current = { phase, subphase }
    const channel = channelOf(phase)
    const id = Date.now()

    if (before.phase !== phase) {
      arenaSound.play('channel')
      const sting = subphase === 'writing' ? 'go' : subphase === 'reveal' ? 'shutter' : STING[channel.look]
      const later = sting && window.setTimeout(() => arenaSound.play(sting), 320)
      setCard({
        id, kind: 'channel', look: channel.look, title: channel.name, line: channel.line,
        number: String(channel.index + 1).padStart(2, '0'),
      })
      const done = window.setTimeout(() => setCard(null), 1900)
      return () => {
        clearTimeout(later)
        clearTimeout(done)
      }
    }

    const cues: Partial<Record<RoomSubphase, [title: string, sound: SoundName]>> = {
      reveal: ['LOOK!', 'shutter'],
      writing: ['GO!', 'go'],
      results: ['TIME!', 'fanfare'],
    }
    const cue = cues[subphase]
    if (!cue) return setCard(null)
    arenaSound.play(cue[1])
    setCard({ id, kind: 'cue', look: channel.look, title: cue[0] })
    const done = window.setTimeout(() => setCard(null), 950)
    return () => clearTimeout(done)
  }, [phase, subphase])

  return (
    <div className="lv-card-layer" role="status">
      {card && (
        <div key={card.id} className="lv-card" data-kind={card.kind} data-look={card.look}>
          {card.kind === 'channel' && <Static />}
          <div className="lv-card-text">
            {card.number && <p className="lv-card-number">CH {card.number}</p>}
            <p className="lv-card-title">{card.title}</p>
            {card.line && <p className="lv-card-line">{card.line}</p>}
          </div>
        </div>
      )}
    </div>
  )
}

/** Untuned-TV snow for a fraction of a second. */
function Static() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const image = ctx.createImageData(canvas.width, canvas.height)
    const pixels = new Uint32Array(image.data.buffer)
    const draw = () => {
      for (let i = 0; i < pixels.length; i++) {
        const v = (Math.random() * 190) | 0
        pixels[i] = 0xff000000 | (v << 16) | (v << 8) | v
      }
      ctx.putImageData(image, 0, 0)
    }
    draw()
    const timer = setInterval(draw, 50)
    return () => clearInterval(timer)
  }, [])
  return <canvas ref={ref} className="lv-static" width={128} height={72} />
}
