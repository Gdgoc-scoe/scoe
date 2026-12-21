import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { BigCoin } from './Characters'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, CalendarDays, ChevronLeft, ChevronRight, CodeXml, MapPin, Plus, Rocket, Users } from 'lucide-react'
import type { Announcement, EventCard, HomeData, Resource, SocialLink, Stat } from '../../../lib/types'
import { mediaUrl } from '../../../lib/api'
import { useAuth } from '../../../lib/auth'
import { useCountdown } from '../../../lib/hooks'
import { FORMAT_LABEL, fmtDate, fmtTime, titleCase } from '../../../lib/format'
import { activities, chapter, type ActivityKey } from '../../../data/site'
import { GdgLogo } from '../../icons/BrandIcons'
import { PLATFORM_STYLE, SocialIcon } from '../../icons/SocialIcon'
import { PixelSprite } from '../../rewards/PixelSprite'
import { cn } from '../../../lib/cn'
import './mi.css'

/*
 * Homepage in the style of my.moodi.org (layout, type, buttons and motion), filled with
 * GDG On Campus SCOE content. Everything dynamic comes from /api/home; sections with no data
 * are left out rather than filled with made-up numbers or quotes.
 */

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const HIGHLIGHTS = [
  { src: '/images/highlights/workshops-hands-on-labs.webp', label: 'Workshops & hands-on labs', bg: '#000' },
  { src: '/images/highlights/buildathon-tech-catalyst.webp', label: 'Tech Catalyst buildathon', bg: '#ffcb2d' },
  { src: '/images/highlights/dev-session-experts.webp', label: 'Expert sessions', bg: '#05090c' },
  { src: '/images/highlights/peer-sessions.webp', label: 'Peer sessions', bg: '#141414' },
  { src: '/images/highlights/peer-sessions-2.webp', label: 'Community meet-ups', bg: '#141414' },
]

/** Adds `.in` to every .mi-rise / .mi-zoom under the root once it scrolls into view, and runs data-speed parallax. */
function useMotion(root: React.RefObject<HTMLElement | null>, deps: unknown[]) {
  useEffect(() => {
    const el = root.current
    if (!el) return
    const items = el.querySelectorAll<HTMLElement>('.mi-rise:not(.in), .mi-zoom:not(.in)')
    if (reduced() || !('IntersectionObserver' in window)) {
      items.forEach((i) => i.classList.add('in'))
      return
    }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }), { rootMargin: '0px 0px -12% 0px' })
    items.forEach((i) => io.observe(i))

    const par = [...el.querySelectorAll<HTMLElement>('[data-speed]')]
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const vh = window.innerHeight
        for (const p of par) {
          const r = p.parentElement!.getBoundingClientRect()
          if (r.bottom < -200 || r.top > vh + 200) continue
          const off = (r.top + r.height / 2 - vh / 2) * Number(p.dataset.speed)
          p.style.translate = `0 ${off.toFixed(1)}px`
        }
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { io.disconnect(); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}


/** Scroll-driven motion (GSAP ScrollTrigger), skipped entirely for reduced motion. */
function useScrollScenes(root: React.RefObject<HTMLElement | null>, deps: unknown[]) {
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    gsap.registerPlugin(ScrollTrigger)
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(el)
      const hero = q('.mi-hero')[0]
      if (hero) gsap.to(q('.gs-hero'), { yPercent: -18, scale: 0.92, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
      q('.gs-rocker').forEach((r) => gsap.fromTo(r, { xPercent: 70, rotate: 18, scale: 0.7, opacity: 0 }, { xPercent: 0, rotate: 0, scale: 1, opacity: 1, ease: 'back.out(1.4)', scrollTrigger: { trigger: r, start: 'top 95%', end: 'top 45%', scrub: 0.8 } }))
      q('.gs-cat').forEach((c) => gsap.fromTo(c, { xPercent: -120, rotate: -8, opacity: 0 }, { xPercent: 0, rotate: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: c, start: 'top 100%', end: 'top 45%', scrub: 0.8 } }))
      q('.gs-jet').forEach((j) => gsap.fromTo(j, { y: 220, rotate: -20, scale: 0.6 }, { y: 0, rotate: 0, scale: 1, ease: 'back.out(1.6)', scrollTrigger: { trigger: j, start: 'top 100%', end: 'top 55%', scrub: 0.8 } }))
      q('.gs-spin').forEach((sp) => gsap.to(sp, { rotate: 360, ease: 'none', scrollTrigger: { trigger: sp, start: 'top bottom', end: 'bottom top', scrub: 1 } }))
      q('.gs-depth').forEach((d) => {
        const speed = Number(getComputedStyle(d).getPropertyValue('--speed')) || -0.4
        gsap.fromTo(d, { y: 0 }, { y: () => window.innerHeight * speed, rotate: '+=40', ease: 'none', scrollTrigger: { trigger: d.parentElement!, start: 'top bottom', end: 'bottom top', scrub: true } })
      })
      q('.gs-card').forEach((c) => {
        const k = Number((c as HTMLElement).dataset.k ?? 0)
        gsap.fromTo(c, { y: 220 + k * 60, rotate: k % 2 ? 14 : -14, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, ease: 'power3.out', scrollTrigger: { trigger: c.parentElement!, start: 'top 95%', end: 'top 35%', scrub: 0.8 } })
      })
      ScrollTrigger.refresh()
    })
    return () => mm.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

