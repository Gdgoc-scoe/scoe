import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import type { SiteSettings } from '../../lib/types'
import { Spinner } from '../../components/ui/States'
import { Btn, Card, ErrorText, Field, Input, Select, Textarea, Toggle, useInvalidate } from './ui'
import { cn } from '../../lib/cn'

type FieldDef =
  | { name: string; label: string; type: 'text' | 'url' | 'number' | 'textarea'; required?: boolean; hint?: string }
  | { name: string; label: string; type: 'select'; options: Array<[string, string]> }
  | { name: string; label: string; type: 'bool' }

interface Section {
  key: string
  title: string
  path: string
  fields: FieldDef[]
  defaults: Record<string, unknown>
  summary: (row: Record<string, unknown>) => string
  readOnlyCreate?: boolean
}

const PLATFORMS: Array<[string, string]> = ['whatsapp', 'discord', 'instagram', 'linkedin', 'github', 'x', 'youtube', 'email'].map((p) => [p, p[0]!.toUpperCase() + p.slice(1)])

const SECTIONS: Section[] = [
  {
    key: 'stats',
    title: 'Homepage statistics',
    path: '/admin/stats',
    fields: [
      { name: 'value', label: 'Value', type: 'text', required: true, hint: 'Only verified figures, e.g. "12" or "100%"' },
      { name: 'label', label: 'Label', type: 'text', required: true },
      { name: 'sort', label: 'Order', type: 'number' },
      { name: 'is_active', label: 'Show on homepage', type: 'bool' },
    ],
    defaults: { value: '', label: '', sort: 0, is_active: true },
    summary: (r) => `${r.value} ${r.label}${r.is_active ? '' : ' (hidden)'}`,
  },
  {
    key: 'announcements',
    title: 'Announcements',
    path: '/admin/announcements',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, hint: 'The newest active one shows under the hero buttons' },
      { name: 'body', label: 'Details', type: 'textarea' },
      { name: 'link_url', label: 'Link', type: 'url' },
      { name: 'link_label', label: 'Link label', type: 'text' },
      { name: 'is_active', label: 'Active', type: 'bool' },
    ],
    defaults: { title: '', body: '', link_url: '', link_label: '', is_active: true },
    summary: (r) => `${r.title}${r.is_active ? '' : ' (inactive)'}`,
  },
  {
    key: 'social-links',
    title: 'Social links',
    path: '/admin/social-links',
    fields: [
      { name: 'platform', label: 'Platform', type: 'select', options: PLATFORMS },
      { name: 'handle', label: 'Handle', type: 'text', required: true },
      { name: 'url', label: 'URL', type: 'url', required: true },
      { name: 'description', label: 'Card text', type: 'text' },
      { name: 'sort', label: 'Order', type: 'number' },
    ],
    defaults: { platform: 'instagram', handle: '', url: '', description: '', sort: 0 },
    summary: (r) => `${r.platform} · ${r.handle}`,
  },
  {
    key: 'resources',
    title: 'Resources & publications',
    path: '/admin/resources',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'kind', label: 'Type', type: 'select', options: [['learning', 'Learning'], ['documentation', 'Documentation'], ['project', 'Project showcase'], ['publication', 'Publication']] },
      { name: 'provider', label: 'Provider / author', type: 'text' },
      { name: 'url', label: 'URL', type: 'url', required: true },
      { name: 'level', label: 'Level', type: 'text' },
      { name: 'tags', label: 'Tags', type: 'text', hint: 'Comma separated' },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'sort', label: 'Order', type: 'number' },
      { name: 'is_published', label: 'Published', type: 'bool' },
    ],
    defaults: { title: '', kind: 'learning', provider: '', url: '', level: '', tags: '', description: '', sort: 0, is_published: true },
    summary: (r) => `${r.title} · ${r.kind}${r.is_published ? '' : ' (draft)'}`,
  },
  {
    key: 'achievements',
    title: 'Achievements',
    path: '/admin/achievements',
    fields: [
      { name: 'code', label: 'Code', type: 'text', required: true, hint: 'lowercase-with-hyphens' },
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'text' },
      { name: 'icon', label: 'Icon', type: 'select', options: ['award', 'trophy', 'medal', 'star', 'rocket', 'mic', 'zap', 'sparkles', 'target', 'compass', 'footprints'].map((i) => [i, i]) },
      { name: 'color', label: 'Colour', type: 'text', hint: '#4285f4' },
    ],
    defaults: { code: '', name: '', description: '', icon: 'award', color: '#4285f4' },
    summary: (r) => `${r.name}${r.is_automatic ? ' (automatic)' : ''}`,
    readOnlyCreate: true,
  },
]

function clean(fields: FieldDef[], v: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const f of fields) {
    const val = v[f.name]
    if (f.type === 'number') out[f.name] = Number(val) || 0
    else if (f.type === 'bool') out[f.name] = !!val
    else if (f.type === 'url') out[f.name] = (val as string)?.trim() || null
    else out[f.name] = val
  }
  return out
}

