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
      {look === 'quiz' && (
        <>
          <div className="qz-curtain" />
          <div className="qz-beam" />
          <div className="qz-beam qz-beam-right" />
          <div className="qz-floor" />
        </>
      )}
      {look === 'over' && <Confetti />}
    </div>
  )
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