function Dots({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div className={cn('mi-dots', className)} style={style} aria-hidden="true" />
}

function Blob({ className, fill = 'rgb(138 180 248 / 0.35)', d = 'M0 120 C 180 20, 380 220, 560 110 S 900 40, 1000 160 L 1000 400 L 0 400 Z' }: { className?: string; fill?: string; d?: string }) {
  return (
    <svg className={cn('mi-blob', className)} viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill={fill} />
    </svg>
  )
}

function Spark({ color, className, style }: { color: string; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">
      <path d="M50 0 C 56 34, 66 44, 100 50 C 66 56, 56 66, 50 100 C 44 66, 34 56, 0 50 C 34 44, 44 34, 50 0 Z" fill={color} stroke="#000" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  )
}

/* ── 1. Hero ─────────────────────────────────────────────────────────────────── */

function Hero({ announcement, signedIn }: { announcement?: Announcement | null; signedIn: boolean }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (reduced()) return
    const t = setInterval(() => setI((n) => (n + 1) % HIGHLIGHTS.length), 6000)
    return () => clearInterval(t)
  }, [])
  const [y1, y2] = chapter.batch.replace(/20(\d\d)\D+(\d\d)$/, '$1 $2').split(' ')
  return (
    <section className="mi-hero" aria-labelledby="mi-hero-title">
      {HIGHLIGHTS.map((h, k) => (
        <div key={h.src} className={cn('mi-hero-slide', k === i && 'on')} style={{ backgroundImage: `url(${h.src})` }} aria-hidden="true" />
      ))}
      <div className="mi-hero-duo" aria-hidden="true" />
      <div className="mi-hero-tint" aria-hidden="true" />
      <div className="mi-hero-dots" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-6xl px-5 sm:px-10 py-24 sm:py-28">
        <div className="gs-hero">
          {announcement && (
            <a href={announcement.link_url ?? '#'} className="mi-pop inline-flex items-center gap-2 mb-5 rounded-full bg-white text-black border-[3px] border-black px-4 py-1.5 text-sm font-google font-bold shadow-[0_4px_0_#000] hover:-translate-y-0.5 transition-transform" style={{ ['--d' as string]: '0.05s' }}>
              <span className="w-2 h-2 rounded-full bg-[#ea4335]" aria-hidden="true" /> {announcement.title}
              {announcement.link_url && <ArrowRight className="w-4 h-4" />}
            </a>
          )}
          <p className="mi-kicker mi-pop text-[clamp(1.6rem,4.4vw,3.4rem)]" style={{ ['--d' as string]: '0.1s' }}>
            Learn. Build.<br />Connect. Lead.
          </p>
          <h1 id="mi-hero-title" className="mi-display mi-pop mt-3 text-[clamp(3rem,11.2vw,10.4rem)]" style={{ ['--d' as string]: '0.25s' }}>
            <span className="sr-only">GDG On Campus SCOE {chapter.batch}</span>
            <span aria-hidden="true"><span className="mi-name">GDGoC SCOE</span><span className="mi-year"><span>{y1}</span><span>{y2}</span></span></span>
          </h1>
          <p className="mi-pop mt-4 max-w-xl text-base sm:text-lg font-google font-semibold text-white/90 [text-shadow:0_2px_0_#000]" style={{ ['--d' as string]: '0.4s' }}>
            Google Developer Groups On Campus · {chapter.college}. {chapter.tagline}
          </p>
          <div className="mi-pop mt-8 flex flex-wrap items-center gap-4" style={{ ['--d' as string]: '0.55s' }}>
            <Link to={signedIn ? '/events' : '/login?next=%2Fevents'} className="mi-btn">{signedIn ? 'See events' : 'Join now'}</Link>
            <Link to="/arena" className="mi-btn mi-btn-white mi-btn-sm">Play the Arena</Link>
          </div>
        </div>
      </div>
      <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-10 flex gap-2" aria-hidden="true">
        {HIGHLIGHTS.map((h, k) => <span key={h.src} className={cn('h-1.5 rounded-full transition-all duration-500', k === i ? 'w-8 bg-white' : 'w-3 bg-white/40')} />)}
      </div>
    </section>
  )
}

/* ── 2. Intro + photo stack ─────────────────────────────────────────────────── */

