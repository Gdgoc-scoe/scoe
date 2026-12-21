import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ErrorState, SkeletonCards } from '../components/ui/States'
import { useEvents, useSite } from '../lib/queries'
import { chapter } from '../data/site'
import { fmtDate, titleCase } from '../lib/format'
import type { EventCard } from '../lib/types'
import { ScrollLine } from './ScrollLine'
import { TimelineCard } from './TimelineCard'
import './EventsPage.css'

const COLORS = ['#188038', '#b06000', '#1d4ed8', '#c5221f']
const DAY = 864e5
const color = (e: EventCard) => ({ '--k': COLORS[e.id % COLORS.length] }) as CSSProperties
const when = (e: EventCard) => fmtDate(e.starts_at) + (e.is_tentative ? ' (proposed)' : '')
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

function addToCalendar(e: EventCard) {
  const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '')
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GDG SCOE//Events//EN', 'BEGIN:VEVENT', `UID:${e.slug}@gdgscoe`, `DTSTAMP:${stamp(e.starts_at)}`, `DTSTART:${stamp(e.starts_at)}`, `DTEND:${stamp(e.ends_at)}`, `SUMMARY:${e.title}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = `${e.slug}.ics`
  a.click()
  URL.revokeObjectURL(a.href)
}

export function EventsPage() {
  const [params, setParams] = useSearchParams()
  const upcomingQ = useEvents({ status: 'upcoming' })
  const ongoingQ = useEvents({ status: 'ongoing' })
  const pastQ = useEvents({ status: 'past' })
  const whatsapp = useSite().data?.social.find((s) => s.platform === 'whatsapp')?.url

  const time = (e: EventCard) => +new Date(e.starts_at)
  const upcoming = [...(upcomingQ.data ?? [])].sort((a, b) => time(a) - time(b))
  const live = ongoingQ.data ?? []
  const past = [...(pastQ.data ?? [])].sort((a, b) => time(b) - time(a))
  const all = [...past, ...live, ...upcoming].sort((a, b) => time(a) - time(b))

  const groups = { upcoming, recent: past.slice(0, 3), archive: past.slice(3) }
  type Tab = keyof typeof groups
  const asked = params.get('tab') === 'past' ? 'recent' : params.get('tab')
  const tab: Tab = asked === 'recent' || asked === 'archive' ? asked : 'upcoming'
  const list = groups[tab]

  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(calm)
  const [held, setHeld] = useState(false)
  const i = list.length ? index % list.length : 0
  const event = list[i]
  const reel = useRef<HTMLDivElement>(null)
  const go = (n: number) => setIndex((n + list.length) % list.length)

  useEffect(() => {
    if (paused || held || list.length < 2) return
    const t = setTimeout(() => setIndex((i + 1) % list.length), 5000)
    return () => clearTimeout(t)
  }, [paused, held, list.length, i])

  useEffect(() => {
    const box = reel.current
    const card = box?.children[i] as HTMLElement | undefined
    if (box && card) box.scrollTo?.({ left: card.offsetLeft - box.offsetLeft - (box.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' })
  }, [i, tab])

  const queries = [upcomingQ, ongoingQ, pastQ]
  const failed = queries.find((q) => q.isError)
  if (failed) return <ErrorState error={failed.error} onRetry={() => queries.forEach((q) => q.refetch())} />
  if (queries.some((q) => q.isLoading)) return <SkeletonCards />

  const left = event ? Math.ceil((time(event) - Date.now()) / DAY) : 0
  const firstSoon = all.findIndex((e) => e.status === 'upcoming')
  const tape = 'Workshops ✦ Hackathons ✦ Expert sessions ✦ Study jams ✦\u00a0'.repeat(3)

  return (
    <div className="evs">
      <h1 className="sr-only">Events</h1>

      <section className="sec">
          <h2>Happening now</h2>
          <div className="live">
            {live.map((e) => {
              const total = Math.max(1, +new Date(e.ends_at) - time(e))
              const done = Math.min(100, Math.max(0, ((Date.now() - time(e)) / total) * 100))
              return (
                <article key={e.id} style={color(e)}>
                  <h3><Link to={`/events/${e.slug}`}>{e.title}</Link></h3>
                  <p>{e.summary}</p>
                  <div className="bar"><i style={{ width: `${done}%` }} /></div>
                  <p><b>Ends {fmtDate(e.ends_at)}</b></p>
                </article>
              )
            })}
          </div>
          {!live.length && <p style={{ textAlign: 'center' }}>Nothing is live right now. When an event is running, it shows up here.</p>}
      </section>

      <div className="tabs" role="tablist" aria-label="Event timeline">
        {(Object.keys(groups) as Tab[]).map((k) => (
          <button key={k} type="button" role="tab" className="pill" aria-selected={tab === k} onClick={() => { setIndex(0); setParams({ tab: k }, { replace: true }) }}>
            {titleCase(k)} ({groups[k].length})
          </button>
        ))}
      </div>

      <section
        className="stage"
        style={event ? color(event) : ({ '--k': '#1d4ed8' } as CSSProperties)}
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
      >
        {event ? (
          <>
            <div className="ghost d" aria-hidden="true">{`${event.title} ✦ `.repeat(2)}</div>
            <div className="hero" key={event.id}>
              <h2>{event.title}</h2>
              <p>{titleCase(event.category)}. {event.summary}</p>
              <div className="d">{when(event)}{left > 0 && ` · ${left} day${left > 1 ? 's' : ''} to go`}</div>
              <div className="tabs">
                <Link className="ebtn red" to={`/events/${event.slug}`}>{event.status === 'upcoming' ? 'View and register' : 'View recap'}</Link>
                {event.status === 'upcoming' && !event.is_tentative && (
                  <button type="button" className="pill" onClick={() => addToCalendar(event)}>Add to calendar</button>
                )}
              </div>
            </div>
          </>
        ) : (
          <h3>No events here yet. Check back soon.</h3>
        )}
      </section>

      {list.length > 1 && (
        <>
          <div className="reel" ref={reel}>
            {list.map((e, k) => (
              <button key={e.id} type="button" style={color(e)} aria-current={k === i} onClick={() => go(k)}>
                <span className="d">{e.title}</span>
                <span>{when(e)}</span>
              </button>
            ))}
          </div>
          <div className="tabs">
            <button type="button" className="pill" onClick={() => go(i - 1)}>Previous</button>
            <button type="button" className="pill" onClick={() => setPaused(!paused)}>{paused ? 'Play' : 'Pause'}</button>
            <button type="button" className="pill" onClick={() => go(i + 1)}>Next</button>
          </div>
        </>
      )}

      <div className="tape d" aria-hidden="true"><div>{tape}</div><div>{tape}</div></div>

      {all.length > 0 && (
        <>
          <section className="sec">
            <h2>The season in numbers</h2>
            <div className="stats">
              {([['Events listed', all.length], ['Live now', live.length], ['Coming up', upcoming.length], ['Wrapped', past.length]] as const).map(([label, n]) => (
                <div key={label}><b>{n}</b>{label}</div>
              ))}
            </div>
          </section>

          <section className="sec">
            <h2>The journey so far</h2>
            <div className="road">
              <ScrollLine />
              {all.map((e, k) => {
                const month = fmtDate(e.starts_at, { month: 'long', year: 'numeric' })
                const newMonth = k === 0 || month !== fmtDate(all[k - 1].starts_at, { month: 'long', year: 'numeric' })
                return (
                  <Fragment key={e.id}>
                    {k === firstSoon && <div className="mark here d">You are here</div>}
                    {newMonth && <div className="mark d">{month}</div>}
                    <TimelineCard soon={e.status === 'upcoming'} style={color(e)}>
                      <b>{fmtDate(e.starts_at, { day: 'numeric' })}</b>
                      <div>
                        <h3>{e.title}</h3>
                        <p>{e.summary}</p>
                        <Link to={`/events/${e.slug}`} aria-label={`View details of ${e.title}`}>View details</Link>
                      </div>
                    </TimelineCard>
                  </Fragment>
                )
              })}
              <div className="mark here d">Your next chapter starts here</div>
            </div>
          </section>
        </>
      )}

      <section className="join">
        <h2>Your seat is waiting</h2>
        <p>Open to every branch and year at {chapter.college}. Free for every attendee.</p>
        {whatsapp && <a className="ebtn red" href={whatsapp} target="_blank" rel="noopener noreferrer">Join the community</a>}
      </section>
    </div>
  )
}
