import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { api, ApiError, mediaUrl } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { keys, useMyRewards, useMyStats, useRewards } from '../../lib/queries'
import { fmtDate } from '../../lib/format'
import { cn } from '../../lib/cn'
import type { CoinBalance, Redemption, RedemptionStatus, Reward } from '../../lib/types'
import { PixelSprite, type SpriteName } from '../../components/rewards/PixelSprite'
import { PixelConfetti, prefersReducedMotion, useCountUp, useTilt } from './fx'
import { setSoundEnabled, sfx, soundEnabled } from './sfx'
import './rewards.css'

/*
 * Rewards — Arcade Prize Counter.
 * Look: the "ARCADE PRIZE COUNTER v3.0" mock-up (dark cabinet, chamfered pixel frames, cartridge
 * cards, octagonal arcade buttons, starfield + scanlines). Structure: prizes first, a level map of
 * progress to the next prize (goal-gradient), and a one-step redeem. All numbers come from the API.
 */

const STATUS: Record<RedemptionStatus, { label: string; cls: string }> = {
  pending: { label: 'Checking', cls: 'tag-goal' },
  approved: { label: 'Approved', cls: 'tag-ready' },
  fulfilled: { label: 'Collected', cls: 'tag-plain' },
  rejected: { label: 'Rejected', cls: 'tag-limited' },
  cancelled: { label: 'Cancelled', cls: 'tag-dead' },
}
const reqNo = (id: number) => `#${String(id).padStart(4, '0')}`
const isLimited = (r: Reward) => r.stock !== null && r.stock > 0 && r.stock <= 3
const open = (r: Reward) => !r.sold_out && (r.per_user_limit === null || r.my_active < r.per_user_limit)

function Art({ r, size = 64 }: { r: Pick<Reward, 'image_url' | 'icon'>; size?: number }) {
  const img = mediaUrl(r.image_url)
  if (img) return <img src={img} alt="" className="object-contain [image-rendering:pixelated]" style={{ width: size, height: size }} loading="lazy" decoding="async" />
  return <PixelSprite name={r.icon as SpriteName} size={size} />
}

const Coin = ({ size = 16, spin = false }: { size?: number; spin?: boolean }) => (
  <span className={spin ? 'coin-spin' : 'inline-block align-middle'} aria-hidden="true"><PixelSprite name="coin" size={size} /></span>
)

const Bulbs = () => (
  <div className="flex gap-1.5" aria-hidden="true"><span className="bulb" /><span className="bulb" /><span className="bulb" /></div>
)

function useGoal(userId: string | undefined) {
  const key = userId ? `gdg-reward-goal:${userId}` : null
  const [goal, setGoal] = useState<number | null>(null)
  useEffect(() => {
    if (!key) return setGoal(null)
    try {
      const v = localStorage.getItem(key)
      setGoal(v ? Number(v) : null)
    } catch {
      setGoal(null)
    }
  }, [key])
  const update = (id: number | null) => {
    setGoal(id)
    if (!key) return
    try {
      if (id === null) localStorage.removeItem(key)
      else localStorage.setItem(key, String(id))
    } catch {
      /* per-browser convenience only */
    }
  }
  return [goal, update] as const
}

function scrollToCard(id: number) {
  const el = document.getElementById(`reward-${id}`)
  if (!el) return
  el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' })
  el.animate?.([{ filter: 'brightness(1)' }, { filter: 'brightness(1.6)' }, { filter: 'brightness(1)' }], { duration: 900, easing: 'steps(6)' })
}

/* ── Drifting pixel starfield (canvas; static under reduced motion, paused when hidden) ── */