function Intro({ joinUrl }: { joinUrl?: string }) {
  const photos = HIGHLIGHTS.slice(0, 3)
  return (
    <section className="mi-indigo py-20 sm:py-28 overflow-hidden" aria-labelledby="mi-intro">
      <Dots className="w-[520px] h-[520px] -left-40 top-10" />
      <Dots className="w-[420px] h-[420px] right-0 bottom-0" />
      <Blob className="w-full h-72 left-0 bottom-0" fill="rgb(138 180 248 / 0.25)" />
      <div className="max-w-6xl mx-auto px-5 sm:px-10 grid gap-14 lg:grid-cols-[1.15fr_1fr] items-center">
        <div>
          <h2 id="mi-intro" className="mi-rise text-[clamp(2.4rem,6vw,4.6rem)]">
            <span className="mi-box">We don't just</span><br /><span className="mi-box">learn tech,</span><br /><span className="mi-box">we <em className="text-[#fbbc04]">build</em> with it!</span>
          </h2>
          <p className="mi-rise mt-8 max-w-lg text-lg font-google font-semibold text-white/90" style={{ ['--d' as string]: '0.1s' }}>{chapter.intro}</p>
          <div className="mi-rise mt-8 flex flex-wrap gap-4" style={{ ['--d' as string]: '0.2s' }}>
            {joinUrl ? <a href={joinUrl} target="_blank" rel="noreferrer" className="mi-btn">Join the community</a> : <Link to="/login" className="mi-btn">Join the community</Link>}
            <Link to="/about" className="mi-btn mi-btn-white mi-btn-sm">About us</Link>
          </div>
        </div>
        <div className="relative h-[380px] sm:h-[460px]" aria-hidden="true">
          <div className="absolute inset-0 -left-6 top-0 w-[70%]" data-speed="-0.08">
            {photos.map((p, k) => (
              <div key={p.src} className="mi-polaroid mi-zoom absolute w-[62%] sm:w-[56%]"
                style={{ left: `${[0, 36, 14][k]}%`, top: `${[4, 18, 48][k]}%`, rotate: `${[-7, 6, -2][k]}deg`, zIndex: k + 1, ['--d' as string]: `${k * 0.12}s` }}>
                <div className="aspect-[4/3] rounded-md overflow-hidden" style={{ background: p.bg }}><img src={p.src} alt="" className="w-full h-full object-cover" loading="lazy" /></div>
                <p className="mt-2 text-center mi-condensed text-black text-lg">{p.label}</p>
              </div>
            ))}
          </div>
          <div className="gs-rocker absolute -right-6 sm:-right-16 -bottom-20 w-[80%] sm:w-[74%] z-20 drop-shadow-[0_10px_0_rgba(0,0,0,0.35)]"><img src="/images/characters/coder.webp" alt="" className="mi-idle w-full h-auto" width={822} height={971} loading="lazy" decoding="async" /></div>
          <Spark color="#ea4335" className="gs-spin absolute -top-6 -right-2 w-20 h-20 z-10" />
          <Spark color="#fbbc04" className="gs-spin absolute bottom-2 -left-4 w-14 h-14 z-30" />
        </div>
      </div>
    </section>
  )
}

/* ── 3. Next event ──────────────────────────────────────────────────────────── */

const TILES = [
  { key: 'days', label: 'DAYS', color: '#4285F4' },
  { key: 'hours', label: 'HOURS', color: '#EA4335' },
  { key: 'minutes', label: 'MINUTES', color: '#FBBC05' },
  { key: 'seconds', label: 'SECONDS', color: '#34A853' },
] as const

/** Split-flap tile (uses the site's .flip-* styles): the old top half folds down, the new bottom half lands. */
const FlipTile = memo(function FlipTile({ value, label, color }: { value: number; label: string; color: string }) {
  const text = String(value).padStart(2, '0')
  const [shown, setShown] = useState(text)
  const [prev, setPrev] = useState(text)
  if (text !== shown) { setPrev(shown); setShown(text) }
  const flipping = prev !== shown
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flip-card relative w-14 h-16 sm:w-18 sm:h-20 rounded-xl bg-white border-[3px] border-black shadow-[0_5px_0_#000] overflow-hidden select-none text-2xl sm:text-3xl font-['Anton',Impact,sans-serif] tabular-nums text-black" style={{ borderTopColor: color, borderTopWidth: 6 }}>
        <div className="flip-half flip-top" aria-hidden="true"><span>{shown}</span></div>
        <div className="flip-half flip-bottom" aria-hidden="true"><span>{flipping ? prev : shown}</span></div>
        {flipping && (
          <Fragment key={shown}>
            <div className="flip-half flip-top flip-flap-top" aria-hidden="true"><span>{prev}</span></div>
            <div className="flip-half flip-bottom flip-flap-bottom" aria-hidden="true"><span>{shown}</span></div>
          </Fragment>
        )}
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-black/20 z-3 pointer-events-none" />
      </div>
      <span className="text-[10px] font-google font-bold tracking-[0.18em] text-neutral-600 uppercase">{label}</span>
    </div>
  )
})

function Countdown({ iso }: { iso: string }) {
  const c = useCountdown(iso)
  if (c.done) return null
  return (
    <div className="flex gap-2.5 sm:gap-4" role="timer" aria-label={`${c.days} days, ${c.hours} hours, ${c.minutes} minutes left`}>
      {TILES.map((t) => <FlipTile key={t.key} value={c[t.key]} label={t.label} color={t.color} />)}
    </div>
  )
}

