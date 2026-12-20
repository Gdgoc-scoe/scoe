import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { api, ApiError, mediaUrl } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { keys, useMyRewards, useMyStats, useRewards } from '../../lib/queries'
import type { CoinBalance, Redemption, RedemptionStatus, Reward } from '../../lib/types'
import { PixelSprite, type SpriteName } from '../../components/rewards/PixelSprite'
import { ClawMachine, PHASE_MS, type ClawPhase, type ClawPrize } from './ClawMachine'
import { Scene } from './Scene'
import { PixelConfetti, prefersReducedMotion, useCountUp } from './fx'
import { setSoundEnabled, sfx, soundEnabled } from './sfx'
import './rewards.css'

const ACCENTS = ['#29adff', '#00e436', '#ff77a8', '#ffa300']
const TITLE = ['#ffec27', '#ffa300', '#ff77a8', '#29adff', '#00e436']
const STATUS: Record<RedemptionStatus, { label: string; color: string }> = {
  pending: { label: 'Checking', color: '#ffec27' },
  approved: { label: 'Approved', color: '#00e436' },
  fulfilled: { label: 'Collected', color: '#29adff' },
  rejected: { label: 'Rejected', color: '#ff004d' },
  cancelled: { label: 'Cancelled', color: '#83769c' },
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const pad = (n: number) => String(Math.max(0, n)).padStart(4, '0')
const reqNo = (id: number) => `#${String(id).padStart(4, '0')}`
const isLimited = (r: Reward) => r.stock !== null && r.stock > 0 && r.stock <= 3

function Art({ r, size = 56 }: { r: Pick<Reward, 'image_url' | 'icon'>; size?: number }) {
  const img = mediaUrl(r.image_url)
  if (img) return <img src={img} alt="" className="rw-pixelated object-contain" style={{ width: size, height: size }} loading="lazy" decoding="async" />
  return <PixelSprite name={r.icon as SpriteName} size={size} />
}

function CoinIcon({ size = 16, spin = false }: { size?: number; spin?: boolean }) {
  return <span className={spin ? 'rw-coin-spin' : 'inline-block'} aria-hidden="true"><PixelSprite name="coin" size={size} /></span>
}

function scrollToShelf() {
  document.getElementById('loot-shelf')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
}

/* ── Player chip (the minimised profile) ───────────────────────────────────────── */

function PlayerChip({ username, rank, balance, items, popup, sound, onSound }: {
  username: string; rank: number | null | undefined; balance: CoinBalance | undefined; items: Reward[]
  popup: { key: number; text: string } | null; sound: boolean; onSound: () => void
}) {
  const coins = useCountUp(balance?.available)
  const target = useMemo(() => {
    if (!balance) return null
    return items
      .filter((r) => !r.sold_out && (r.per_user_limit === null || r.my_active < r.per_user_limit) && r.cost > balance.available)
      .sort((a, b) => a.cost - b.cost)[0] ?? null
  }, [items, balance])
  const segs = target && balance ? Math.round(Math.min(1, balance.available / target.cost) * 10) : 0
  const tooltip = balance ? `Leaderboard points ${balance.earned} · on hold ${balance.held} · spent ${balance.spent}` : undefined

  return (
    <div className="rw-chip rw-chamfer-sm flex items-center gap-3 px-3 py-2">
      <span className="hidden sm:block" aria-hidden="true"><PixelSprite name="robotA" size={26} /></span>
      <div className="min-w-0">
        <div className="rw-silk text-[11px] text-[var(--green)] truncate max-w-[9rem]">1P @{username}</div>
        <div className="rw-head text-[8px] text-[var(--dim)]">{rank ? `★ Rank #${rank}` : '★ Unranked'}</div>
      </div>
      <div className="relative flex items-center gap-2 pl-3 border-l-2 border-[var(--steel)]" title={tooltip}>
        <CoinIcon size={20} spin />
        <div>
          <div className="rw-coins text-base sm:text-lg leading-none" aria-label={`${balance?.available ?? 0} coins`}>{balance ? pad(coins) : '····'}</div>
          {target ? (
            <div className="mt-1.5 flex items-center gap-1.5" title={`${target.cost - (balance?.available ?? 0)} more coins for ${target.title}`}>
              <div className="rw-meter w-16" role="progressbar" aria-label={`${target.cost - (balance?.available ?? 0)} more coins for ${target.title}`} aria-valuemin={0} aria-valuemax={target.cost} aria-valuenow={balance?.available ?? 0}>
                {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < segs ? (i === segs - 1 ? 'on tip' : 'on') : ''} />)}
              </div>
              <Art r={target} size={14} />
            </div>
          ) : balance && balance.held > 0 ? (
            <div className="mt-1 rw-silk text-[9px] text-[var(--pink)]">+{balance.held} on hold</div>
          ) : null}
        </div>
        {popup && <span key={popup.key} className="rw-float absolute -top-3 left-8 rw-head text-[10px] text-[var(--red)] rw-shadow-sm pointer-events-none" aria-hidden="true">{popup.text}</span>}
      </div>
      <button type="button" className="rw-icon-btn ml-auto" onClick={onSound} aria-pressed={sound} aria-label={sound ? 'Sound on' : 'Sound off'} title={sound ? 'Sound on' : 'Sound off'}>
        <span className="rw-head text-[10px]" style={{ color: sound ? 'var(--green)' : 'var(--lav)' }}>{sound ? '♪' : '×'}</span>
      </button>
    </div>
  )
}