function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const colors = ['#00f5ff', '#ff00b8', '#ffe600']
    let stars: { x: number; y: number; s: number; v: number; a: number; c: string }[] = []
    const resize = () => {
      c.width = c.clientWidth
      c.height = c.clientHeight
      const n = Math.min(80, Math.floor((c.width * c.height) / 16000))
      stars = Array.from({ length: n }, () => ({ x: Math.random() * c.width, y: Math.random() * c.height, s: Math.random() > 0.75 ? 8 : 4, v: 0.2 + Math.random() * 0.45, a: 0.25 + Math.random() * 0.6, c: colors[Math.floor(Math.random() * 3)]! }))
    }
    const draw = (move: boolean) => {
      ctx.clearRect(0, 0, c.width, c.height)
      for (const s of stars) {
        if (move) {
          s.y -= s.v
          if (s.y < -8) { s.y = c.height + 8; s.x = Math.random() * c.width }
        }
        ctx.globalAlpha = s.a
        ctx.fillStyle = s.c
        ctx.fillRect(Math.floor(s.x / 4) * 4, Math.floor(s.y / 4) * 4, s.s, s.s)
      }
      ctx.globalAlpha = 1
    }
    resize()
    const ro = new ResizeObserver(() => { resize(); draw(false) })
    ro.observe(c)
    if (prefersReducedMotion()) {
      draw(false)
      return () => ro.disconnect()
    }
    let raf = 0
    let last = 0
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden || t - last < 33) return // ~30 fps is plenty for pixels
      last = t
      draw(true)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])
  return <canvas ref={ref} className="arc-stars" aria-hidden="true" />
}

/* ── Level map ─────────────────────────────────────────────────────────────── */

function LevelMap({ items, points, signedIn, goalId }: { items: Reward[]; points: number; signedIn: boolean; goalId: number | null }) {
  // One evenly spaced stop per price (like a level map); prizes that share a price share a stop.
  const groups = useMemo(() => {
    const by = new Map<number, Reward[]>()
    for (const r of items) by.set(r.cost, [...(by.get(r.cost) ?? []), r])
    return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([cost, list]) => ({ cost, list, lead: list.find(open) ?? list[0]! }))
  }, [items])
  const n = groups.length
  const xs = groups.map((_, i) => 4 + ((i + 0.5) / n) * 92)
  const pos = (v: number) => {
    if (!n) return 2
    if (v <= groups[0]!.cost) return 1 + (xs[0]! - 1) * (v / groups[0]!.cost)
    for (let i = 0; i < n - 1; i++) {
      const a = groups[i]!.cost, b = groups[i + 1]!.cost
      if (v < b) return xs[i]! + (xs[i + 1]! - xs[i]!) * ((v - a) / (b - a))
    }
    return Math.min(99, xs[n - 1]! + 3)
  }
  const next = groups.find((g) => g.cost > points && g.list.some(open))
  const [shown, setShown] = useState(0)
  const [walking, setWalking] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scroller.current
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (pos(points) / 100) * el.scrollWidth - el.clientWidth / 2
    if (prefersReducedMotion()) return setShown(points)
    setWalking(true)
    const raf = requestAnimationFrame(() => setShown(points))
    const t = setTimeout(() => setWalking(false), 1450)
    return () => { cancelAnimationFrame(raf); clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, n])

  if (!n) return null
  return (
    <div ref={scroller} className="map-scroll arc-scroll" role="group" aria-label="Reward track">
      <div className="map" style={{ minWidth: Math.max(n * 92, 480) }}>
        <div className="map-rail" />
        <div className="map-fill" style={{ width: `${pos(shown)}%` }} />
        {groups.map((g, i) => {
          const unlocked = signedIn && g.cost <= points && g.list.some(open)
          const isNext = signedIn && next?.cost === g.cost
          const label = g.list.every((r) => r.sold_out) ? 'EMPTY' : unlocked ? 'READY!' : isNext ? `${g.cost - points} MORE` : `${g.cost}¢`
          const names = g.list.map((r) => r.title).join(', ')
          return (
            <div key={g.cost} className={cn('stop', unlocked ? 'unlocked' : 'locked', isNext && 'next', g.list.some((r) => r.id === goalId) && 'goal')} style={{ left: `${xs[i]}%` }}>
              <button type="button" className="stop-btn relative" onClick={() => { sfx.select(); scrollToCard(g.lead.id) }} aria-label={`${names}: ${g.cost} points${unlocked ? ', ready to redeem' : ''}`} title={names}>
                <Art r={g.lead} size={28} />
                {unlocked && <span className="stop-check" aria-hidden="true">✓</span>}
                {g.list.length > 1 && <span className="stop-count" aria-hidden="true">×{g.list.length}</span>}
              </button>
              <span className="stop-label">{label}</span>
            </div>
          )
        })}
        <div className={cn('you', walking && 'walking')} style={{ left: `${pos(shown)}%` }} aria-hidden="true">
          <span className="you-tag">{signedIn ? `1P · ${points}¢` : '1P'}</span>
          <span className="frames"><span><PixelSprite name="robotA" size={34} /></span><span><PixelSprite name="robotB" size={34} /></span></span>
        </div>
      </div>
    </div>
  )
}