function NextEvent({ event, loading, joinUrl }: { event: EventCard | null | undefined; loading: boolean; joinUrl?: string }) {
  const banner = mediaUrl(event?.banner_url)
  return (
    <section className="relative py-20 sm:py-28 px-5 sm:px-10 bg-[var(--ink)] overflow-hidden" aria-labelledby="mi-next">
      <Spark color="#34a853" className="mi-float absolute top-16 right-[8%] w-16 h-16 opacity-90" style={{ ['--t' as string]: '6s' }} />
      <div className="max-w-6xl mx-auto">
        <h2 id="mi-next" className="mi-rise text-[clamp(2.4rem,6vw,4.4rem)]"><span className="mi-box">Next up.</span></h2>
        <p className="mi-rise mt-3 mi-condensed text-xl sm:text-2xl text-[#fbbc04]" style={{ ['--d' as string]: '0.1s' }}>Don't miss it.</p>
        {loading ? (
          <div className="mt-10 h-72 rounded-3xl border-[3px] border-white/20 animate-pulse" />
        ) : event ? (
          <article className="mi-rise mt-10 grid lg:grid-cols-[1.1fr_1fr] rounded-3xl border-[3px] border-black bg-white text-black overflow-hidden shadow-[0_12px_0_#000,0_0_0_3px_#fff]" style={{ ['--d' as string]: '0.15s' }}>
            <div className="relative min-h-56 bg-[#1d4fd6]">
              {banner ? <img src={banner} alt="" className="absolute inset-0 w-full h-full object-cover" /> : (
                <div className="absolute inset-0 grid place-items-center"><Dots className="inset-0 !opacity-40 !z-0" /><GdgLogo className="relative w-28 h-28" /></div>
              )}
              <span className="absolute top-4 left-4 mi-condensed bg-[#ea4335] text-white border-[3px] border-black rounded-full px-4 py-1 text-lg shadow-[0_4px_0_#000]">
                {event.status === 'ongoing' ? '● Live now' : titleCase(event.category)}
              </span>
            </div>
            <div className="p-6 sm:p-9 flex flex-col gap-5">
              <h3 className="mi-condensed text-[clamp(2rem,4vw,3.2rem)] leading-[0.95]">{event.title}</h3>
              {event.summary && <p className="text-base sm:text-lg text-neutral-700 font-google font-medium line-clamp-3">{event.summary}</p>}
              <ul className="flex flex-wrap gap-2 text-sm font-google font-bold">
                <li className="inline-flex items-center gap-1.5 rounded-full border-2 border-black px-3 py-1"><CalendarDays className="w-4 h-4" />{fmtDate(event.starts_at)}{event.is_tentative ? ' (tentative)' : ` · ${fmtTime(event.starts_at)}`}</li>
                <li className="inline-flex items-center gap-1.5 rounded-full border-2 border-black px-3 py-1"><MapPin className="w-4 h-4" />{event.venue || FORMAT_LABEL[event.format]}</li>
              </ul>
              {!event.is_tentative && event.status !== 'ongoing' && <Countdown iso={event.starts_at} />}
              <div className="mt-auto pt-2">
                <Link to={`/events/${event.slug}`} className="mi-btn">{event.registration_open ? 'Register' : 'View event'}</Link>
              </div>
            </div>
          </article>
        ) : (
          <div className="mi-rise mt-10 mi-card p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <p className="mi-condensed text-3xl sm:text-4xl">New events dropping soon</p>
              <p className="mt-2 text-neutral-600 font-google font-medium">Join the community to hear first.</p>
            </div>
            {joinUrl ? <a href={joinUrl} target="_blank" rel="noreferrer" className="mi-btn">Get notified</a> : <Link to="/events" className="mi-btn">All events</Link>}
          </div>
        )}
      </div>
    </section>
  )
}

/* ── 4. Big stacked words + stats count-up ──────────────────────────────────── */

function CountUp({ value }: { value: string }) {
  const m = value.match(/^([^\d]*)([\d,.]+)(.*)$/)
  const target = m ? Number(m[2]!.replace(/,/g, '')) : NaN
  const [shown, setShown] = useState(Number.isFinite(target) ? 0 : NaN)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!Number.isFinite(target)) return
    if (reduced()) return setShown(target)
    const el = ref.current
    if (!el) return
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 1800)
        setShown(Math.round(target * (1 - Math.pow(1 - p, 3))))
        if (p < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [target])
  if (!m || !Number.isFinite(target)) return <span>{value}</span>
  return <span ref={ref}>{m[1]}{shown.toLocaleString('en-IN')}{m[3]}</span>
}

