/* Leaderboard banner, modelled on Mood Indigo's accommodation hero: the Sinhgad Cultural Centre stage
   as a still backdrop with film grain, out-of-focus cars and scooters passing behind the type on a
   4.8 s loop (one close pass, one mid pass, two far passes), an outlined League Gothic headline, a
   starburst badge with live standings and a pill button. Motion is skipped for reduced motion. */
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useLeaderboard } from '../../lib/queries'
import { useAuth } from '../../lib/auth'
import './StageHero.css'

const V = '/images/leaderboard/vehicles/'
// Vehicles face the way they drive: left-facing art for right-to-left lanes and vice versa.
const LEFTWARD = [`${V}car-grey.webp`, `${V}scooter-grey.webp`]
const RIGHTWARD = [`${V}car-blue.webp`, `${V}scooter-red.webp`]
const LOOP = 4.8

type Lane = {
  key: string
  dir: 1 | -1 // 1 = left to right
  start: number // seconds into the loop
  dur: number
  scale: [number, number] // grows as it approaches the camera
  pics: string[]
}
const LANES: Lane[] = [
  { key: 'near', dir: -1, start: 0, dur: 0.72, scale: [0.7, 1.25], pics: LEFTWARD },
  { key: 'tail', dir: -1, start: 0.3, dur: 0.6, scale: [1, 1], pics: [LEFTWARD[1], LEFTWARD[0]] },
  { key: 'mid', dir: -1, start: 2.3, dur: 0.46, scale: [0.9, 1.06], pics: [LEFTWARD[1], LEFTWARD[0]] },
  { key: 'far', dir: 1, start: 4.05, dur: 0.6, scale: [1, 1], pics: RIGHTWARD },
]

const BURST = (() => {
  // hand-cut sale sticker: 22 spikes with slightly uneven lengths
  const n = 22, out: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? 47 + ((i * 7) % 5) - 2 : 34 + ((i * 3) % 4)
    const a = (Math.PI * i) / n - Math.PI / 2
    out.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a) * 0.86).toFixed(1)}`)
  }
  return out.join(' ')
})()

function useBadge(): { top: string; big: string } {
  const { user } = useAuth()
  const q = useLeaderboard({ board: 'overall', page: 1 })
  const me = q.data?.me ?? (user ? q.data?.items.find((r) => r.user_id === user.id) : undefined)
  if (me) return { top: 'You are', big: `#${me.rank}` }
  const leader = q.data?.items[0]
  if (leader && leader.points > 0) return { top: 'Top score', big: `${leader.points.toLocaleString('en-IN')} pts` }
  return { top: 'Be the', big: '#1' }
}