/* ── HUD: crest, title, goal bar, coins ──────────────────────────────────── */

function Hud({ items, balance, rank, signedIn, goal, ticketCount, popup, sound, onSound }: {
  items: Reward[]; balance: CoinBalance | undefined; rank: number | null | undefined; signedIn: boolean; goal: Reward | null
  ticketCount: number; popup: { key: number; text: string } | null; sound: boolean; onSound: () => void
}) {
  const points = balance?.available ?? 0
  const shown = useCountUp(balance?.available)
  const pct = goal ? Math.min(100, (points / goal.cost) * 100) : 0
  return (
    <section className="chamfer frame frame-hero">
      <div className="chamfer inner relative overflow-hidden p-4 sm:p-7">
        <div className="absolute -right-16 top-0 w-48 h-full bg-[#ff00b8]/10 -skew-x-12 pointer-events-none" aria-hidden="true" />
        <div className="absolute -right-6 top-0 w-10 h-full bg-[#00f5ff]/15 -skew-x-12 pointer-events-none" aria-hidden="true" />

        <div className="relative flex items-center justify-between gap-3 mb-3 sm:mb-4">
          <Bulbs />
          <span className="hidden sm:inline-flex items-center gap-2 bg-black/60 border-l-4 border-[var(--green)] px-3 py-1">
            <span className="w-2 h-2 bg-[var(--green)] ping" aria-hidden="true" />
            <span className="f-silk text-[11px] sm:text-xs t-green">INSERT POINTS // CLAIM LOOT</span>
          </span>
          <Bulbs />
        </div>

        <div className="relative grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex items-start gap-3 sm:gap-4 min-w-0">
            <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="w-full h-full drop-shadow-[0_4px_0_#000]">
                <path d="M4 2h16v9l-8 11L4 11V2z" fill="#ff00b8" stroke="#000" strokeWidth="2" />
                <path d="M6 4h12v6l-6 8-6-8V4z" fill="#ffe600" />
                <path d="M12 6l1.8 3.6L18 10l-3 2.8.8 4-3.8-2-3.8 2 .8-4-3-2.8 4.2-.4L12 6z" fill="#150b29" />
              </svg>
              {signedIn && rank ? <span className="absolute -bottom-1 -right-2 f-pixel text-[7px] bg-[var(--cyan)] text-black px-1 py-0.5 border-2 border-black">#{rank}</span> : null}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="f-pixel text-base sm:text-2xl text-white g-cyan"><span aria-hidden="true">★ REWARDS ★</span><span className="sr-only">Rewards</span></h1>
              <p className="f-silk text-[11px] t-mag mt-1">GDGoC SCOE PRIZE COUNTER</p>
              {signedIn && goal ? (
                <div className="mt-3 max-w-md">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="f-silk text-[11px] t-gold truncate">GOAL: {goal.title}</span>
                    <span className="f-pixel text-[8px] t-muted shrink-0">{points >= goal.cost ? 'READY!' : `${goal.cost - points} MORE`}</span>
                  </div>
                  <div className="xp mt-1"><i style={{ width: `${pct}%` }} /></div>
                </div>
              ) : (
                <p className="mt-2 text-lg sm:text-xl t-muted max-w-xl">Spend your leaderboard points on real chapter loot. Spending never lowers your rank.</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {signedIn ? (
              <div className="relative slant bg-black/80 border-2 border-[var(--gold)] px-5 py-2 flex items-center gap-3 shadow-[0_4px_0_#000]"
                title={balance ? `Earned ${balance.earned} · on hold ${balance.held} · spent ${balance.spent}` : undefined}>
                <Coin size={28} spin />
                <div>
                  <span className="block f-pixel text-[7px] text-[#ffe600]/80">COINS</span>
                  <span className="f-pixel text-lg sm:text-xl t-gold g-gold tabular-nums" aria-live="polite">{balance ? shown : '…'}</span>
                  {balance?.held ? <span className="block f-silk text-[10px] t-muted">{balance.held} ON HOLD</span> : null}
                </div>
                {popup && <span key={popup.key} className="float-up absolute right-3 -top-1 f-pixel text-xs text-[#ff4d8d] g-black" aria-hidden="true">{popup.text}</span>}
              </div>
            ) : (
              <span className="abtn-wrap"><Link to="/login?next=%2Frewards" className="abtn abtn-gold abtn-lg"><Coin size={16} /> INSERT COIN</Link></span>
            )}
            <span className="abtn-wrap"><Link to="/arena" className="abtn abtn-green">+ EARN COINS</Link></span>
            {signedIn && ticketCount > 0 && (
              <button type="button" className="ribbon bg-[var(--metal)] text-white border-2 border-[var(--border)]"
                onClick={() => document.getElementById('my-requests')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}>
                TICKETS <span className="bg-black t-gold px-1.5 py-0.5 border border-[var(--gold)]">{ticketCount}</span>
              </button>
            )}
            <button type="button" aria-pressed={sound} onClick={onSound} className="ribbon bg-[var(--card)] t-mag border-2 border-[var(--border)]">
              SFX:<span className={sound ? 't-green' : 'text-rose-400'}>{sound ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        <div className="relative mt-5">
          <p className="f-silk text-[11px] t-cyan mb-1">▶ LEVEL MAP</p>
          <LevelMap items={items} points={points} signedIn={signedIn} goalId={goal?.id ?? null} />
        </div>
      </div>
    </section>
  )
}

/* ── Cartridge prize card ─────────────────────────────────────────────────── */

function PrizeCard({ r, i, points, signedIn, isGoal, onGoal, onRedeem }: {
  r: Reward; i: number; points: number; signedIn: boolean; isGoal: boolean; onGoal: () => void; onRedeem: () => void
}) {
  const tilt = useTilt<HTMLDivElement>(10)
  const ready = signedIn && r.can_redeem
  const short = signedIn && open(r) && r.cost > points
  const dead = r.sold_out || (signedIn && !open(r))
  const kind = dead ? 'dead' : ready ? 'ready' : isGoal ? 'goal' : isLimited(r) ? 'limited' : ''
  const on = Math.round(Math.min(1, points / r.cost) * 10)
  return (
    <li id={`reward-${r.id}`} className="deal [perspective:1000px]" style={{ ['--i' as string]: i }}>
      <div ref={tilt.ref} onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave} className={cn('lc', kind)}>
        <div className="lc-bezel cart">
          <div className={cn('lc-body cart', (ready || isGoal) && 'holo')}>
            <span className="rivet top-2.5 left-2.5" /><span className="rivet top-4 right-2.5" /><span className="rivet bottom-2.5 left-2.5" /><span className="rivet bottom-2.5 right-2.5" />

            <div className="flex items-center justify-between gap-2 mb-3 pl-3 pr-1 min-h-8">
              {r.sold_out ? <span className="tag tag-dead">EMPTY</span>
                : signedIn && !open(r) ? <span className="tag tag-dead">CLAIMED</span>
                : ready ? <span className="tag tag-ready">★ READY</span>
                : isGoal ? <span className="tag tag-goal">◆ GOAL</span>
                : isLimited(r) ? <span className="tag tag-limited">x{r.stock} LEFT</span>
                : <span className="tag tag-plain">LOOT</span>}
              {signedIn && !r.sold_out && (
                <button type="button" onClick={() => { sfx.select(); onGoal() }} aria-pressed={isGoal} className="star-btn"
                  aria-label={isGoal ? `Remove ${r.title} as your goal` : `Set ${r.title} as your goal`} title={isGoal ? 'Your goal' : 'Set as goal'}>
                  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M7 1h2v3h2v2h4v2h-2v2h1v5h-2v-1h-2v-1H7v1H5v1H3v-5h1V8H2V6h4V4h1V1z" fill="currentColor" /></svg>
                </button>
              )}
            </div>

            <div className="pedestal octa mb-3">
              <div className={cn('relative z-10', !dead && 'bob')} style={{ animationDelay: `${(i % 4) * 0.15}s` }}><Art r={r} size={64} /></div>
            </div>

            <h3 className="f-pixel text-[10px] sm:text-[11px] text-white leading-snug break-words">{r.title}</h3>
            {r.description && <p className="hidden sm:block mt-1.5 text-lg leading-tight t-muted line-clamp-2">{r.description}</p>}
            {short && (
              <div className="mt-2.5">
                <div className="need" aria-hidden="true">{Array.from({ length: 10 }, (_, k) => <i key={k} className={k < on ? 'on' : ''} />)}</div>
                <p className="mt-1 f-silk text-[10px] t-gold">{r.cost - points} MORE TO GO</p>
              </div>
            )}

            <div className="lc-strip mt-3 flex flex-col items-stretch gap-2 min-[560px]:flex-row min-[560px]:items-center min-[560px]:justify-between">
              <span className="f-pixel text-[11px] t-gold g-gold tabular-nums inline-flex items-center gap-1.5"><Coin size={14} />{r.cost}<span className="text-[7px]">¢</span></span>
              {!signedIn ? (
                <Link to="/login?next=%2Frewards" className="ribbon bg-[var(--panel)] t-muted border border-[var(--border)]"><span className="arrow">▶</span>SIGN IN</Link>
              ) : r.can_redeem ? (
                <button type="button" onClick={onRedeem} aria-label="Redeem" className="ribbon bg-[var(--cyan)] text-black"><span className="arrow" aria-hidden="true">▶</span>REDEEM</button>
              ) : (
                <button type="button" disabled aria-label={r.blocked_reason ?? 'Unavailable'} className="ribbon bg-gray-700 text-gray-300">{(r.blocked_reason ?? 'Unavailable').toUpperCase()}</button>
              )}
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}

/* ── Redeem dialog: appraisal → ticket ─────────────────────────────────────── */

function RedeemDialog({ r, points, onClose, onDone }: { r: Reward; points: number; onClose: () => void; onDone: (red: Redemption) => void }) {
  const qc = useQueryClient()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<Redemption | null>(null)
  const [shake, setShake] = useState(0)
  const primary = useRef<HTMLButtonElement>(null)

  useEffect(() => primary.current?.focus(), [done])
  useEffect(() => {
    sfx.open()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose, busy])

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      const red = await api.post<Redemption>(`/rewards/${r.id}/redeem`, { note })
      sfx.win()
      setDone(red)
      onDone(red)
    } catch (e) {
      sfx.error()
      setShake((n) => n + 1)
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
      qc.invalidateQueries({ queryKey: keys.rewards })
      qc.invalidateQueries({ queryKey: keys.myRewards })
    }
  }

  // Portal: the page's entrance animation leaves a transform that would trap a fixed overlay.
  return createPortal(
    <div className="fixed inset-0 z-[60] grid place-items-center p-4 bg-black/85 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="redeem-title" key={shake} className={cn('arc !bg-transparent !overflow-visible w-full max-w-md pop', shake > 0 && 'shake')}>
        {!done ? (
          <div className="chamfer frame frame-hero">
            <div className="chamfer inner p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-4 border-b-2 border-[var(--border)] pb-2">
                <span className="f-silk text-xs t-cyan">▶ ITEM APPRAISAL</span>
                <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="abtn abtn-mag !p-0 w-8 h-8 !text-[10px]">X</button>
              </div>
              <div className="octa bg-black/65 border-2 border-[var(--border)] p-4 flex items-center gap-4">
                <div className="w-24 h-24 shrink-0 grid place-items-center bg-gradient-to-b from-[var(--card)] to-black border-2 border-[#00f5ff]/60">
                  <div className="bob"><Art r={r} size={64} /></div>
                </div>
                <div className="min-w-0">
                  <h2 id="redeem-title" className="f-pixel text-[11px] sm:text-xs text-white leading-snug break-words">{r.title}</h2>
                  <p className="f-pixel text-sm t-gold g-gold mt-2">{r.cost} COINS</p>
                </div>
              </div>
              {r.description && <p className="mt-3 text-xl leading-snug text-[var(--text)]/90">{r.description}</p>}
              <div className="mt-4 bg-black/45 border-2 border-[var(--border)] p-3 flex items-center justify-center gap-3 f-pixel text-[10px] tabular-nums">
                <span className="t-gold">{points}¢</span><span className="t-muted">− {r.cost} →</span><span className="t-green">{points - r.cost}¢</span>
              </div>
              <label className="mt-4 block">
                <span className="f-silk text-[11px] t-muted">Note for the team (optional)</span>
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. T-shirt size M" className="arc-input mt-1" />
              </label>
              {error && <p role="alert" className="mt-3 f-silk text-xs text-rose-400">{error}</p>}
              <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                <button type="button" onClick={onClose} disabled={busy} className="ribbon bg-[var(--metal)] text-white !py-3">BACK</button>
                <span className="abtn-wrap">
                  <button ref={primary} type="button" onClick={submit} disabled={busy} className="abtn abtn-green">{busy ? 'SENDING…' : 'Yes, redeem'}</button>
                </span>
              </div>
              <p className="mt-4 text-lg leading-tight t-muted">An admin checks your points, then it’s yours. Points are held meanwhile and come back if it’s rejected.</p>
            </div>
          </div>
        ) : (
          <div className="chamfer frame bg-gradient-to-br from-[#ffe600] via-[#ff00b8] to-[#00f5ff] drop-shadow-[0_14px_35px_rgba(255,230,0,0.4)]">
            <div className="chamfer inner relative overflow-hidden p-6 sm:p-7 text-center">
              <div className="rays" aria-hidden="true" />
              <div className="relative">
                <div className="bob inline-block drop-shadow-[0_6px_0_#000]"><PixelSprite name="chest" size={76} /></div>
                <p role="status" className="mt-2 f-pixel text-sm sm:text-base t-gold g-gold">★ Request sent! ★</p>
                <p className="mt-1 f-pixel text-[10px] text-white break-words">{done.reward_title}</p>
                <div className="ticket mt-5 mx-auto max-w-xs py-4 px-7 border-y-2 border-[var(--gold)]">
                  <p className="f-silk text-[10px] t-gold">✂ OFFICIAL PRIZE TICKET ✂</p>
                  <div className="border-t-2 border-dashed border-[#ffe600]/50 my-2" />
                  <p className="f-pixel text-sm t-cyan g-cyan">{reqNo(done.id)}</p>
                  <div className="border-t-2 border-dashed border-[#ffe600]/50 my-2" />
                  <p className="f-silk text-[10px] t-muted">{done.cost}¢ ON HOLD · WAITING FOR AN ADMIN</p>
                </div>
                <p className="mt-4 text-xl t-muted">Once it’s approved, pick it up at the next GDG event.</p>
                <span className="abtn-wrap mt-5"><button ref={primary} type="button" onClick={onClose} className="abtn abtn-cyan">Done</button></span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

/* ── My tickets ───────────────────────────────────────────────────────────── */

function MyRequests({ items, shop }: { items: Redemption[]; shop: Reward[] }) {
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
  if (!items.length) return null
  return (
    <section id="my-requests" aria-labelledby="my-requests-title" className="scroll-mt-24">
      <div className="flex items-center gap-3 mb-4 border-b-4 border-[var(--border)] pb-3">
        <svg viewBox="0 0 16 16" width="22" height="22" className="t-gold" aria-hidden="true"><path d="M5 2h6v2h3v10H2V4h3V2zm1 2v1h4V4H6zM4 6v6h8V6H4z" fill="currentColor" /></svg>
        <h2 id="my-requests-title" className="f-pixel text-xs sm:text-sm t-mag g-mag">My requests</h2>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {items.map((r) => {
          const s = STATUS[r.status]
          const reward = shop.find((x) => x.id === r.reward_id)
          return (
            <li key={r.id} className="ticket p-4 border-y-2 border-[#ff00b8]/70" style={{ ['--tbg' as string]: '#1e103b' }}>
              <div className="flex items-center gap-3 px-2">
                <span className="w-12 h-12 grid place-items-center bg-black/60 border-2 border-[var(--border)] shrink-0">{reward ? <Art r={reward} size={30} /> : <PixelSprite name="gift" size={30} />}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="f-pixel text-[9px] text-white leading-snug truncate">{r.reward_title}</h3>
                  <p className="text-lg t-muted leading-tight">{fmtDate(r.created_at)} · {r.cost}¢{r.user_note ? ` · “${r.user_note}”` : ''}</p>
                </div>
                <span className={cn('tag shrink-0', s.cls)}>{s.label}</span>
              </div>
              <div className="border-t-2 border-dashed border-[var(--border)] my-2.5 mx-2" />
              <div className="flex flex-wrap items-center justify-between gap-2 px-2">
                <code className="f-pixel text-[9px] t-cyan">{reqNo(r.id)}</code>
                {r.status === 'approved' && <span className="f-silk text-[10px] t-green">PICK UP AT THE NEXT EVENT</span>}
                {r.admin_note && <span className="text-lg t-muted">Admin: {r.admin_note}</span>}
                {r.status === 'pending' && (
                  <button type="button" onClick={() => cancel(r.id)} disabled={busy === r.id} className="ribbon bg-rose-600 text-white disabled:opacity-50">CANCEL</button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {error && <p role="alert" className="mt-2 f-silk text-xs text-rose-400">{error}</p>}
    </section>
  )
}

/* ── Page ──────────────────────────────────────────────────────────────────── */

type Filter = 'all' | 'ready' | 'limited'
type Sort = 'featured' | 'low' | 'high'

export function RewardsPage() {
  const { user } = useAuth()
  const shop = useRewards()
  const mine = useMyRewards(!!user)
  const stats = useMyStats(!!user)
  const [goalId, setGoalId] = useGoal(user?.id)
  const [redeeming, setRedeeming] = useState<Reward | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('featured')
  const [confetti, setConfetti] = useState(0)
  const [popup, setPopup] = useState<{ key: number; text: string } | null>(null)
  const [sound, setSound] = useState(soundEnabled)
  const items = shop.data ?? []
  const balance = mine.data?.balance
  const points = balance?.available ?? 0
  const requests = mine.data?.redemptions ?? []

  // Goal: the prize the member starred, otherwise the cheapest one they're still working towards.
  const goal = useMemo(() => {
    if (!user) return null
    const pinned = items.find((r) => r.id === goalId && !r.sold_out)
    return pinned ?? [...items].filter((r) => open(r) && r.cost > points).sort((a, b) => a.cost - b.cost)[0] ?? null
  }, [items, goalId, points, user])

  let list = items.filter((r) => (filter === 'ready' ? r.can_redeem : filter === 'limited' ? isLimited(r) : true))
  if (sort === 'low') list = [...list].sort((a, b) => a.cost - b.cost)
  if (sort === 'high') list = [...list].sort((a, b) => b.cost - a.cost)
  const filters: Array<[Filter, string]> = [['all', 'ALL'], ...(user ? [['ready', 'CAN REDEEM'] as [Filter, string]] : []), ['limited', 'LIMITED']]

  return (
    <div className="arc page-enter w-full">
      <Starfield />
      <div className="arc-crt" aria-hidden="true" />
      <div className="relative max-w-6xl mx-auto px-3 sm:px-6 pt-5 sm:pt-8 pb-28 space-y-8 sm:space-y-10">
        <Hud items={items} balance={balance} rank={stats.data?.rank} signedIn={!!user} goal={goal} ticketCount={requests.filter((r) => r.status === 'pending' || r.status === 'approved').length}
          popup={popup} sound={sound} onSound={() => { const v = !sound; setSound(v); setSoundEnabled(v); if (v) sfx.coin() }} />

        <section aria-labelledby="prizes-title">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-7 border-b-4 border-[var(--border)] pb-3">
            <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
              <h2 id="prizes-title" className="f-pixel text-sm sm:text-base t-gold g-gold mr-2">Prizes</h2>
              {items.length > 1 && (
                <div className="flex flex-wrap items-end gap-2" role="group" aria-label="Filter prizes">
                  {filters.map(([k, label]) => (
                    <button key={k} type="button" aria-pressed={filter === k} onClick={() => { sfx.select(); setFilter(k) }} className="ctab"><span className="led" aria-hidden="true" />{label}</button>
                  ))}
                </div>
              )}
            </div>
            {items.length > 1 && (
              <select aria-label="Sort prizes" value={sort} onChange={(e) => { sfx.select(); setSort(e.target.value as Sort) }} className="arc-select self-start lg:self-auto">
                <option value="featured">SORT: FEATURED</option>
                <option value="low">PRICE: LOW → HIGH</option>
                <option value="high">PRICE: HIGH → LOW</option>
              </select>
            )}
          </div>

          {shop.isLoading ? (
            <p className="f-pixel text-[10px] t-cyan ping">LOADING CARTRIDGES…</p>
          ) : shop.isError ? (
            <p role="alert" className="f-silk text-sm text-rose-400">Couldn’t load prizes. Refresh to try again.</p>
          ) : !items.length ? (
            <div className="chamfer bg-[var(--panel)] border-2 border-[var(--border)] p-10 text-center">
              <div className="bob inline-block"><PixelSprite name="chest" size={64} /></div>
              <p className="mt-3 f-pixel text-xs t-gold">NEW LOOT INCOMING</p>
              <p className="mt-1 text-xl t-muted">Keep earning points in the Arena and at events.</p>
            </div>
          ) : !list.length ? (
            <div className="chamfer bg-[var(--panel)] border-2 border-[var(--border)] p-10 text-center">
              <p className="f-pixel text-xs t-gold">NO CARTRIDGES HERE</p>
              <p className="mt-1 text-xl t-muted">Try another tab.</p>
            </div>
          ) : (
            <ul key={`${filter}-${sort}`} className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {list.map((r, i) => (
                <PrizeCard key={r.id} r={r} i={i} points={points} signedIn={!!user} isGoal={!!user && goal?.id === r.id}
                  onGoal={() => setGoalId(goalId === r.id ? null : r.id)} onRedeem={() => setRedeeming(r)} />
              ))}
            </ul>
          )}
        </section>

        {user && <MyRequests items={requests} shop={items} />}

        <p className="text-center f-silk text-[10px] t-muted border-t-4 border-[var(--border)] pt-5">★ EARN POINTS · CLAIM LOOT · SPENDING NEVER LOWERS YOUR RANK ★</p>
      </div>

      <PixelConfetti fire={confetti} />
      {redeeming && (
        <RedeemDialog r={redeeming} points={points} onClose={() => setRedeeming(null)}
          onDone={(red) => { setConfetti((n) => n + 1); setPopup({ key: red.id, text: `-${red.cost}¢` }) }} />
      )}
    </div>
  )
}