/* ── Hero ──────────────────────────────────────────────────────────────────── */

function Hero({ chip, signedIn, coins, prizes, onPick, shopEmpty }: {
  chip: React.ReactNode; signedIn: boolean; coins: number | undefined; prizes: ClawPrize[]; onPick: (i: number) => void; shopEmpty: boolean
}) {
  const broke = signedIn && coins !== undefined && coins === 0
  return (
    <section className="rw-frame rw-chamfer">
      <div className="rw-scene rw-scan rw-chamfer min-h-[640px] lg:min-h-[560px] px-4 pt-4 pb-16 sm:px-8 lg:px-10">
        <Scene />
        <div className="relative z-10 flex justify-end">{chip}</div>
        <div className="relative z-10 mt-6 grid gap-8 lg:grid-cols-[1.1fr_1fr] items-center">
          <div className="text-center lg:text-left">
            <h1 className="rw-head text-[10px] sm:text-xs uppercase text-[var(--pink)] rw-shadow-sm">
              ★ Rewards <span className="sr-only">—</span>
              <span className="rw-title block mt-4 text-[1.55rem] min-[360px]:text-[1.9rem] leading-[1.3] sm:text-5xl lg:text-[3.4rem]">
                <span className="sr-only">Grab real loot</span>
                {[['GRAB', (i: number) => TITLE[i % 5]!], ['REAL', () => '#fff1e8'], ['LOOT', (i: number) => TITLE[(i + 2) % 5]!]].map(([word, color], w) => (
                  <span key={w} className="inline-block whitespace-nowrap mr-[0.45em] last:mr-0" aria-hidden="true">
                    {(word as string).split('').map((c, i) => (
                      <span key={i} className="rw-shadow" style={{ color: (color as (i: number) => string)(i), animationDelay: `${(w * 4 + i) * 0.12}s` }}>{c}</span>
                    ))}
                  </span>
                ))}
              </span>
            </h1>
            <p className="mt-5 text-[1.5rem] sm:text-[1.7rem] text-[var(--ink)] rw-shadow-sm">Your points are coins. Spend them.</p>
            <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-4">
              {!signedIn ? (
                <span className="rw-btn-wrap rw-pulse"><Link to="/login?next=%2Frewards" className="rw-btn rw-btn-lg">Insert coin ▶</Link></span>
              ) : broke ? (
                <span className="rw-btn-wrap rw-pulse"><Link to="/arena" className="rw-btn rw-btn-lg rw-btn-green">Earn coins ▶</Link></span>
              ) : (
                <span className="rw-btn-wrap rw-pulse"><button type="button" className="rw-btn rw-btn-lg" onClick={scrollToShelf}>Play ▶</button></span>
              )}
              {signedIn && !broke && <Link to="/arena" className="rw-ghost">+ Earn more</Link>}
            </div>
          </div>
          <div className="flex justify-center">
            <ClawMachine
              prizes={prizes}
              phase="sway"
              onPick={prizes.length ? onPick : undefined}
              deck={<span className="cm-slotbox">{signedIn ? <>◎ {pad(coins ?? 0)}</> : <span className="rw-blink">Insert coin</span>}</span>}
              empty={shopEmpty ? <span className="rw-head text-[9px] text-[var(--yellow)] rw-blink">Restocking…</span> : null}
            />
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── Loot shelf ────────────────────────────────────────────────────────────── */

function PrizeCard({ r, i, signedIn, onOpen }: { r: Reward; i: number; signedIn: boolean; onOpen: (r: Reward) => void }) {
  const accent = r.sold_out ? '#5f574f' : isLimited(r) ? '#ffec27' : ACCENTS[i % ACCENTS.length]!
  const flag = r.sold_out ? null : r.stock === null ? null : isLimited(r) ? `${r.stock} left!` : `x${r.stock}`
  return (
    <li className="rw-card" style={{ ['--accent' as string]: accent }}>
      {flag && <span className={`rw-flag ${isLimited(r) ? 'hot' : ''}`}>{flag}</span>}
      <div className="rw-card-inner rw-chamfer-sm px-4 pt-6 pb-4 flex flex-col items-center text-center h-full">
        <span className="rw-spot" aria-hidden="true" />
        <button type="button" onClick={() => onOpen(r)} className="relative grid place-items-center h-28 w-full focus-visible:outline-3 focus-visible:outline-white" aria-label={`Look at ${r.title}`}>
          <span className={r.sold_out ? 'opacity-40 grayscale' : 'rw-hop'}><Art r={r} size={72} /></span>
        </button>
        <span className="rw-pedestal -mt-1" aria-hidden="true" />
        {r.sold_out && <span className="rw-stamp mt-3 text-[var(--red)]">Sold out</span>}
        <h3 className="mt-4 rw-head text-[10px] sm:text-[11px] uppercase leading-snug break-words rw-shadow-sm min-h-[2.6em]">{r.title}</h3>
        <div className="mt-auto pt-4 w-full flex flex-wrap items-center justify-center sm:justify-between gap-2">
          <span className="rw-tag"><CoinIcon size={12} />{r.cost}</span>
          {!signedIn ? (
            <Link to="/login?next=%2Frewards" className="rw-ghost">Insert coin</Link>
          ) : r.can_redeem ? (
            <span className="rw-btn-wrap"><button type="button" className="rw-btn" onClick={() => onOpen(r)}>Grab</button></span>
          ) : (
            <button type="button" className="rw-ghost" disabled>{r.blocked_reason}</button>
          )}
        </div>
      </div>
    </li>
  )
}

function Shelf({ items, signedIn, loading, error, onOpen }: { items: Reward[]; signedIn: boolean; loading: boolean; error: boolean; onOpen: (r: Reward) => void }) {
  const [filter, setFilter] = useState<'all' | 'can' | 'limited'>('all')
  const list = items.filter((r) => (filter === 'can' ? r.can_redeem : filter === 'limited' ? isLimited(r) : true))
  const chips: Array<['all' | 'can' | 'limited', string]> = [['all', 'All'], ...(signedIn ? [['can', 'Can grab'] as ['can', string]] : []), ['limited', 'Limited']]
  return (
    <section id="loot-shelf" aria-labelledby="loot-shelf-title" className="scroll-mt-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h2 id="loot-shelf-title" className="rw-head text-sm sm:text-base uppercase text-[var(--yellow)] rw-shadow-sm">Loot shelf</h2>
        {items.length > 1 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter loot">
            {chips.map(([k, label]) => (
              <button key={k} type="button" className="rw-chipbtn" aria-pressed={filter === k} onClick={() => { setFilter(k); sfx.select() }}>{label}</button>
            ))}
          </div>
        )}
      </div>
      {loading ? (
        <p className="rw-head text-[10px] text-[var(--dim)] rw-blink">Loading…</p>
      ) : error ? (
        <p role="alert" className="text-[1.3rem] text-[var(--red)]">Couldn’t load the shelf. Refresh to try again.</p>
      ) : !items.length ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="rw-bob"><PixelSprite name="chest" size={84} /></span>
          <p className="rw-head text-[10px] uppercase text-[var(--yellow)]">Restocking</p>
          <p className="text-[1.3rem] text-[var(--dim)]">New loot drops soon. Keep stacking points.</p>
        </div>
      ) : !list.length ? (
        <p className="text-[1.3rem] text-[var(--dim)]">Nothing here yet.</p>
      ) : (
        <ul className="grid gap-5 grid-cols-2 lg:grid-cols-4">
          {list.map((r) => <PrizeCard key={r.id} r={r} i={items.indexOf(r)} signedIn={signedIn} onOpen={onOpen} />)}
        </ul>
      )}
    </section>
  )
}