export function StageHero() {
  const root = useRef<HTMLElement>(null)
  const badge = useBadge()

  useEffect(() => {
    const el = root.current
    if (!el) return
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let tl: gsap.core.Timeline | null = null
    let loopNo = 0
    const ctx = gsap.context(() => {}, el)

    const build = () => ctx.add(() => {
      tl?.kill()
      const W = el.clientWidth
      tl = gsap.timeline({ repeat: -1, onRepeat: () => { loopNo++; swap() } })
      tl.set({}, {}, LOOP) // fixes the loop length
      for (const lane of LANES) {
        const v = el.querySelector<HTMLImageElement>(`[data-lane="${lane.key}"]`)
        if (!v) continue
        const w = v.offsetWidth || v.getBoundingClientRect().width
        const from = lane.dir > 0 ? -w * 1.05 : W + w * 0.05
        const to = lane.dir > 0 ? W + w * 0.05 : -w * 1.15
        tl.set(v, { x: from, scale: lane.scale[0], autoAlpha: 1 }, lane.start)
        tl.to(v, { x: to, scale: lane.scale[1], duration: lane.dur, ease: 'none' }, lane.start)
        tl.set(v, { autoAlpha: 0 }, lane.start + lane.dur)
      }
    })
    const swap = () => {
      for (const lane of LANES) {
        const v = el.querySelector<HTMLImageElement>(`[data-lane="${lane.key}"]`)
        if (v) v.src = lane.pics[loopNo % lane.pics.length]
      }
    }

    // comic title: letters drop in and squash on landing (React Bits Split Text style), then a wave every few seconds
    ctx.add(() => {
      const chars = el.querySelectorAll('.lbh-ch')
      gsap.timeline()
        .from(chars, { yPercent: -140, rotation: () => gsap.utils.random(-35, 35), scale: 0.3, opacity: 0, duration: 0.55, ease: 'back.out(2.6)', stagger: 0.05 }, 0.15)
        .to(chars, { scaleY: 0.8, scaleX: 1.15, duration: 0.08, yoyo: true, repeat: 1, stagger: 0.05, transformOrigin: '50% 100%' }, 0.55)
      gsap.timeline({ repeat: -1, repeatDelay: 3.2, delay: 2.4 })
        .to(chars, { yPercent: -16, rotation: () => gsap.utils.random(-8, 8), duration: 0.16, ease: 'power2.out', stagger: 0.04 })
        .to(chars, { yPercent: 0, rotation: 0, duration: 0.42, ease: 'elastic.out(1, 0.35)', stagger: 0.04 }, 0.16)
      gsap.from(el.querySelector('.lbh-badge'), { scale: 0, rotation: -90, duration: 0.6, ease: 'back.out(2.4)', delay: 0.8 })
    })

    // film grain boil, like the paper texture flicker in the reference
    ctx.add(() => {
      gsap.to(el.querySelector('.lbh-grain'), {
        x: () => gsap.utils.random(-80, 80), y: () => gsap.utils.random(-80, 80),
        duration: 0.1, repeat: -1, repeatRefresh: true, ease: 'steps(1)',
      })
    })

    // start once the vehicle art has decoded so widths are known
    const imgs = Array.from(el.querySelectorAll<HTMLImageElement>('.lbh-veh'))
    Promise.all(imgs.map((i) => (i.complete ? Promise.resolve() : i.decode().catch(() => undefined)))).then(build)
    ;[...LEFTWARD, ...RIGHTWARD].forEach((src) => { const i = new Image(); i.src = src })

    const io = new IntersectionObserver(([e]) => { if (tl) { if (e.isIntersecting) tl.resume(); else tl.pause() } })
    io.observe(el)
    let t: number | undefined
    const onResize = () => { window.clearTimeout(t); t = window.setTimeout(build, 200) }
    window.addEventListener('resize', onResize)
    return () => { io.disconnect(); window.removeEventListener('resize', onResize); window.clearTimeout(t); tl?.kill(); ctx.revert() }
  }, [])

  return (
    <section ref={root} className="lbh" aria-labelledby="lbh-title">
      <img className="lbh-bg" src="/images/leaderboard/cultural-centre.webp" width={1138} height={640} fetchPriority="high"
        alt="Illustration of the Sinhgad Cultural Centre stage" />
      <div className="lbh-grain" aria-hidden="true" />

      <div className="lbh-traffic" aria-hidden="true">
        {LANES.map((lane) => (
          <img key={lane.key} data-lane={lane.key} className={`lbh-veh lbh-veh-${lane.key}`} src={lane.pics[0]} alt="" decoding="async" />
        ))}
      </div>

      <div className="lbh-head">
        <div className="lbh-title-wrap">
          <div className="lbh-badge" aria-hidden="true">
            <svg viewBox="0 0 100 86" className="lbh-burst">
              <polygon points={BURST} className="lbh-burst-shadow" transform="translate(1.6 2.4)" />
              <polygon points={BURST} className="lbh-burst-fill" />
            </svg>
            <div className="lbh-badge-text">
              <span className="lbh-badge-top">{badge.top}</span>
              <span className="lbh-badge-big">{badge.big}</span>
            </div>
          </div>
          <h1 id="lbh-title" className="lbh-title mi-plain" aria-label="Leaderboard">
            {Array.from('Leaderboard').map((ch, i) => <span key={i} className="lbh-ch" aria-hidden="true">{ch}</span>)}
          </h1>
          <span className="lbh-kicker">Live ranks</span>
        </div>
      </div>

      <div className="lbh-actions">
        <Link to="/arena" className="lbh-cta mi-plain">{'PLAY  NOW!'}</Link>
        <span className="lbh-note">Points from verified Arena results</span>
      </div>
    </section>
  )
}
