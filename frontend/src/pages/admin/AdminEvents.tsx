import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useFieldArray, useForm } from 'react-hook-form'
import { Plus, Trash2, Users } from 'lucide-react'
import { api, mediaUrl } from '../../lib/api'
import type { EventAdmin } from '../../lib/types'
import { fmtDate, fromLocalInput, toLocalInput, titleCase } from '../../lib/format'
import { Btn, Card, ErrorText, Field, ImageUpload, Input, Pill, Select, Textarea, Toggle, useInvalidate } from './ui'
import { Spinner } from '../../components/ui/States'
import { useAuth } from '../../lib/auth'
import { DeleteDialog, type DeleteTarget } from './DeleteDialog'

interface FormValues {
  slug: string
  title: string
  summary: string
  description: string
  category: string
  format: 'online' | 'offline' | 'hybrid'
  venue: string
  online_url: string
  starts_at: string
  ends_at: string
  is_tentative: boolean
  registration_mode: 'none' | 'internal' | 'external'
  registration_url: string
  registration_open: boolean
  capacity: string
  banner_url: string
  recording_url: string
  speakers: Array<{ name: string; title: string; url: string }>
  resources: Array<{ label: string; url: string }>
  is_published: boolean
  is_archived: boolean
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100)

function toForm(e?: EventAdmin): FormValues {
  return {
    slug: e?.slug ?? '',
    title: e?.title ?? '',
    summary: e?.summary ?? '',
    description: e?.description ?? '',
    category: e?.category ?? 'workshop',
    format: e?.format ?? 'offline',
    venue: e?.venue ?? '',
    online_url: e?.online_url ?? '',
    starts_at: toLocalInput(e?.starts_at),
    ends_at: toLocalInput(e?.ends_at),
    is_tentative: e?.is_tentative ?? false,
    registration_mode: e?.registration_mode ?? 'internal',
    registration_url: e?.registration_url ?? '',
    registration_open: e?.registration_open ?? true,
    capacity: e?.capacity ? String(e.capacity) : '',
    banner_url: e?.banner_url ?? '',
    recording_url: e?.recording_url ?? '',
    speakers: e?.speakers.map((s) => ({ name: s.name, title: s.title, url: s.url ?? '' })) ?? [],
    resources: e?.resources.map((r) => ({ label: r.label, url: r.url ?? '' })) ?? [],
    is_published: e?.is_published ?? false,
    is_archived: e?.is_archived ?? false,
  }
}

function toPayload(v: FormValues) {
  const n = (s: string) => (s.trim() ? s.trim() : null)
  return {
    ...v,
    venue: n(v.venue),
    online_url: n(v.online_url),
    registration_url: n(v.registration_url),
    banner_url: n(v.banner_url),
    recording_url: n(v.recording_url),
    capacity: v.capacity ? Number(v.capacity) : null,
    starts_at: fromLocalInput(v.starts_at),
    ends_at: fromLocalInput(v.ends_at),
    speakers: v.speakers.filter((s) => s.name.trim()).map((s) => ({ ...s, url: n(s.url) })),
    resources: v.resources.filter((r) => r.label.trim() && r.url.trim()),
  }
}

