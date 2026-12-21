import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, Clock, ExternalLink, Gamepad2, Link2, MapPin, PlayCircle, Radio, Users, X } from 'lucide-react'
import { api, errorMessage, mediaUrl } from '../lib/api'
import { useAuth } from '../lib/auth'
import { keys, useEvent } from '../lib/queries'
import type { EventDetail } from '../lib/types'
import { FORMAT_LABEL, REG_LABEL, fmtDate, fmtRange, fmtTime, titleCase } from '../lib/format'
import { ErrorState, Spinner } from '../components/ui/States'
import { EmptyState } from '../components/ui/PageHeaders'
import { ActivityCardView } from '../components/arena/ActivityCardView'
import { SlideArt } from '../components/home/SlideArt'
import { FitImage } from '../components/events/FitImage'
import { cn } from '../lib/cn'

function RegistrationBox({ ev }: { ev: EventDetail }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const qc = useQueryClient()
  const mut = useMutation({
    mutationFn: (register: boolean) =>
      register ? api.post<EventDetail>(`/events/${ev.slug}/registration`) : api.del<EventDetail>(`/events/${ev.slug}/registration`),
    onSuccess: (data) => {
      qc.setQueryData(keys.event(ev.slug), data)
      qc.invalidateQueries({ queryKey: keys.myStats })
      qc.invalidateQueries({ queryKey: keys.home })
    },
  })
  const status = ev.registration_status
  const btn = 'w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-bold transition-all cursor-pointer disabled:opacity-60 disabled:cursor-wait'

  return (
    <div id="register" className="scroll-mt-6 rounded-3xl border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-5 sm:p-6">
      <p className="text-[11px] font-bold uppercase tracking-wider text-ink-3">Registration</p>
      <p className={cn('mt-1 text-lg font-bold', status === 'open' || status === 'external' ? 'text-[#188038] dark:text-[#81c995]' : 'text-ink')}>
        {ev.is_registered ? 'You’re registered' : REG_LABEL[status]}
      </p>
      {ev.registration_mode === 'internal' && (
        <p className="mt-1 text-xs text-ink-3 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" /> {ev.registered_count} registered{ev.capacity ? ` of ${ev.capacity}` : ''}
        </p>
      )}
      <div className="mt-4 space-y-2">
        {ev.is_registered ? (
          <>
            <p className="flex items-center gap-2 text-sm text-ink-2">
              <CheckCircle2 className="w-4 h-4 text-[#34a853]" /> See you there! Your Arena results will count for this event.
            </p>
            {ev.status === 'upcoming' && (
              <button type="button" onClick={() => mut.mutate(false)} disabled={mut.isPending} className={cn(btn, 'bg-surface-2 text-ink border border-line hover:border-line-strong')}>
                Cancel registration
              </button>
            )}
          </>
        ) : status === 'open' ? (
          user ? (
            <button type="button" onClick={() => mut.mutate(true)} disabled={mut.isPending} className={cn(btn, 'bg-linear-to-r from-[#4285F4] to-[#1a73e8] text-white shadow-[0_6px_20px_rgba(26,115,232,0.28)] hover:-translate-y-0.5')}>
              {mut.isPending ? 'Registering…' : 'Register Now'} <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <Link to={`/login?next=${encodeURIComponent(pathname + '#register')}`} className={cn(btn, 'bg-linear-to-r from-[#4285F4] to-[#1a73e8] text-white')}>
              Sign in to register <ArrowRight className="w-4 h-4" />
            </Link>
          )
        ) : status === 'external' && ev.registration_url ? (
          <a href={ev.registration_url} target="_blank" rel="noopener noreferrer" className={cn(btn, 'bg-linear-to-r from-[#4285F4] to-[#1a73e8] text-white')}>
            Register on the event page <ExternalLink className="w-4 h-4" />
          </a>
        ) : (
          <p className="text-sm text-ink-2">
            {status === 'none'
              ? 'Just turn up — no sign-up needed.'
              : status === 'full'
                ? 'All seats are taken.'
                : ev.is_tentative
                  ? 'Registration opens once the date is confirmed.'
                  : 'Registration isn’t open right now.'}
          </p>
        )}
        {mut.isError && <p role="alert" className="text-sm text-[#d93025]">{errorMessage(mut.error)}</p>}
      </div>
    </div>
  )
}

