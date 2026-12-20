import type { ReactNode } from 'react'
import { PixelSprite } from '../../components/rewards/PixelSprite'

/*
 * Pixel claw machine. In the hero it just sways; in the redeem overlay the parent steps it
 * through a grab: aim → drop → grab → lift → carry → release. It always grabs the prize the
 * member chose — the machine is a celebration, never a game of chance.
 */

export type ClawPhase = 'sway' | 'ready' | 'aim' | 'drop' | 'grab' | 'lift' | 'carry' | 'release' | 'done' | 'miss'

export interface ClawPrize {
  key: string | number
  label: string
  art: ReactNode
}

// Prize positions in the pit (x = % of glass width, y = px from the bottom).
const SLOTS = [
  { x: 52, y: 18 },
  { x: 36, y: 12 },
  { x: 70, y: 14 },
  { x: 87, y: 22 },
  { x: 61, y: 40 },
]
const CHUTE_X = 13
const GLASS_H = 236

export const PHASE_MS = 760 // matches the 0.7s stepped CSS transitions

const HOLDING: ClawPhase[] = ['grab', 'lift', 'carry']
const TAKEN: ClawPhase[] = ['grab', 'lift', 'carry', 'release', 'done']

export function ClawMachine({
  prizes, phase = 'sway', target = 0, onPick, marquee = 'Prize Grab', deck, empty,
}: {
  prizes: ClawPrize[]
  phase?: ClawPhase
  target?: number
  onPick?: (index: number) => void
  marquee?: string
  deck?: ReactNode
  empty?: ReactNode
}) {
  const slot = SLOTS[target] ?? SLOTS[0]!
  const atTarget = phase === 'aim' || phase === 'drop' || phase === 'grab' || phase === 'lift' || phase === 'miss'
  const left = phase === 'sway' ? undefined : `${atTarget ? slot.x : CHUTE_X}%`
  const down = phase === 'drop' || phase === 'grab'
  const cable = down ? GLASS_H - slot.y - 44 - 12 - 40 + 18 : 18
  const closed = HOLDING.includes(phase) || phase === 'miss'
  const held = HOLDING.includes(phase) ? prizes[target] : undefined

  return (
    <div className="cm" aria-hidden={onPick ? undefined : true}>
      <div className="cm-marquee">
        <span className="bulbs" style={{ top: 4 }}>{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</span>
        <span className="rw-head text-[11px] sm:text-xs uppercase text-[var(--yellow)] rw-shadow-sm">{marquee}</span>
        <span className="bulbs" style={{ bottom: 3 }}>{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</span>
      </div>
      <div className="cm-body">
        <div className="cm-glass">
          <div className="cm-rail" />
          <div className={`cm-claw ${phase === 'sway' ? 'sway' : ''}`} style={left ? { left } : undefined}>
            <div className="cm-cable" style={{ height: cable }} />
            <PixelSprite name={closed ? 'clawClosed' : 'clawOpen'} size={48} />
            {held && <div className="cm-held">{held.art}</div>}
          </div>

          {prizes.slice(0, SLOTS.length).map((p, i) => {
            const gone = i === target && TAKEN.includes(phase)
            const s = SLOTS[i]!
            const inner = <span className="rw-bob block" style={{ animationDelay: `${i * 0.25}s` }}>{p.art}</span>
            return onPick ? (
              <button key={p.key} type="button" className={`cm-slot ${gone ? 'gone' : ''}`} style={{ left: `${s.x}%`, bottom: s.y }} onClick={() => onPick(i)} aria-label={`Look at ${p.label}`}>
                {inner}
              </button>
            ) : (
              <span key={p.key} className={`cm-slot ${gone ? 'gone' : ''}`} style={{ left: `${s.x}%`, bottom: s.y }}>{inner}</span>
            )
          })}
          {!prizes.length && empty && <div className="absolute inset-x-0 top-[40%] z-[3] text-center">{empty}</div>}

          {phase === 'release' && prizes[target] && (
            <div className="cm-fall" style={{ left: `${CHUTE_X}%`, top: 12 + 18 + 34 }}>{prizes[target]!.art}</div>
          )}
          <div className="cm-pit" />
          <div className={`cm-chute ${phase === 'release' || phase === 'done' ? 'flash' : ''}`}><b>Prize</b></div>
        </div>
        <div className="cm-deck">
          <span className="cm-stick"><i /></span>
          {deck}
        </div>
      </div>
      <div className="cm-legs"><i /><i /></div>
    </div>
  )
}