function Gallery({ ev }: { ev: EventAdmin }) {
  const inv = useInvalidate()
  const [caption, setCaption] = useState('')
  const add = useMutation({ mutationFn: (url: string) => api.post(`/admin/events/${ev.id}/images`, { url, caption }), onSuccess: () => { setCaption(''); inv('admin-events', 'event') } })
  const del = useMutation({ mutationFn: (id: number) => api.del(`/admin/events/${ev.id}/images/${id}`), onSuccess: () => inv('admin-events', 'event') })
  return (
    <Card title="Gallery">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        {ev.images.map((img) => (
          <div key={img.id} className="relative group rounded-xl overflow-hidden border border-line">
            <img src={mediaUrl(img.url)!} alt={img.caption} className="w-full aspect-[4/3] object-cover" />
            <button type="button" onClick={() => del.mutate(img.id)} aria-label="Remove photo" className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            {img.caption && <p className="px-2 py-1 text-[11px] text-ink-2 truncate">{img.caption}</p>}
          </div>
        ))}
        {!ev.images.length && <p className="col-span-full text-sm text-ink-3">No photos yet.</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Input placeholder="Caption (optional)" value={caption} onChange={(e) => setCaption(e.target.value)} className="max-w-xs" />
        <ImageUpload value={null} folder="gallery" label="Add photo" onChange={(url) => add.mutate(url)} />
      </div>
      <ErrorText error={add.error || del.error} />
    </Card>
  )
}

function Registrants({ ev }: { ev: EventAdmin }) {
  const q = useQuery({ queryKey: ['admin-registrants', ev.id], queryFn: () => api.get<Array<{ user_id: string; username: string; name: string; email: string; registered_at: string }>>(`/admin/events/${ev.id}/registrations`) })
  const csv = () => {
    const rows = [['name', 'username', 'email', 'registered_at'], ...(q.data ?? []).map((r) => [r.name, r.username, r.email, r.registered_at])]
    const blob = new Blob([rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${ev.slug}-registrations.csv`
    a.click()
  }
  return (
    <Card title={<span className="flex items-center gap-2"><Users className="w-4 h-4" /> Registrations ({q.data?.length ?? 0})</span>} actions={q.data?.length ? <Btn variant="secondary" onClick={csv}>Download CSV</Btn> : null}>
      {q.isLoading ? <Spinner /> : !q.data?.length ? <p className="text-sm text-ink-3">No registrations yet.</p> : (
        <div className="overflow-x-auto" data-lenis-prevent>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-ink-3 text-xs"><th className="py-1.5 pr-3">Name</th><th className="pr-3">Email</th><th>Registered</th></tr></thead>
            <tbody>
              {q.data.map((r) => (
                <tr key={r.user_id} className="border-t border-line"><td className="py-2 pr-3 font-semibold text-ink">{r.name} <span className="text-ink-3 font-normal">@{r.username}</span></td><td className="pr-3 text-ink-2">{r.email}</td><td className="text-ink-2 whitespace-nowrap">{fmtDate(r.registered_at)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function EventForm({ ev, onDone }: { ev?: EventAdmin; onDone: (e: EventAdmin) => void }) {
  const inv = useInvalidate()
  const { register, handleSubmit, control, watch, setValue, formState } = useForm<FormValues>({ defaultValues: toForm(ev) })
  const speakers = useFieldArray({ control, name: 'speakers' })
  const resources = useFieldArray({ control, name: 'resources' })
  const save = useMutation({
    mutationFn: (v: FormValues) => (ev ? api.put<EventAdmin>(`/admin/events/${ev.id}`, toPayload(v)) : api.post<EventAdmin>('/admin/events', toPayload(v))),
    onSuccess: (e) => {
      inv('admin-events', 'events', 'event', 'home', 'admin-overview')
      onDone(e)
    },
  })
  const mode = watch('registration_mode')
  const banner = watch('banner_url')
  const req = { required: 'Required' }

  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-5" noValidate>
      <Card title="Basics">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Title" error={formState.errors.title?.message}>
            <Input {...register('title', { ...req, onChange: (e) => !ev && !formState.dirtyFields.slug && setValue('slug', slugify(e.target.value)) })} />
          </Field>
          <Field label="URL slug" hint="lowercase-with-hyphens" error={formState.errors.slug?.message}>
            <Input {...register('slug', { ...req, pattern: { value: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: 'lowercase letters, numbers, hyphens' } })} />
          </Field>
          <Field label="Category" hint="e.g. workshop, hackathon, talk, study-jam, meetup">
            <Input list="categories" {...register('category', req)} />
            <datalist id="categories">{['workshop', 'hackathon', 'talk', 'study-jam', 'meetup', 'competition', 'showcase'].map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Format">
            <Select {...register('format')}><option value="offline">On campus</option><option value="online">Online</option><option value="hybrid">Hybrid</option></Select>
          </Field>
          <Field label="Starts (IST)" error={formState.errors.starts_at?.message}><Input type="datetime-local" {...register('starts_at', req)} /></Field>
          <Field label="Ends (IST)" error={formState.errors.ends_at?.message}><Input type="datetime-local" {...register('ends_at', req)} /></Field>
          <Field label="Venue"><Input {...register('venue')} /></Field>
          <Field label="Online link" hint="Shown to registered participants"><Input type="url" placeholder="https://" {...register('online_url')} /></Field>
          <Field label="Short summary" className="sm:col-span-2"><Input maxLength={400} {...register('summary')} /></Field>
          <Field label="Description" className="sm:col-span-2"><Textarea rows={6} {...register('description')} /></Field>
          <Field label="Banner" className="sm:col-span-2"><ImageUpload value={banner} onChange={(u) => setValue('banner_url', u, { shouldDirty: true })} /></Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-6">
          <Toggle label="Date is proposed (not confirmed)" {...register('is_tentative')} />
        </div>
      </Card>

      <Card title="Registration">
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Mode">
            <Select {...register('registration_mode')}>
              <option value="internal">On this website</option>
              <option value="external">External link (e.g. GDG Event Platform)</option>
              <option value="none">No registration</option>
            </Select>
          </Field>
          {mode === 'external' && <Field label="Registration URL" className="sm:col-span-2"><Input type="url" placeholder="https://gdg.community.dev/…" {...register('registration_url')} /></Field>}
          {mode === 'internal' && <Field label="Capacity" hint="Leave empty for unlimited"><Input type="number" min={1} {...register('capacity')} /></Field>}
        </div>
        {mode !== 'none' && <div className="mt-4"><Toggle label="Registration open" {...register('registration_open')} /></div>}
      </Card>

      <Card title="Speakers & resources" actions={<><Btn variant="secondary" onClick={() => speakers.append({ name: '', title: '', url: '' })}><Plus className="w-4 h-4" /> Speaker</Btn><Btn variant="secondary" onClick={() => resources.append({ label: '', url: '' })}><Plus className="w-4 h-4" /> Link</Btn></>}>
        <div className="space-y-2">
          {speakers.fields.map((f, i) => (
            <div key={f.id} className="grid sm:grid-cols-[1fr_1fr_1fr_auto] gap-2">
              <Input placeholder="Speaker name" {...register(`speakers.${i}.name`)} />
              <Input placeholder="Title / org" {...register(`speakers.${i}.title`)} />
              <Input placeholder="https://profile" {...register(`speakers.${i}.url`)} />
              <Btn variant="danger" aria-label="Remove speaker" onClick={() => speakers.remove(i)}><Trash2 className="w-4 h-4" /></Btn>
            </div>
          ))}
          {resources.fields.map((f, i) => (
            <div key={f.id} className="grid sm:grid-cols-[1fr_2fr_auto] gap-2">
              <Input placeholder="Label (e.g. Slides)" {...register(`resources.${i}.label`)} />
              <Input placeholder="https://" {...register(`resources.${i}.url`)} />
              <Btn variant="danger" aria-label="Remove link" onClick={() => resources.remove(i)}><Trash2 className="w-4 h-4" /></Btn>
            </div>
          ))}
          <Field label="Recording URL"><Input type="url" placeholder="https://youtube.com/…" {...register('recording_url')} /></Field>
        </div>
      </Card>

      <Card title="Visibility">
        <div className="flex flex-wrap gap-6">
          <Toggle label="Published" {...register('is_published')} />
          <Toggle label="Archived (moves to Past)" {...register('is_archived')} />
        </div>
      </Card>

      <div className="flex items-center gap-3 sticky bottom-24 sm:bottom-28 z-10">
        <Btn type="submit" disabled={save.isPending} className="shadow-lg">{save.isPending ? 'Saving…' : ev ? 'Save event' : 'Create event'}</Btn>
        <ErrorText error={save.error} />
      </div>
    </form>
  )
}

export function AdminEvents() {
  const q = useQuery({ queryKey: ['admin-events'], queryFn: () => api.get<EventAdmin[]>('/admin/events') })
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const current = typeof editing === 'number' ? q.data?.find((e) => e.id === editing) : undefined
  const isAdmin = useAuth().user?.role === 'admin'
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [deleting, setDeleting] = useState<DeleteTarget[] | null>(null)
  const toggle = (id: number) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const all = q.data ?? []
  const dialog = deleting && (
    <DeleteDialog kind="events" targets={deleting} onClose={() => setDeleting(null)}
      onDeleted={() => { setDeleting(null); setSelected(new Set()); setEditing(null) }} />
  )

  if (editing !== null) {
    return (
      <div className="space-y-5">
        <Btn variant="ghost" onClick={() => setEditing(null)}>← All events</Btn>
        <h2 className="text-2xl font-bold text-ink">{current ? `Edit: ${current.title}` : 'New event'}</h2>
        <EventForm key={current?.id ?? 'new'} ev={current} onDone={(e) => setEditing(e.id)} />
        {current && <Gallery ev={current} />}
        {current && current.registration_mode === 'internal' && <Registrants ev={current} />}
        {current && isAdmin && (
          <Card title="Danger zone">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-2">Delete this event for good, with its registrations, Arena activities and the points earned from them.</p>
              <Btn variant="danger" onClick={() => setDeleting([{ id: current.id, title: current.title }])}><Trash2 className="w-4 h-4" /> Delete event</Btn>
            </div>
          </Card>
        )}
        {dialog}
      </div>
    )
  }
  return (
    <Card title="Events" actions={
      <div className="flex flex-wrap gap-2">
        {isAdmin && selected.size > 0 && (
          <Btn variant="danger" onClick={() => setDeleting(all.filter((x) => selected.has(x.id)).map((x) => ({ id: x.id, title: x.title })))}>
            <Trash2 className="w-4 h-4" /> Delete selected ({selected.size})
          </Btn>
        )}
        <Btn onClick={() => setEditing('new')}><Plus className="w-4 h-4" /> New event</Btn>
      </div>
    }>
      {dialog}
      {q.isLoading ? <Spinner /> : (
        <ul className="divide-y divide-line">
          {(q.data ?? []).map((e) => (
            <li key={e.id} className="py-3 flex flex-wrap items-center gap-3 justify-between">
              <div className="min-w-0 flex items-start gap-3">
                {isAdmin && <input type="checkbox" className="mt-1.5 w-4 h-4 accent-[#d93025] cursor-pointer" checked={selected.has(e.id)} onChange={() => toggle(e.id)} aria-label={`Select ${e.title}`} />}
                <div className="min-w-0">
                <button type="button" onClick={() => setEditing(e.id)} className="font-bold text-ink hover:underline text-left cursor-pointer">{e.title}</button>
                <p className="text-xs text-ink-3">{fmtDate(e.starts_at)} · {titleCase(e.category)} · {e.registered_count} registered</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {e.is_published ? <Pill tone="green">Published</Pill> : <Pill>Draft</Pill>}
                {e.is_tentative && <Pill tone="yellow">Proposed</Pill>}
                <Pill tone={e.status === 'ongoing' ? 'red' : e.status === 'upcoming' ? 'blue' : 'grey'}>{titleCase(e.status)}</Pill>
                {isAdmin && <Btn variant="ghost" aria-label={`Delete ${e.title}`} title="Delete" onClick={() => setDeleting([{ id: e.id, title: e.title }])}><Trash2 className="w-4 h-4 text-[#d93025]" /></Btn>}
              </div>
            </li>
          ))}
          {!q.data?.length && <p className="text-sm text-ink-3">No events yet.</p>}
        </ul>
      )}
    </Card>
  )
}