/* ── Grab overlay ──────────────────────────────────────────────────────────── */

type Result = { ok: true; red: Redemption } | { ok: false; error: unknown }

function GrabOverlay({ reward, others, balance, signedIn, onClose, onGrabbed }: {
  reward: Reward; others: Reward[]; balance: CoinBalance | undefined; signedIn: boolean; onClose: () => void; onGrabbed: (r: Redemption) => void
}) {
  const qc = useQueryClient()
  const [note, setNote] = useState('')
  const [phase, setPhase] = useState<ClawPhase>('ready')
  const [stage, setStage] = useState<'confirm' | 'playing' | 'done' | 'error'>('confirm')
  const [result, setResult] = useState<Result | null>(null)
  const alive = useRef(true)
  const primary = useRef<HTMLButtonElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)

  const prizes: ClawPrize[] = [reward, ...others.filter((o) => o.id !== reward.id).slice(0, 4)].map((r) => ({ key: r.id, label: r.title, art: <Art r={r} size={44} /> }))
  const available = balance?.available ?? 0

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  useEffect(() => {
    ;(primary.current ?? closeBtn.current)?.focus()
  }, [stage])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && stage !== 'playing' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose, stage])

  const refresh = () => {
    qc.invalidateQueries({ queryKey: keys.rewards })
    qc.invalidateQueries({ queryKey: keys.myRewards })
  }

  async function play() {
    setStage('playing')
    sfx.coin()
    const req: Promise<Result> = api.post<Redemption>(`/rewards/${reward.id}/redeem`, { note }).then(
      (red) => ({ ok: true as const, red }),
      (error) => ({ ok: false as const, error }),
    )
    const finish = (res: Result) => {
      if (!alive.current) return
      setResult(res)
      refresh()
      if (res.ok) {
        setStage('done')
        onGrabbed(res.red)
      } else {
        setStage('error')
      }
    }
    if (prefersReducedMotion()) {
      const res = await req
      if (res.ok) setPhase('done')
      finish(res)
      return
    }
    setPhase('aim'); sfx.move(); await wait(PHASE_MS)
    if (!alive.current) return
    setPhase('drop'); sfx.drop(); await wait(PHASE_MS)
    const res = await req
    if (!alive.current) return
    if (res.ok) {
      setPhase('grab'); sfx.grab(); await wait(360)
      setPhase('lift'); await wait(PHASE_MS)
      setPhase('carry'); sfx.move(); await wait(PHASE_MS)
      setPhase('release'); sfx.win(); await wait(650)
      setPhase('done')
    } else {
      setPhase('miss'); sfx.error(); await wait(PHASE_MS)
      setPhase('ready')
    }
    finish(res)
  }

  const errMsg = result && !result.ok ? (result.error instanceof ApiError ? result.error.message : 'Something went wrong. Try again.') : null

  return createPortal(
    <div className="rw-overlay" onClick={(e) => e.target === e.currentTarget && stage !== 'playing' && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="grab-title" className="rw rw-pop relative w-full max-w-[420px] my-auto">
        <button ref={closeBtn} type="button" onClick={onClose} disabled={stage === 'playing'} aria-label="Close"
          className="absolute -top-3 -right-2 z-20 w-9 h-9 grid place-items-center rw-head text-[10px] text-white bg-[var(--red)] shadow-[0_3px_0_#000] disabled:opacity-40 focus-visible:outline-3 focus-visible:outline-white">X</button>
        <div className="rw-frame rw-chamfer">
          <div className="rw-chamfer bg-[var(--night)] px-4 pt-5 pb-5 sm:px-6">
            <div className="flex items-start justify-between gap-3">
              <h2 id="grab-title" className="rw-head text-[11px] uppercase leading-snug break-words rw-shadow-sm">{reward.title}</h2>
              <span className="rw-tag shrink-0"><CoinIcon size={12} />{reward.cost}</span>
            </div>
            {reward.description && stage === 'confirm' && <p className="mt-2 text-[1.2rem] text-[var(--dim)] line-clamp-2">{reward.description}</p>}

            <div className={`mt-4 flex justify-center ${stage === 'error' ? 'rw-shake' : ''}`}>
              <div className="w-full max-w-[300px]">
                <ClawMachine prizes={prizes} phase={phase} target={0} marquee={stage === 'done' ? 'Winner!' : stage === 'playing' ? 'Grabbing…' : 'Prize grab'}
                  deck={<span className="cm-slotbox">◎ {pad(available)}</span>} />
              </div>
            </div>

            {stage === 'confirm' && (
              !signedIn ? (
                <div className="mt-5 flex justify-center"><span className="rw-btn-wrap rw-pulse"><Link to="/login?next=%2Frewards" className="rw-btn rw-btn-lg">Insert coin ▶</Link></span></div>
              ) : !reward.can_redeem ? (
                <div className="mt-5 flex flex-col items-center gap-3">
                  <button type="button" className="rw-ghost" disabled>{reward.blocked_reason}</button>
                  {reward.blocked_reason?.startsWith('Need') && <Link to="/arena" className="rw-ghost">+ Earn coins in the Arena</Link>}
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-center gap-3 rw-head text-[10px]">
                    <span className="text-[var(--yellow)]">◎ {available}</span><span className="text-[var(--dim)]">→</span><span className="text-[var(--green)]">◎ {available - reward.cost}</span>
                  </div>
                  <input className="rw-input" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note for the team" placeholder="Note for the team (optional), e.g. size M" />
                  <div className="flex justify-center">
                    <span className="rw-btn-wrap rw-pulse"><button ref={primary} type="button" className="rw-btn rw-btn-lg rw-btn-green" onClick={play}>Grab it</button></span>
                  </div>
                  <p className="text-center text-[1.1rem] text-[var(--dim)]">Coins are held until an admin checks it.</p>
                </div>
              )
            )}

            {stage === 'playing' && <p className="mt-5 text-center rw-head text-[10px] text-[var(--yellow)] rw-blink" aria-live="polite">Grabbing…</p>}

            {stage === 'done' && result?.ok && (
              <div className="relative mt-5 overflow-hidden">
                <div className="rw-rays" aria-hidden="true" />
                <div className="relative z-10 text-center">
                  <p role="status" className="rw-head text-sm text-[var(--yellow)] rw-shadow">★ Got it! ★<span className="sr-only"> Request sent.</span></p>
                  <div className="rw-ticket mt-4 mx-auto max-w-[280px] py-3 px-7 border-y-2 border-[var(--yellow)]">
                    <p className="rw-head text-sm text-[var(--blue)]">{reqNo(result.red.id)}</p>
                    <div className="rw-tear my-2" />
                    <span className="rw-stamp text-[var(--yellow)]">Checking</span>
                  </div>
                  <div className="mt-4 flex justify-center"><span className="rw-btn-wrap"><button ref={primary} type="button" className="rw-btn rw-btn-blue" onClick={onClose}>Nice!</button></span></div>
                </div>
              </div>
            )}

            {stage === 'error' && (
              <div className="mt-5 text-center space-y-3">
                <p role="alert" className="rw-head text-[10px] text-[var(--red)]">Missed!</p>
                <p className="text-[1.2rem] text-[var(--ink)]">{errMsg}</p>
                <button ref={primary} type="button" className="rw-ghost" onClick={onClose}>Back</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/* ── My loot ───────────────────────────────────────────────────────────────── */

function MyLoot({ items, shop }: { items: Redemption[]; shop: Reward[] }) {
  const qc = useQueryClient()
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const cancel = async (id: number) => {
    setBusy(id)
    setError(null)
    try {
      await api.post(`/rewards/redemptions/${id}/cancel`)
      sfx.coin()
      qc.invalidateQueries({ queryKey: keys.rewards })
      qc.invalidateQueries({ queryKey: keys.myRewards })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not cancel.')
    } finally {
      setBusy(null)
    }
  }
  return (
    <section aria-labelledby="my-loot-title">
      <h2 id="my-loot-title" className="rw-head text-sm sm:text-base uppercase text-[var(--green)] rw-shadow-sm mb-5">My loot</h2>
      {!items.length ? (
        <p className="text-[1.3rem] text-[var(--dim)]">Empty. Grab something!</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:gap-4">
          {items.map((r) => {
            const s = STATUS[r.status]
            const reward = shop.find((x) => x.id === r.reward_id)
            return (
              <li key={r.id} className="rw-chip rw-chamfer-sm sm:w-[150px] p-3 flex flex-col items-center text-center gap-2" title={r.user_note ? `Your note: ${r.user_note}` : undefined}>
                <span className="rw-capsule" style={{ ['--cap' as string]: s.color }}>
                  {reward ? <Art r={reward} size={40} /> : <PixelSprite name="gift" size={40} />}
                </span>
                <span className="rw-silk text-[10px] uppercase leading-tight break-words">{r.reward_title}</span>
                <span className="rw-stamp" style={{ color: s.color }}>{s.label}</span>
                <span className="text-base text-[var(--dim)]">{reqNo(r.id)} · ◎{r.cost}</span>
                {r.status === 'approved' && <span className="text-[1.05rem] text-[var(--green)] leading-tight">Pick up at the next event</span>}
                {r.admin_note && <span className="text-[1.05rem] leading-tight" style={{ color: s.color }}>{r.admin_note}</span>}
                {r.status === 'pending' && (
                  <button type="button" className="rw-ghost" disabled={busy === r.id} onClick={() => cancel(r.id)} aria-label={`Cancel request ${reqNo(r.id)}`}>Cancel</button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {error && <p role="alert" className="mt-3 text-[1.2rem] text-[var(--red)]">{error}</p>}
    </section>
  )
}

/* ── Page ──────────────────────────────────────────────────────────────────── */

export function RewardsPage() {
  const { user } = useAuth()
  const shop = useRewards()
  const mine = useMyRewards(!!user)
  const stats = useMyStats(!!user)
  const [open, setOpen] = useState<Reward | null>(null)
  const [confetti, setConfetti] = useState(0)
  const [popup, setPopup] = useState<{ key: number; text: string } | null>(null)
  const [sound, setSound] = useState(soundEnabled)
  const items = shop.data ?? []
  const balance = mine.data?.balance

  const heroPrizes: ClawPrize[] = items.slice(0, 5).map((r) => ({ key: r.id, label: r.title, art: <Art r={r} size={44} /> }))
  const openReward = (r: Reward) => {
    sfx.open()
    setOpen(r)
  }

  const chip = user ? (
    <PlayerChip
      username={user.username}
      rank={stats.data?.rank}
      balance={balance}
      items={items}
      popup={popup}
      sound={sound}
      onSound={() => {
        const next = !sound
        setSoundEnabled(next)
        setSound(next)
        if (next) sfx.coin()
      }}
    />
  ) : (
    <Link to="/login?next=%2Frewards" className="rw-chip rw-chamfer-sm px-4 py-3 rw-head text-[10px] text-[var(--yellow)]"><span className="rw-blink">Insert coin</span> · Sign in</Link>
  )

  return (
    <div className="rw w-full max-w-6xl mx-auto px-2 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-16 page-enter space-y-12">
      <Hero chip={chip} signedIn={!!user} coins={balance?.available} prizes={heroPrizes} onPick={(i) => items[i] && openReward(items[i]!)} shopEmpty={!shop.isLoading && !items.length} />
      <div className="rw-shelf rw-chamfer px-4 py-8 sm:px-8 sm:py-10 space-y-12">
        <Shelf items={items} signedIn={!!user} loading={shop.isLoading} error={shop.isError} onOpen={openReward} />
        {user && <MyLoot items={mine.data?.redemptions ?? []} shop={items} />}
      </div>

      <PixelConfetti fire={confetti} />
      {open && (
        <GrabOverlay
          reward={open}
          others={items}
          balance={balance}
          signedIn={!!user}
          onClose={() => setOpen(null)}
          onGrabbed={(red) => {
            setConfetti((n) => n + 1)
            setPopup({ key: red.id, text: `−${red.cost}` })
          }}
        />
      )}
    </div>
  )
}