function RowForm({ s, row, onDone }: { s: Section; row?: Record<string, unknown>; onDone: () => void }) {
  const inv = useInvalidate()
  const [v, setV] = useState<Record<string, unknown>>(() => ({ ...s.defaults, ...(row ?? {}), ...Object.fromEntries(Object.entries(row ?? {}).map(([k, x]) => [k, x ?? ''])) }))
  const save = useMutation({
    mutationFn: () => (row ? api.put(`${s.path}/${row.id}`, clean(s.fields, v)) : api.post(s.path, clean(s.fields, v))),
    onSuccess: () => {
      inv(`admin-${s.key}`, 'home', 'site', 'resources')
      onDone()
    },
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="rounded-2xl border border-line bg-surface-2 p-4 grid sm:grid-cols-2 gap-3">
      {s.fields.map((f) => (
        <div key={f.name} className={cn(f.type === 'textarea' && 'sm:col-span-2')}>
          {f.type === 'bool' ? (
            <div className="pt-6"><Toggle label={f.label} checked={!!v[f.name]} onChange={(e) => setV({ ...v, [f.name]: e.target.checked })} /></div>
          ) : (
            <Field label={f.label} hint={'hint' in f ? f.hint : undefined}>
              {f.type === 'select' ? (
                <Select value={String(v[f.name] ?? '')} onChange={(e) => setV({ ...v, [f.name]: e.target.value })}>
                  {f.options.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
                </Select>
              ) : f.type === 'textarea' ? (
                <Textarea value={String(v[f.name] ?? '')} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
              ) : (
                <Input type={f.type} required={f.required} value={String(v[f.name] ?? '')} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
              )}
            </Field>
          )}
        </div>
      ))}
      <div className="sm:col-span-2 flex items-center gap-2">
        <Btn type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</Btn>
        <Btn variant="ghost" onClick={onDone}>Cancel</Btn>
        <ErrorText error={save.error} />
      </div>
    </form>
  )
}

function CrudSection({ s }: { s: Section }) {
  const inv = useInvalidate()
  const q = useQuery({ queryKey: [`admin-${s.key}`], queryFn: () => api.get<Array<Record<string, unknown>>>(s.path) })
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const del = useMutation({ mutationFn: (id: number) => api.del(`${s.path}/${id}`), onSuccess: () => inv(`admin-${s.key}`, 'home', 'site', 'resources') })
  return (
    <Card title={s.title} actions={editing === null && <Btn variant="secondary" onClick={() => setEditing('new')}><Plus className="w-4 h-4" /> Add</Btn>}>
      {editing === 'new' && <div className="mb-4"><RowForm s={s} onDone={() => setEditing(null)} /></div>}
      {q.isLoading ? <Spinner /> : (
        <ul className="divide-y divide-line">
          {(q.data ?? []).map((row) => (
            <li key={String(row.id)} className="py-2.5">
              {editing === row.id ? (
                <RowForm s={s} row={row} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-ink truncate">{s.summary(row)}</span>
                  {!(s.readOnlyCreate) && (
                    <span className="flex gap-1 shrink-0">
                      <Btn variant="ghost" aria-label="Edit" onClick={() => setEditing(row.id as number)}><Pencil className="w-4 h-4" /></Btn>
                      <Btn variant="ghost" aria-label="Delete" onClick={() => confirm('Delete this item?') && del.mutate(row.id as number)}><Trash2 className="w-4 h-4" /></Btn>
                    </span>
                  )}
                </div>
              )}
            </li>
          ))}
          {!q.data?.length && <p className="text-sm text-ink-3">Nothing yet.</p>}
        </ul>
      )}
      <ErrorText error={del.error} />
    </Card>
  )
}

function SettingsCard() {
  const { user } = useAuth()
  const inv = useInvalidate()
  const q = useQuery({ queryKey: ['admin-settings'], queryFn: () => api.get<SiteSettings>('/admin/settings') })
  const [v, setV] = useState<SiteSettings | null>(null)
  const cur = v ?? q.data
  const save = useMutation({ mutationFn: () => api.put('/admin/settings', cur!), onSuccess: () => inv('site', 'home', 'admin-settings') })
  if (!cur) return <Spinner />
  const admin = user?.role === 'admin'
  return (
    <Card title="Site settings">
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Contact email" hint="Shown in the footer and legal pages"><Input type="email" disabled={!admin} value={cur.contact_email} onChange={(e) => setV({ ...cur, contact_email: e.target.value })} /></Field>
        <Field label="Campus line"><Input disabled={!admin} value={cur.campus} onChange={(e) => setV({ ...cur, campus: e.target.value })} /></Field>
      </div>
      {admin ? (
        <div className="mt-3 flex items-center gap-2"><Btn onClick={() => save.mutate()} disabled={save.isPending}>Save</Btn>{save.isSuccess && <span className="text-sm text-[#188038]">Saved.</span>}<ErrorText error={save.error} /></div>
      ) : (
        <p className="mt-3 text-xs text-ink-3">Only administrators can change site settings.</p>
      )}
    </Card>
  )
}

export function AdminContent() {
  const [tab, setTab] = useState(SECTIONS[0]!.key)
  const s = SECTIONS.find((x) => x.key === tab)
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {[...SECTIONS.map((x) => [x.key, x.title]), ['settings', 'Settings']].map(([k, t]) => (
          <button key={k} type="button" onClick={() => setTab(k!)} className={cn('px-3.5 py-1.5 rounded-full border text-[13px] font-semibold cursor-pointer', tab === k ? 'bg-neutral-900 border-neutral-900 text-white dark:bg-white dark:border-white dark:text-black' : 'border-line text-ink-2 hover:text-ink')}>{t}</button>
        ))}
      </div>
      {s ? <CrudSection key={s.key} s={s} /> : <SettingsCard />}
      {tab === 'achievements' && <AchievementCreate />}
    </div>
  )
}

function AchievementCreate() {
  const s = SECTIONS.find((x) => x.key === 'achievements')!
  const [open, setOpen] = useState(false)
  return (
    <Card title="New achievement" actions={!open && <Btn variant="secondary" onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Create</Btn>}>
      {open ? <RowForm s={s} onDone={() => setOpen(false)} /> : <p className="text-sm text-ink-3">Manual achievements are awarded to people from the Participants tab. Automatic ones (First Steps, Perfect Score, Event Explorer, Podium) are granted by the server.</p>}
    </Card>
  )
}