function Pillars({ stats }: { stats: Stat[] }) {
  const words: Array<[string, string]> = [['Learn', '#4285f4'], ['Build', '#ea4335'], ['Connect', '#fbbc04'], ['Lead', '#34a853']]
  return (
    <section className={cn('mi-indigo pt-20 sm:pt-28 overflow-hidden', !stats.length && 'pb-20 sm:pb-28')} aria-labelledby="mi-pillars">
      <Dots className="w-[600px] h-[600px] -right-48 -top-20" />
      <Blob className="w-full h-64 left-0 top-0 rotate-180" fill="rgb(234 67 53 / 0.18)" />
      <div className="max-w-6xl mx-auto px-5 sm:px-10">
        <h2 id="mi-pillars" className="mi-rise text-[clamp(1.8rem,4.5vw,3.2rem)]"><span className="mi-box">Be part of <span className="mi-name">GDGoC SCOE</span>!</span></h2>
        <p className="mi-rise mt-3 mi-condensed text-xl sm:text-2xl" style={{ ['--d' as string]: '0.1s' }}>Open to every branch, every year.</p>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.3fr_1fr] items-end">
          <div className="relative">
            <Spark color="#ea4335" className="gs-spin absolute -left-6 -top-8 w-24 h-24 sm:w-32 sm:h-32 z-0" />
            <Spark color="#fbbc04" className="gs-spin absolute right-4 bottom-0 w-14 h-14 z-20" />
            <p className="relative z-10 mi-display text-[clamp(3.6rem,10.5vw,8.5rem)]">
              {words.map(([w, c], k) => (
                <span key={w} className="mi-rise block" style={{ ['--d' as string]: `${k * 0.1}s` }}>
                  {w}<span style={{ color: c }}>.</span>
                </span>
              ))}
            </p>
          </div>
          <div className="space-y-5 text-lg font-google font-medium text-white/90">
            <div className="gs-cat w-40 sm:w-52 lg:w-60 pointer-events-none drop-shadow-[0_12px_0_rgba(0,0,0,0.35)]" aria-hidden="true"><img src="/images/characters/creator.webp" alt="" className="mi-walk w-full h-auto" width={746} height={1079} loading="lazy" decoding="async" /></div>
            <p>Our vision: {chapter.vision.charAt(0).toLowerCase() + chapter.vision.slice(1)}</p>
            <p>We learn Google developer tools together, build real projects, meet people from industry and help each other grow.</p>
            <p className="text-[#fbbc04] font-bold">{chapter.tagline}</p>
            <Link to="/events" className="mi-btn">Find an event</Link>
          </div>
        </div>
      </div>
      {stats.length > 0 && (
        <div className="relative mt-20 sm:mt-28 bg-black py-14 sm:py-20" aria-label="Community in numbers">
          <Blob className="w-full h-20 left-0 -top-[78px]" fill="#000" d="M0 300 C 200 120, 420 360, 640 200 S 920 160, 1000 260 L 1000 400 L 0 400 Z" />
          <ul className="max-w-6xl mx-auto px-5 sm:px-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s, k) => (
              <li key={s.id} className="mi-rise" style={{ ['--d' as string]: `${k * 0.1}s` }}>
                <div className="mi-stat"><CountUp value={s.value} /></div>
                <div className="mt-1 font-google font-bold text-xl text-[#bdbdbd]">{s.label}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/* ── 5. Why join — tilted cards ─────────────────────────────────────────────── */

const WHY: Record<ActivityKey, { bg: string; Icon: typeof BookOpen; r: string; y: string }> = {
  learn: { bg: '#fbbc04', Icon: BookOpen, r: '-5deg', y: '18px' },
  build: { bg: '#4285f4', Icon: CodeXml, r: '3deg', y: '0px' },
  connect: { bg: '#34a853', Icon: Users, r: '-2deg', y: '28px' },
  lead: { bg: '#ea4335', Icon: Rocket, r: '5deg', y: '6px' },
}

function WhyJoin() {
  return (
    <section className="relative py-20 sm:py-28 px-5 sm:px-10 bg-[var(--ink)] overflow-hidden" aria-labelledby="mi-why">
      <div className="max-w-6xl mx-auto">
        <h2 id="mi-why" className="mi-rise mi-display text-[clamp(3rem,8vw,6rem)]">Why <em className="text-[#34a853]">join?</em></h2>
        <ul className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {activities.map((a, k) => {
            const w = WHY[a.key]
            return (
              <li key={a.key} className="gs-card" data-k={k}>
                <article className="mi-why h-full p-6 pb-7 min-h-[320px] flex flex-col" style={{ background: w.bg, ['--r' as string]: w.r, ['--y' as string]: w.y }}>
                  <div className="mi-why-dots" aria-hidden="true" />
                  <div className="relative grid place-items-center w-20 h-20 rounded-2xl bg-white border-[3px] border-black shadow-[4px_5px_0_#000]">
                    <w.Icon className="w-10 h-10" strokeWidth={2.4} />
                  </div>
                  <h3 className="relative mt-auto pt-8 mi-condensed text-[2.6rem] leading-[0.9]">{a.name}.</h3>
                  <p className="relative mt-1 font-google font-bold text-sm uppercase tracking-wide">{a.formats}</p>
                  <p className="relative mt-3 font-google font-medium text-[15px] leading-snug">{a.description}</p>
                </article>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/* ── 6. Earn points, win prizes ─────────────────────────────────────────────── */

function EarnPrizes() {
  const floaters = [
    { n: 'shirt', l: '6%', t: '12%', s: 72, d: '0s' }, { n: 'mug', l: '82%', t: '8%', s: 64, d: '0.8s' },
    { n: 'sticker', l: '88%', t: '62%', s: 56, d: '1.6s' }, { n: 'badge', l: '3%', t: '68%', s: 60, d: '2.2s' },
    { n: 'trophy', l: '72%', t: '80%', s: 58, d: '1.1s' }, { n: 'ticket', l: '18%', t: '86%', s: 52, d: '2.8s' },
  ] as const
  const steps = [
    ['Play', 'Take quizzes and challenges in the Arena and turn up at events.', '/arena', '#4285f4'],
    ['Climb', 'Every point counts on the leaderboard.', '/leaderboard', '#fbbc04'],
    ['Redeem', 'Spend points on real chapter prizes — your rank stays.', '/rewards', '#34a853'],
  ] as const
  return (
    <section className="mi-indigo py-24 sm:py-32 overflow-hidden" aria-labelledby="mi-earn">
      <Dots className="w-[540px] h-[540px] left-[30%] -top-40" />
      {floaters.map((f) => (
        <span key={f.n} className="mi-float absolute hidden sm:block drop-shadow-[0_6px_0_#000]" style={{ left: f.l, top: f.t, ['--d' as string]: f.d, ['--t' as string]: '5s' }} aria-hidden="true">
          <PixelSprite name={f.n} size={f.s} />
        </span>
      ))}
      <BigCoin className="gs-depth absolute -left-10 top-[18%] w-40 sm:w-56 blur-[6px] opacity-90 z-0" style={{ ['--speed' as string]: '-0.5' }} />
      <BigCoin className="gs-depth absolute -right-8 top-[48%] w-32 sm:w-44 blur-[3px] rotate-12 z-0" style={{ ['--speed' as string]: '-0.25' }} />
      <BigCoin className="gs-depth absolute left-[3%] -bottom-24 w-36 sm:w-48 blur-[9px] -rotate-12 z-30" style={{ ['--speed' as string]: '-0.8' }} />
      <div className="relative max-w-5xl mx-auto px-5 sm:px-10 text-center">
        <div className="gs-jet mx-auto w-64 sm:w-80 mb-4 drop-shadow-[0_10px_0_rgba(0,0,0,0.35)]" aria-hidden="true"><img src="/images/characters/artist.webp" alt="" className="mi-idle w-full h-auto" width={782} height={839} loading="lazy" decoding="async" /></div>
        <h2 id="mi-earn" className="mi-rise mi-display text-[clamp(2.8rem,8vw,6.4rem)]">Earn points,<br />win <em className="text-[#fbbc04]">exclusive</em><br />prizes.</h2>
        <ol className="mt-14 grid gap-5 sm:grid-cols-3 text-left">
          {steps.map(([t, d, to, c], k) => (
            <li key={t} className="mi-rise" style={{ ['--d' as string]: `${k * 0.12}s` }}>
              <Link to={to} className="mi-card block h-full p-6">
                <span className="mi-condensed inline-grid place-items-center w-11 h-11 rounded-full border-[3px] border-black text-xl" style={{ background: c }}>{k + 1}</span>
                <p className="mt-4 mi-condensed text-3xl">{t}.</p>
                <p className="mt-1 font-google font-medium text-neutral-700">{d}</p>
              </Link>
            </li>
          ))}
        </ol>
        <div className="mi-rise mt-12 flex flex-wrap justify-center gap-4">
          <Link to="/rewards" className="mi-btn mi-btn-yellow">See the prizes</Link>
          <Link to="/arena" className="mi-btn mi-btn-white mi-btn-sm">Start earning</Link>
        </div>
      </div>
    </section>
  )
}

/* ── 7. Past events coverflow ───────────────────────────────────────────────── */

interface Slide { key: string; title: string; sub: string; img: string | null; bg: string; to?: string }

function Coverflow({ events }: { events: EventCard[] }) {
  const slides = useMemo<Slide[]>(() => [
    ...events.map((e) => ({ key: `e${e.id}`, title: e.title, sub: `${fmtDate(e.starts_at)} · ${titleCase(e.category)}`, img: mediaUrl(e.banner_url), bg: '#1d4fd6', to: `/events/${e.slug}` })),
    ...HIGHLIGHTS.map((h) => ({ key: h.src, title: h.label, sub: 'Chapter highlights', img: h.src, bg: h.bg })),
  ], [events])
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const n = slides.length
  const go = (d: number) => setI((v) => (v + d + n) % n)
  useEffect(() => {
    if (paused || reduced() || n < 2) return
    const t = setInterval(() => setI((v) => (v + 1) % n), 5000)
    return () => clearInterval(t)
  }, [paused, n])
  const touch = useRef<number | null>(null)
  if (!n) return null
  return (
    <section className="mi-indigo py-20 sm:py-28 overflow-hidden" aria-roledescription="carousel" aria-labelledby="mi-flow"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <Dots className="w-[500px] h-[500px] -left-20 bottom-0" />
      <div className="max-w-6xl mx-auto px-5 sm:px-10">
        <h2 id="mi-flow" className="mi-rise mi-display text-[clamp(2.6rem,7vw,5.4rem)] text-center">Moments from our <em className="text-[#34a853]">family.</em></h2>
      </div>
      <div className="mi-flow mt-14" onTouchStart={(e) => { touch.current = e.touches[0]!.clientX }}
        onTouchEnd={(e) => { if (touch.current === null) return; const dx = e.changedTouches[0]!.clientX - touch.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); touch.current = null }}>
        {slides.map((s, k) => {
          let off = k - i
          if (off > n / 2) off -= n
          if (off < -n / 2) off += n
          const abs = Math.abs(off)
          const style: CSSProperties = {
            transform: `translateX(calc(-50% + ${off * 62}%)) translateZ(${-abs * 180}px) rotateY(${off * -32}deg)`,
            opacity: abs > 2 ? 0 : abs === 0 ? 1 : 0.85, zIndex: 10 - abs, filter: abs ? 'brightness(0.65)' : 'none', pointerEvents: abs > 1 ? 'none' : 'auto',
          }
          const inner = (
            <>
              <div className="absolute inset-0" style={{ background: s.bg }}>{s.img ? <img src={s.img} alt="" className="w-full h-full object-contain" loading="lazy" /> : <div className="grid place-items-center h-full"><GdgLogo className="w-24 h-24" /></div>}</div>
              <div className="absolute inset-x-0 bottom-0 bg-white border-t-[3px] border-black px-5 py-3 flex items-end justify-between gap-3">
                <div className="min-w-0"><p className="mi-condensed text-xl sm:text-2xl truncate">{s.title}</p><p className="text-xs sm:text-sm font-google font-bold uppercase tracking-wider text-neutral-500">{s.sub}</p></div>
                <span className="mi-condensed text-right leading-[0.9] text-lg shrink-0"><span className="mi-name">GDGoC</span><br />SCOE</span>
              </div>
            </>
          )
          const common = { className: 'mi-flow-card', style, 'aria-hidden': abs !== 0 ? true : undefined, tabIndex: abs !== 0 ? -1 : undefined } as const
          return s.to && abs === 0 ? <Link key={s.key} to={s.to} {...common}>{inner}</Link>
            : <div key={s.key} {...common} role="group" aria-label={`${k + 1} of ${n}: ${s.title}`} onClick={() => abs !== 0 && setI(k)}>{inner}</div>
        })}
      </div>
      <div className="mt-10 flex items-center justify-center gap-4">
        <button type="button" onClick={() => go(-1)} aria-label="Previous" className="grid place-items-center w-11 h-11 rounded-full bg-white text-black border-[3px] border-black shadow-[0_4px_0_#000] active:translate-y-1"><ChevronLeft /></button>
        <div className="flex gap-2">{slides.map((s, k) => <button key={s.key} type="button" className="mi-flow-dot" aria-current={k === i} aria-label={`Show slide ${k + 1}`} onClick={() => setI(k)} />)}</div>
        <button type="button" onClick={() => go(1)} aria-label="Next" className="grid place-items-center w-11 h-11 rounded-full bg-white text-black border-[3px] border-black shadow-[0_4px_0_#000] active:translate-y-1"><ChevronRight /></button>
      </div>
    </section>
  )
}

/* ── 8. FAQ ─────────────────────────────────────────────────────────────────── */

const FAQ: Array<[string, ReactNode]> = [
  ['Who can join GDG On Campus SCOE?', <>Anyone at {chapter.collegeFull}. We're open to every branch and every year — no experience needed.</>],
  ['Does it cost anything?', 'No. Every GDG On Campus event is free for every attendee.'],
  ['What do you actually do?', activities.map((a) => a.formats).join(', ') + '.'],
  ['How do I earn points?', <>Take quizzes and challenges in the <Link className="underline font-bold" to="/arena">Arena</Link> and take part in events. Your total puts you on the <Link className="underline font-bold" to="/leaderboard">leaderboard</Link>.</>],
  ['How do rewards work?', <>Spend points on prizes in <Link className="underline font-bold" to="/rewards">Rewards</Link>. An admin checks each request, then you collect it at an event. Spending never lowers your rank.</>],
  ['How do I stay updated?', <>Follow us on the links below, and keep an eye on the <Link className="underline font-bold" to="/events">Events</Link> page.</>],
]

function Faq() {
  return (
    <section className="relative py-20 sm:py-28 px-5 sm:px-10 bg-[var(--ink)] overflow-hidden" aria-labelledby="mi-faq">
      <Dots className="w-[460px] h-[460px] -right-24 top-0" />
      <div className="max-w-5xl mx-auto">
        <div className="text-center">
          <p className="mi-rise mi-kicker text-[clamp(1.6rem,3.5vw,2.6rem)]">Got questions?</p>
          <h2 id="mi-faq" className="mi-rise mt-1 text-[clamp(3rem,8vw,6rem)]" style={{ ['--d' as string]: '0.1s' }}><span className="mi-box">Answered.</span></h2>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-2 items-start">
          {FAQ.map(([q, a], k) => (
            <details key={q} className="mi-faq mi-rise" style={{ ['--d' as string]: `${(k % 2) * 0.08}s` }}>
              <summary className="flex items-center justify-between gap-4 px-5 py-4 font-google font-semibold text-[15px] sm:text-base">
                {q}<Plus className="plus w-5 h-5 shrink-0" strokeWidth={3} aria-hidden="true" />
              </summary>
              <div className="px-5 pb-5 -mt-1 text-[15px] text-neutral-700 font-google leading-relaxed">{a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── 9. Resources ───────────────────────────────────────────────────────────── */

function Resources({ items }: { items: Resource[] }) {
  if (!items.length) return null
  const colors = ['#4285f4', '#ea4335', '#fbbc04', '#34a853']
  return (
    <section className="mi-indigo py-20 sm:py-24 px-5 sm:px-10 overflow-hidden" aria-labelledby="mi-res">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="mi-res" className="mi-rise mi-display text-[clamp(2.6rem,7vw,5rem)]">Level <em className="text-[#fbbc04]">up.</em></h2>
          <Link to="/resources" className="mi-rise mi-btn mi-btn-white mi-btn-sm">All resources</Link>
        </div>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, 6).map((r, k) => (
            <li key={r.id} className="mi-rise" style={{ ['--d' as string]: `${(k % 3) * 0.08}s` }}>
              <a href={r.url} target="_blank" rel="noreferrer" className="mi-card flex flex-col h-full p-6">
                <span className="self-start mi-condensed text-sm px-3 py-0.5 rounded-full border-2 border-black" style={{ background: colors[k % 4], color: k % 4 === 2 ? '#000' : '#fff' }}>{r.kind}</span>
                <p className="mt-4 mi-condensed text-2xl leading-tight">{r.title}</p>
                <p className="mt-1 text-sm font-google font-bold text-neutral-500">{r.provider}{r.level ? ` · ${r.level}` : ''}</p>
                {r.description && <p className="mt-3 text-[15px] font-google text-neutral-700 line-clamp-3">{r.description}</p>}
                <span className="mt-auto pt-4 inline-flex items-center gap-1 font-google font-bold text-sm">Open <ArrowRight className="w-4 h-4" /></span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ── 10. Stay connected + wordmark ──────────────────────────────────────────── */

function Connect({ links, campus }: { links: SocialLink[]; campus?: string }) {
  return (
    <section className="relative bg-black pt-20 sm:pt-28 pb-20 sm:pb-24 px-5 sm:px-10 overflow-hidden" aria-labelledby="mi-connect">
      <div className="max-w-6xl mx-auto">
        <h2 id="mi-connect" className="mi-rise mi-display text-[clamp(2.6rem,7vw,5rem)]">Stay <em className="text-[#34a853]">connected.</em></h2>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          {links.length > 0 ? (
            <ul className="grid gap-5 sm:grid-cols-2">
              {links.map((l, k) => (
                <li key={l.id} className="mi-rise" style={{ ['--d' as string]: `${(k % 2) * 0.08}s` }}>
                  <a href={l.url} target="_blank" rel="noreferrer" className="mi-card flex items-center gap-4 p-4">
                    <span className={cn('grid place-items-center w-14 h-14 rounded-2xl border-[3px] border-black text-white shrink-0', PLATFORM_STYLE[l.platform].bg)}><SocialIcon platform={l.platform} className="w-7 h-7" /></span>
                    <span className="min-w-0">
                      <span className="block mi-condensed text-2xl leading-none">{PLATFORM_STYLE[l.platform].label}</span>
                      <span className="block text-sm font-google font-semibold text-neutral-500 truncate">{l.handle || l.description}</span>
                    </span>
                    <ArrowRight className="ml-auto w-5 h-5 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          ) : <div />}
          <div className="mi-rise text-white/85 font-google text-lg leading-relaxed space-y-4">
            <p>{chapter.intro}</p>
            <p className="text-white/60 text-base">{campus || chapter.collegeFull}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function HelpBubble({ url }: { url?: string }) {
  const [hidden, setHidden] = useState(false)
  if (!url || hidden) return null
  return (
    <div className="mi-help">
      <a href={url} target="_blank" rel="noreferrer" className="rounded-2xl bg-white text-black border-[3px] border-black px-4 py-2 shadow-[0_4px_0_#000] leading-tight hover:-translate-y-0.5 transition-transform">
        <span className="block text-[11px] font-google font-bold tracking-wider text-neutral-500 uppercase">Need help?</span>
        <span className="block mi-condensed text-lg">Ask Byte</span>
      </a>
      <span className="relative grid place-items-center w-14 h-14 rounded-full bg-white border-[3px] border-black shadow-[0_4px_0_#000]">
        <svg viewBox="0 0 60 60" className="w-10 h-10" aria-hidden="true"><line x1="30" y1="10" x2="30" y2="2" stroke="#000" strokeWidth="3" /><circle cx="30" cy="3" r="3" fill="#ea4335" stroke="#000" strokeWidth="2" /><rect x="8" y="10" width="44" height="38" rx="13" fill="#e8ecff" stroke="#000" strokeWidth="3" /><rect x="14" y="20" width="32" height="18" rx="7" fill="#0e2470" /><rect className="chr-blink" x="20" y="25" width="6" height="8" rx="1.5" fill="#fbbc04" /><rect className="chr-blink" x="34" y="25" width="6" height="8" rx="1.5" fill="#fbbc04" /></svg>
        <span className="mi-help-ping absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#34a853] border-2 border-black" aria-hidden="true" />
      </span>
      <button type="button" onClick={() => setHidden(true)} aria-label="Hide help bubble" className="absolute -top-2 -left-2 grid place-items-center w-6 h-6 rounded-full bg-black text-white text-xs border-2 border-white">✕</button>
    </div>
  )
}

/* ── Page ───────────────────────────────────────────────────────────────────── */

export function MiHome({ data, loading }: { data: HomeData | undefined; loading: boolean }) {
  const { user } = useAuth()
  const root = useRef<HTMLDivElement>(null)
  const whatsapp = data?.social.find((s) => s.platform === 'whatsapp')?.url
  useMotion(root, [loading, data])
  useScrollScenes(root, [loading, data])
  return (
    <div ref={root} className="mi">
      <Hero announcement={data?.announcements[0]} signedIn={!!user} />
      <div className="mi-sheet">
        <Intro joinUrl={whatsapp} />
        <NextEvent event={data?.upcoming} loading={loading} joinUrl={whatsapp} />
        <Pillars stats={data?.stats ?? []} />
        <WhyJoin />
        <EarnPrizes />
        <Coverflow events={data?.recent ?? []} />
        <Faq />
        <Resources items={data?.resources ?? []} />
        <Connect links={data?.social ?? []} campus={data?.settings.campus} />
      </div>
      <HelpBubble url={whatsapp} />
    </div>
  )
}