function Gallery({ images }: { images: EventDetail['images'] }) {
  const [open, setOpen] = useState<number | null>(null)
  if (!images.length) return null
  const cur = open != null ? images[open] : null
  return (
    <section className="mt-12">
      <h2 className="text-xl font-extrabold text-ink mb-4">Gallery</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {images.map((img, i) => (
          <button key={img.id} type="button" onClick={() => setOpen(i)} className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-surface-2 cursor-zoom-in" aria-label={img.caption || `Photo ${i + 1}`}>
            <img src={mediaUrl(img.url)!} alt={img.caption} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
          </button>
        ))}
      </div>
      {cur && (
        <div role="dialog" aria-modal="true" aria-label="Photo" className="fixed inset-0 z-[80] bg-black/85 flex items-center justify-center p-4" onClick={() => setOpen(null)}>
          <button type="button" aria-label="Close" className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer" onClick={() => setOpen(null)}>
            <X className="w-5 h-5" />
          </button>
          <figure className="max-w-5xl w-full" onClick={(e) => e.stopPropagation()}>
            <img src={mediaUrl(cur.url)!} alt={cur.caption} className="w-full max-h-[80vh] object-contain rounded-xl" />
            {cur.caption && <figcaption className="mt-2 text-center text-sm text-white/80">{cur.caption}</figcaption>}
          </figure>
        </div>
      )}
    </section>
  )
}

