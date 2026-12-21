import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Clock, MapPin, Radio } from 'lucide-react'
import type { EventCard } from '../../lib/types'
import { mediaUrl } from '../../lib/api'
import { FORMAT_LABEL, REG_LABEL, fmtDate, fmtTime, titleCase } from '../../lib/format'

const ACCENTS = ['#4285f4', '#34a853', '#fbbc05', '#ea4335']

function Pinwheel() {
  return <div className="grid h-11 w-11 rotate-[-10deg] grid-cols-2 gap-[3px] drop-shadow-sm" aria-hidden="true"><span className="rounded-tl-xl rounded-br-[4px] bg-[#ea4335]"/><span className="rounded-tr-xl rounded-bl-[4px] bg-[#34a853]"/><span className="rounded-bl-xl rounded-tr-[4px] bg-[#4285f4]"/><span className="rounded-br-xl rounded-tl-[4px] bg-[#fbbc05]"/></div>
}

export function EventCardView({ e, index = 0 }: { e: EventCard; index?: number }) {
  const banner = mediaUrl(e.banner_url)
  const badge = e.status === 'ongoing' ? 'Live now' : e.status === 'past' ? 'Past event' : 'Upcoming'
  return <article className="group relative flex h-full flex-col overflow-hidden rounded-[16px] border-2 border-black bg-white text-black shadow-[4px_5px_0_#10205c] transition duration-200 hover:-translate-y-1 hover:shadow-[7px_8px_0_#10205c]">
    <div className="relative flex aspect-[3/1] min-h-[112px] flex-col items-center justify-center overflow-hidden bg-white">
      <div className="absolute left-2.5 right-2.5 top-2.5 z-10 flex items-center justify-between gap-2"><span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#1a73e8] shadow">{badge}</span>{e.is_tentative&&<span className="rounded-full bg-[#fff4d6] px-2.5 py-1 text-[10px] font-extrabold text-[#9a5b00]">Proposed date</span>}</div>
      {banner?<img src={banner} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover"/>:<div className="flex flex-col items-center transition-transform group-hover:scale-105"><Pinwheel/><p className="mt-3 text-[15px] font-extrabold">{e.status==='past'?'Event recap':'Something new is cooking…'}</p><p className="text-[10px] text-slate-500">{e.status==='past'?'Photos coming soon':'More details soon'}</p></div>}
    </div>
    <div className="h-1" style={{backgroundColor:ACCENTS[index%ACCENTS.length]}}/>
    <div className="flex flex-1 flex-col p-3.5 sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-2"><span className="rounded-md bg-[#f2f3f5] px-2 py-1 text-[10px] font-extrabold uppercase">{titleCase(e.category)}</span><span className="text-[10px] font-bold text-slate-500">{fmtDate(e.starts_at)}</span></div>
      <h3 className="font-anton text-[19px] uppercase leading-tight"><Link to={`/events/${e.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">{e.title}</Link></h3>
      <p className="mt-2 line-clamp-3 min-h-[3em] text-[11.5px] leading-relaxed text-slate-600">{e.summary||'More event details will be announced soon.'}</p>
      <div className="mt-3 flex flex-col gap-1.5 rounded-[10px] border border-slate-200 bg-slate-50 px-2.5 py-2 text-[10.5px] text-slate-600">
        <span className="flex items-center gap-2"><CalendarDays className="h-3.5 w-3.5 text-[#4285f4]"/>{fmtDate(e.starts_at,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span>
        <span className="flex items-center gap-2"><Clock className="h-3.5 w-3.5 text-[#fbbc05]"/>{e.is_tentative?'Time to be announced':`${fmtTime(e.starts_at)} – ${fmtTime(e.ends_at)}`}</span>
        <span className="flex items-center gap-2 truncate">{e.format==='online'?<Radio className="h-3.5 w-3.5 text-[#34a853]"/>:<MapPin className="h-3.5 w-3.5 text-[#34a853]"/>}{FORMAT_LABEL[e.format]}{e.venue&&e.format!=='online'?` · ${e.venue}`:''}</span>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3"><span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-black bg-[#f04438] px-3 py-2 text-[10px] font-extrabold uppercase">View details <ArrowRight className="h-3 w-3"/></span><span className="text-right text-[9px] font-bold text-slate-500">{REG_LABEL[e.registration_status]}</span></div>
    </div>
  </article>
}
