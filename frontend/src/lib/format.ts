const tz = 'Asia/Kolkata'

export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: tz, ...opts }).format(new Date(iso))
}

export function fmtTime(iso: string) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
}

export function fmtDateTime(iso: string) {
  return `${fmtDate(iso)} · ${fmtTime(iso)}`
}

/** "20 Feb 2027 · 10:00 am – 4:00 pm" (or a date range across days) */
export function fmtRange(start: string, end: string) {
  const sameDay = fmtDate(start) === fmtDate(end)
  return sameDay ? `${fmtDate(start)} · ${fmtTime(start)} – ${fmtTime(end)}` : `${fmtDate(start)} – ${fmtDate(end)}`
}

export function titleCase(s: string) {
  return s.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export const FORMAT_LABEL = { online: 'Online', offline: 'On campus', hybrid: 'Hybrid' } as const

export const REG_LABEL = {
  open: 'Registration open',
  closed: 'Registration closed',
  full: 'Event full',
  external: 'Register externally',
  none: 'No registration needed',
} as const

export function duration(seconds: number | null) {
  if (seconds == null) return '—'
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m ? `${m}m ${s.toString().padStart(2, '0')}s` : `${s}s`
}

/** For <input type="datetime-local"> in IST. */
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return ''
  const d = new Date(new Date(iso).getTime() + 5.5 * 3600_000)
  return d.toISOString().slice(0, 16)
}
export function fromLocalInput(v: string) {
  return v ? `${v}:00+05:30` : null
}