export function EventDetailPage() {
  const { slug = '' } = useParams()
  const q = useEvent(slug)
  if (q.isLoading) return <Spinner />
  if (q.isError || !q.data)
    return (
      <div className="w-full px-4 py-16">
        {q.error && (q.error as { status?: number }).status === 404 ? (
          <EmptyState title="Event not found" action={<Link to="/events" className="px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1a73e8] text-[12.5px] font-bold">All events</Link>}>
            It may have been moved or unpublished.
          </EmptyState>
        ) : (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        )}
      </div>
    )
  const ev = q.data
  const banner = mediaUrl(ev.banner_url)
  const live = ev.status === 'ongoing'

  return (
    <div className="w-full max-w-[1180px] mx-auto px-4 sm:px-7 pb-16 pt-6">
      <Link to={`/events?tab=${ev.status}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-ink mb-4">
        <ArrowLeft className="w-4 h-4" /> All events
      </Link>
      
<div className="relative w-full aspect-[4/3] sm:aspect-[3/1] rounded-2xl sm:rounded-3xl overflow-hidden border border-line bg-neutral-900">
  {banner ? <FitImage src={banner} lazy={false} /> : <SlideArt kind="build" />}
        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute left-4 sm:left-8 bottom-4 sm:bottom-6 right-4 flex flex-wrap gap-2">
          <span className={cn('px-2.5 py-1 rounded-full text-[11px] font-bold', live ? 'bg-[#ea4335] text-white' : 'mi-plain bg-white/90 text-neutral-900')}>
            {live ? '● Live now' : ev.status === 'past' ? 'Past event' : 'Upcoming'}
          </span>
          <span className="mi-plain px-2.5 py-1 rounded-full bg-white/90 text-neutral-900 text-[11px] font-bold uppercase">{titleCase(ev.category)}</span>
          {ev.is_tentative && <span className="mi-plain px-2.5 py-1 rounded-full bg-[#fbbc05] text-neutral-900 text-[11px] font-bold">Proposed date — not yet confirmed</span>}
        </div>
      </div>

      <div className="mt-8 grid lg:grid-cols-[1fr_340px] gap-8 lg:gap-12 items-start">
        <div className="min-w-0">
          <h1 className="text-3xl sm:text-[44px] font-bold tracking-tight leading-[1.08] text-ink">{ev.title}</h1>
          {ev.summary && <p className="mt-3 text-base sm:text-lg text-ink-2 leading-relaxed">{ev.summary}</p>}
          <ul className="mt-5 grid sm:grid-cols-2 gap-2.5 text-sm text-ink-2">
            <li className="flex items-center gap-2.5 rounded-xl bg-surface-2 border border-line px-3 py-2.5">
              <CalendarDays className="w-4 h-4 text-[#4285f4] shrink-0" /> {ev.is_tentative ? fmtDate(ev.starts_at) : fmtRange(ev.starts_at, ev.ends_at)}
            </li>
            <li className="flex items-center gap-2.5 rounded-xl bg-surface-2 border border-line px-3 py-2.5">
              <Clock className="w-4 h-4 text-[#fbbc05] shrink-0" /> {ev.is_tentative ? 'Time to be announced' : `${fmtTime(ev.starts_at)} – ${fmtTime(ev.ends_at)} IST`}
            </li>
            <li className="flex items-center gap-2.5 rounded-xl bg-surface-2 border border-line px-3 py-2.5">
              {ev.format === 'online' ? <Radio className="w-4 h-4 text-[#34a853] shrink-0" /> : <MapPin className="w-4 h-4 text-[#34a853] shrink-0" />}
              {FORMAT_LABEL[ev.format]}
              {ev.venue && ev.format !== 'online' ? ` · ${ev.venue}` : ''}
            </li>
            {ev.online_url && (
              <li className="flex items-center gap-2.5 rounded-xl bg-surface-2 border border-line px-3 py-2.5 min-w-0">
                <Link2 className="w-4 h-4 text-[#ea4335] shrink-0" />
                <a href={ev.online_url} target="_blank" rel="noopener noreferrer" className="truncate text-accent font-semibold hover:underline">
                  Join online
                </a>
              </li>
            )}
          </ul>

          {ev.description && (
            <section className="mt-8">
              <h2 className="text-xl font-extrabold text-ink mb-3">About this event</h2>
              <div className="text-[15px] leading-relaxed text-ink-2 whitespace-pre-line">{ev.description}</div>
            </section>
          )}

          {ev.speakers.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-extrabold text-ink mb-4">Speakers</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {ev.speakers.map((s) => (
                  <div key={s.name} className="rounded-2xl border border-line bg-surface p-4">
                    <p className="font-bold text-ink">{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{s.name}</a> : s.name}</p>
                    {s.title && <p className="text-sm text-ink-2">{s.title}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {(ev.resources.length > 0 || ev.recording_url) && (
            <section className="mt-10">
              <h2 className="text-xl font-extrabold text-ink mb-4">Resources</h2>
              <div className="flex flex-wrap gap-2.5">
                {ev.recording_url && (
                  <a href={ev.recording_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#fce8e6] dark:bg-[#4a1f1c] text-[#d93025] dark:text-[#f28b82] text-sm font-bold">
                    <PlayCircle className="w-4 h-4" /> Watch the recording
                  </a>
                )}
                {ev.resources.map((r) =>
                  r.url ? (
                    <a key={r.label} href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-line bg-surface text-sm font-semibold text-ink hover:border-line-strong">
                      {r.label} <ExternalLink className="w-3.5 h-3.5 text-ink-3" />
                    </a>
                  ) : null,
                )}
              </div>
            </section>
          )}

          <Gallery images={ev.images} />

          {ev.activities.length > 0 && (
            <section className="mt-12">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-xl font-extrabold text-ink">Arena activities</h2>
                <Link to={`/arena/events/${ev.slug}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-accent">
                  Event Arena <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-3.5">
                {ev.activities
                  .filter((a) => a.state !== 'inactive')
                  .map((a) => (
                    <ActivityCardView key={a.id} a={a} showEvent={false} />
                  ))}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 space-y-4">
          <RegistrationBox ev={ev} />
          {live && ev.activities.some((a) => a.state === 'live') && (
            <Link to={`/arena/events/${ev.slug}`} className="flex items-center justify-between gap-3 rounded-3xl bg-linear-to-r from-[#34a853] to-[#188038] text-white p-5 hover:-translate-y-0.5 transition-transform">
              <span>
                <span className="block text-[11px] font-bold uppercase tracking-wider opacity-80">Live now</span>
                <span className="text-lg font-bold">Enter the Arena</span>
              </span>
              <Gamepad2 className="w-7 h-7" />
            </Link>
          )}
        </aside>
      </div>
    </div>
  )
}