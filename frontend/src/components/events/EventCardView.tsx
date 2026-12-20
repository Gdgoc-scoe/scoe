import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Clock, MapPin, Radio } from 'lucide-react'
import type { EventCard } from '../../lib/types'
import { mediaUrl } from '../../lib/api'
import { FORMAT_LABEL, REG_LABEL, fmtDate, fmtTime, titleCase } from '../../lib/format'
import { cn } from '../../lib/cn'

const ACCENTS = ['#4285f4', '#34a853', '#fbbc05', '#ea4335']

function Pinwheel() {
  return (
    <div className="grid grid-cols-2 gap-[3px] w-11 h-11 rotate-[-10deg] drop-shadow-sm" aria-hidden="true">
      <span className="rounded-tl-xl rounded-br-[4px] bg-[#ea4335]" />
      <span className="rounded-tr-xl rounded-bl-[4px] bg-[#34a853]" />
      <span className="rounded-bl-xl rounded-tr-[4px] bg-[#4285f4]" />
      <span className="rounded-br-xl rounded-tl-[4px] bg-[#fbbc05]" />
    </div>
  )
}

const STATUS_BADGE = {
  upcoming: { text: 'Upcoming', cls: 'text-[#1a73e8] dark:text-[#8ab4f8]' },
  ongoing: { text: 'Live now', cls: 'text-[#d93025] dark:text-[#f28b82]' },
  past: { text: 'Past', cls: 'text-neutral-600 dark:text-neutral-300' },
}

export function EventCardView({ e, index = 0 }: { e: EventCard; index?: number }) {
  const banner = mediaUrl(e.banner_url)
  const st = STATUS_BADGE[e.status]

  return (
    <article className="group relative flex flex-col h-full rounded-[18px] border-[1.5px] border-line bg-surface overflow-hidden shadow-[0_1px_3px_#0000000a] hover:-translate-y-1 hover:border-[#cbd5e1] dark:hover:border-neutral-600 hover:shadow-[0_12px_28px_-4px_#00000014] transition-all duration-300">
      
      {/* Event banner */}
      <div className="relative w-full aspect-[3/1] flex flex-col items-center justify-center bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2">
          <span className={cn('px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-neutral-800 text-[11px] font-bold shadow-[0_2px_6px_#0000001f]', st.cls)}>
            {st.text}
          </span>

          {e.is_tentative && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#fef7e0] dark:bg-[#43360f] text-[#b06000] dark:text-[#fdd663] text-[11px] font-bold">
              Proposed date
            </span>
          )}
        </div>

        {banner ? (
          <img
            src={banner}
            alt=""
            loading="lazy"
            className="absolute inset-0 w-full h-full object-contain"
          />
        ) : (
          <div className="transition-transform duration-300 group-hover:scale-105 flex flex-col items-center">
            <Pinwheel />
            <p className="mt-4 text-[17px] font-bold text-ink">
              {e.status === 'past' ? 'Event recap' : 'Something new is cooking…'}
            </p>
            <p className="text-[11px] text-ink-3">
              {e.status === 'past' ? 'Photos coming soon' : 'More details soon'}
            </p>
          </div>
        )}
      </div>

      <div className="h-1 w-full" style={{ backgroundColor: ACCENTS[index % ACCENTS.length] }} />

      <div className="flex flex-col flex-1 p-4 sm:px-[18px] sm:pb-[18px]">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="uppercase tracking-[0.03em] bg-surface-2 text-ink-2 rounded-md px-2 py-0.5 text-[11px] font-bold">
            {titleCase(e.category)}
          </span>
          <span className="text-[11px] font-semibold text-ink-3 truncate">
            {fmtDate(e.starts_at)}
          </span>
        </div>

        <h3 className="text-[16.5px] font-extrabold tracking-tight text-ink leading-snug">
          <Link to={`/events/${e.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {e.title}
          </Link>
        </h3>

        <p className="mt-2 text-[12.5px] text-ink-2 leading-relaxed line-clamp-3 min-h-[3em]">
          {e.summary}
        </p>

        <div className="mt-3 rounded-[10px] bg-surface-2 border border-line px-2.5 py-2 flex flex-col gap-1.5">
          <span className="flex items-center gap-2 text-[11.5px] font-medium text-ink-2">
            <CalendarDays className="w-3.5 h-3.5 text-[#4285f4]" />
            {fmtDate(e.starts_at, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
          </span>

          <span className="flex items-center gap-2 text-[11.5px] font-medium text-ink-2">
            <Clock className="w-3.5 h-3.5 text-[#fbbc05]" />
            {e.is_tentative ? 'Time to be announced' : `${fmtTime(e.starts_at)} – ${fmtTime(e.ends_at)}`}
          </span>

          <span className="flex items-center gap-2 text-[11.5px] font-medium text-ink-2 truncate">
            {e.format === 'online' ? (
              <Radio className="w-3.5 h-3.5 text-[#34a853]" />
            ) : (
              <MapPin className="w-3.5 h-3.5 text-[#34a853]" />
            )}
            {FORMAT_LABEL[e.format]}
            {e.venue && e.format !== 'online' ? ` · ${e.venue}` : ''}
          </span>
        </div>

        <div className="mt-auto pt-3 border-t border-line flex items-center justify-between gap-2 mt-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] bg-[#f1f5fe] dark:bg-[#1f3354] border border-[#4285f440] text-[#1a73e8] dark:text-[#8ab4f8] text-[11.5px] font-bold group-hover:gap-2 transition-all">
            View details <ArrowRight className="w-3.5 h-3.5" />
          </span>

          <span className="text-[10.5px] italic text-ink-3 text-right">
            {REG_LABEL[e.registration_status]}
          </span>
        </div>
      </div>
    </article>
  )
}