import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useFieldArray, useForm, type Control, type UseFormRegister } from 'react-hook-form'
import { CheckCircle2, Plus, Trash2, Trophy } from 'lucide-react'
import { api } from '../../lib/api'
import type { ActivityAdmin, EventAdmin } from '../../lib/types'
import { fromLocalInput, toLocalInput } from '../../lib/format'
import { KIND_META } from '../../components/arena/ActivityCardView'
import { Spinner } from '../../components/ui/States'
import { useAuth } from '../../lib/auth'
import { DeleteDialog, type DeleteTarget } from './DeleteDialog'
import { Btn, Card, ErrorText, Field, Input, Pill, Select, Textarea, Toggle, useInvalidate } from './ui'

interface ActForm {
  slug: string
  title: string
  kind: 'quiz' | 'submission' | 'external'
  event_id: string
  summary: string
  instructions: string
  rules: string
  external_url: string
  starts_at: string
  ends_at: string
  is_active: boolean
  time_limit_minutes: string
  max_attempts: string
  max_points: string
  requires_registration: boolean
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100)

function toForm(a?: ActivityAdmin): ActForm {
  return {
    slug: a?.slug ?? '',
    title: a?.title ?? '',
    kind: a?.kind ?? 'quiz',
    event_id: a?.event_id ? String(a.event_id) : '',
    summary: a?.summary ?? '',
    instructions: a?.instructions ?? '',
    rules: (a?.rules ?? []).join('\n'),
    external_url: a?.external_url ?? '',
    starts_at: toLocalInput(a?.starts_at),
    ends_at: toLocalInput(a?.ends_at),
    is_active: a?.is_active ?? false,
    time_limit_minutes: a?.time_limit_seconds ? String(Math.round(a.time_limit_seconds / 60)) : '10',
    max_attempts: String(a?.max_attempts ?? 1),
    max_points: String(a?.max_points ?? 10),
    requires_registration: a?.requires_registration ?? false,
  }
}

function payload(v: ActForm) {
  return {
    slug: v.slug,
    title: v.title,
    kind: v.kind,
    event_id: v.event_id ? Number(v.event_id) : null,
    summary: v.summary,
    instructions: v.instructions,
    rules: v.rules.split('\n').map((r) => r.trim()).filter(Boolean),
    external_url: v.kind === 'external' && v.external_url.trim() ? v.external_url.trim() : null,
    starts_at: fromLocalInput(v.starts_at),
    ends_at: fromLocalInput(v.ends_at),
    is_active: v.is_active,
    time_limit_seconds: v.kind === 'quiz' && v.time_limit_minutes ? Math.round(Number(v.time_limit_minutes) * 60) : null,
    max_attempts: Number(v.max_attempts) || 1,
    max_points: Number(v.max_points) || 0,
    requires_registration: v.requires_registration,
  }
}

interface QForm {
  questions: Array<{ prompt: string; explanation: string; points: number; correct: string; options: Array<{ text: string }> }>
}

function OptionsEditor({ qi, control, register }: { qi: number; control: Control<QForm>; register: UseFormRegister<QForm> }) {
  const opts = useFieldArray({ control, name: `questions.${qi}.options` })
  return (
    <div className="space-y-1.5">
      {opts.fields.map((o, oi) => (
        <div key={o.id} className="flex items-center gap-2">
          <input type="radio" value={String(oi)} {...register(`questions.${qi}.correct`)} aria-label={`Option ${oi + 1} is correct`} className="w-4 h-4 accent-[#34a853]" />
          <Input placeholder={`Option ${oi + 1}`} {...register(`questions.${qi}.options.${oi}.text`, { required: true })} />
          {opts.fields.length > 2 && <Btn variant="ghost" aria-label="Remove option" onClick={() => opts.remove(oi)}><Trash2 className="w-4 h-4" /></Btn>}
        </div>
      ))}
      {opts.fields.length < 8 && <Btn variant="ghost" onClick={() => opts.append({ text: '' })}><Plus className="w-4 h-4" /> Option</Btn>}
    </div>
  )
}

function QuestionEditor({ a }: { a: ActivityAdmin }) {
  const inv = useInvalidate()
  const locked = a.submission_count > 0
  const { control, register, handleSubmit } = useForm<QForm>({
    defaultValues: {
      questions: a.questions.map((q) => ({
        prompt: q.prompt,
        explanation: q.explanation,
        points: q.points,
        correct: String(Math.max(0, q.options.findIndex((o) => o.is_correct))),
        options: q.options.map((o) => ({ text: o.text })),
      })),
    },
  })
  const qs = useFieldArray({ control, name: 'questions' })
  const save = useMutation({
    mutationFn: (v: QForm) =>
      api.put<ActivityAdmin>(
        `/admin/activities/${a.id}/questions`,
        v.questions.map((q) => ({
          prompt: q.prompt,
          explanation: q.explanation,
          points: Number(q.points) || 1,
          options: q.options.map((o, oi) => ({ text: o.text, is_correct: String(oi) === q.correct })),
        })),
      ),
    onSuccess: () => inv('admin-activities'),
  })
  return (
    <Card title={`Questions (${qs.fields.length})`} actions={!locked && <Btn variant="secondary" onClick={() => qs.append({ prompt: '', explanation: '', points: 1, correct: '0', options: [{ text: '' }, { text: '' }, { text: '' }, { text: '' }] })}><Plus className="w-4 h-4" /> Question</Btn>}>
      {locked && <p className="mb-3 text-sm text-[#b06000] dark:text-[#fdd663]">This quiz already has attempts, so its questions are locked to keep scores fair.</p>}
      <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <fieldset disabled={locked} className="space-y-4">
          {qs.fields.map((f, qi) => (
            <div key={f.id} className="rounded-2xl border border-line p-4 space-y-3">
              <div className="flex items-start gap-2">
                <span className="w-7 h-7 rounded-full bg-surface-2 text-xs font-black flex items-center justify-center shrink-0 mt-1">{qi + 1}</span>
                <Textarea rows={2} placeholder="Question" {...register(`questions.${qi}.prompt`, { required: true })} />
                <Input type="number" min={1} max={100} className="w-20" aria-label="Points" {...register(`questions.${qi}.points`)} />
                <Btn variant="danger" aria-label="Delete question" onClick={() => qs.remove(qi)}><Trash2 className="w-4 h-4" /></Btn>
              </div>
              <p className="text-xs text-ink-3">Select the radio next to the correct option.</p>
              <OptionsEditor qi={qi} control={control} register={register} />
              <Input placeholder="Explanation shown after the quiz closes (optional)" {...register(`questions.${qi}.explanation`)} />
            </div>
          ))}
        </fieldset>
        {!locked && <Btn type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save questions'}</Btn>}
        {save.isSuccess && <span className="ml-3 text-sm text-[#188038]">Saved.</span>}
        <ErrorText error={save.error} />
      </form>
    </Card>
  )
}

function ActivityForm({ a, events, onDone }: { a?: ActivityAdmin; events: EventAdmin[]; onDone: (x: ActivityAdmin) => void }) {
  const inv = useInvalidate()
  const { register, handleSubmit, watch, setValue, formState } = useForm<ActForm>({ defaultValues: toForm(a) })
  const kind = watch('kind')
  const save = useMutation({
    mutationFn: (v: ActForm) => (a ? api.put<ActivityAdmin>(`/admin/activities/${a.id}`, payload(v)) : api.post<ActivityAdmin>('/admin/activities', payload(v))),
    onSuccess: (x) => {
      inv('admin-activities', 'activities', 'activity', 'admin-overview')
      onDone(x)
    },
  })
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-5" noValidate>
      <Card title="Activity">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Title"><Input {...register('title', { required: true, onChange: (e) => !a && !formState.dirtyFields.slug && setValue('slug', slugify(e.target.value)) })} /></Field>
          <Field label="Slug"><Input {...register('slug', { required: true })} /></Field>
          <Field label="Type">
            <Select {...register('kind')} disabled={!!a && a.submission_count > 0}>
              <option value="quiz">Quiz — timed MCQ, scored automatically</option>
              <option value="submission">Challenge — text/link answer, scored by organisers</option>
              <option value="external">AI Playground — instructions + external link</option>
            </Select>
          </Field>
          <Field label="Event">
            <Select {...register('event_id')}>
              <option value="">Not tied to an event</option>
              {events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </Select>
          </Field>
          <Field label="Summary" className="sm:col-span-2"><Input maxLength={400} {...register('summary')} /></Field>
          <Field label="Instructions" className="sm:col-span-2"><Textarea rows={5} {...register('instructions')} /></Field>
          <Field label="Rules" hint="One per line" className="sm:col-span-2"><Textarea rows={3} {...register('rules')} /></Field>
          {kind === 'external' && (
            <Field label="Launch URL" hint="The exact https link organisers prepared (e.g. a shared ChatGPT conversation). Leave empty to share it later." className="sm:col-span-2">
              <Input type="url" placeholder="https://" {...register('external_url')} />
            </Field>
          )}
          <Field label="Opens (IST)" hint="Optional"><Input type="datetime-local" {...register('starts_at')} /></Field>
          <Field label="Closes (IST)" hint="Optional"><Input type="datetime-local" {...register('ends_at')} /></Field>
          {kind === 'quiz' && <Field label="Time limit (minutes)"><Input type="number" min={1} max={240} {...register('time_limit_minutes')} /></Field>}
          {kind !== 'external' && <Field label="Attempts allowed"><Input type="number" min={1} max={20} {...register('max_attempts')} /></Field>}
          {kind === 'submission' && <Field label="Maximum score"><Input type="number" min={0} max={1000} {...register('max_points')} /></Field>}
        </div>
        <div className="mt-4 flex flex-wrap gap-6">
          <Toggle label="Active (visible and open)" {...register('is_active')} />
          {kind !== 'external' && <Toggle label="Only registered participants" {...register('requires_registration')} />}
        </div>
      </Card>
      <div className="flex items-center gap-3">
        <Btn type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : a ? 'Save activity' : 'Create activity'}</Btn>
        <ErrorText error={save.error} />
      </div>
    </form>
  )
}

function Publish({ a }: { a: ActivityAdmin }) {
  const inv = useInvalidate()
  const pub = useMutation({
    mutationFn: () => api.post<{ awarded: number; already_awarded: number }>(`/admin/activities/${a.id}/publish-results`),
    onSuccess: () => inv('admin-activities', 'leaderboard', 'rankings', 'activity'),
  })
  if (a.kind === 'external') return null
  return (
    <Card title={<span className="flex items-center gap-2"><Trophy className="w-4 h-4 text-[#fbbc05]" /> Results</span>}>
      <p className="text-sm text-ink-2">
        {a.kind === 'quiz' ? 'Quiz points are awarded the moment each attempt is submitted. Publishing marks results as final, reveals rankings and grants podium badges.' : 'Points for challenges are awarded when you publish. Every submission must have a score first.'}
      </p>
      <p className="mt-2 text-sm text-ink-2">{a.submission_count} submissions · {a.pending_count} awaiting a score · {a.results_published ? 'Published' : 'Not published'}</p>
      <div className="mt-3 flex items-center gap-3">
        <Btn onClick={() => pub.mutate()} disabled={pub.isPending || a.pending_count > 0}>{a.results_published ? 'Re-publish (awards any new results)' : 'Publish results'}</Btn>
        {pub.data && <span className="text-sm text-[#188038] flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> {pub.data.awarded} awarded, {pub.data.already_awarded} already had points</span>}
      </div>
      <ErrorText error={pub.error} />
    </Card>
  )
}

export function AdminArena() {
  const acts = useQuery({ queryKey: ['admin-activities'], queryFn: () => api.get<ActivityAdmin[]>('/admin/activities') })
  const events = useQuery({ queryKey: ['admin-events'], queryFn: () => api.get<EventAdmin[]>('/admin/events') })
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const current = typeof editing === 'number' ? acts.data?.find((a) => a.id === editing) : undefined
  const isAdmin = useAuth().user?.role === 'admin'
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [deleting, setDeleting] = useState<DeleteTarget[] | null>(null)
  const toggle = (id: number) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const all = acts.data ?? []
  const dialog = deleting && (
    <DeleteDialog kind="activities" targets={deleting} onClose={() => setDeleting(null)}
      onDeleted={() => { setDeleting(null); setSelected(new Set()); setEditing(null) }} />
  )

  if (editing !== null) {
    return (
      <div className="space-y-5">
        <Btn variant="ghost" onClick={() => setEditing(null)}>← All activities</Btn>
        <h2 className="text-2xl font-bold text-ink">{current ? `Edit: ${current.title}` : 'New activity'}</h2>
        <ActivityForm key={current?.id ?? 'new'} a={current} events={events.data ?? []} onDone={(x) => setEditing(x.id)} />
        {current?.kind === 'quiz' && <QuestionEditor key={`q-${current.id}`} a={current} />}
        {current && <Publish a={current} />}
        {current && isAdmin && (
          <Card title="Danger zone">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-2">Delete this activity for good, with its questions, submissions and the points earned from it.</p>
              <Btn variant="danger" onClick={() => setDeleting([{ id: current.id, title: current.title }])}><Trash2 className="w-4 h-4" /> Delete activity</Btn>
            </div>
          </Card>
        )}
        {dialog}
      </div>
    )
  }
  const ev = (id: number | null) => events.data?.find((e) => e.id === id)?.title
  return (
    <Card title="Arena activities" actions={
      <div className="flex flex-wrap gap-2">
        {isAdmin && selected.size > 0 && (
          <Btn variant="danger" onClick={() => setDeleting(all.filter((x) => selected.has(x.id)).map((x) => ({ id: x.id, title: x.title })))}>
            <Trash2 className="w-4 h-4" /> Delete selected ({selected.size})
          </Btn>
        )}
        <Btn onClick={() => setEditing('new')}><Plus className="w-4 h-4" /> New activity</Btn>
      </div>
    }>
      {dialog}
      {acts.isLoading ? <Spinner /> : (
        <ul className="divide-y divide-line">
          {(acts.data ?? []).map((a) => (
            <li key={a.id} className="py-3 flex flex-wrap items-center gap-3 justify-between">
              <div className="min-w-0 flex items-start gap-3">
                {isAdmin && <input type="checkbox" className="mt-1.5 w-4 h-4 accent-[#d93025] cursor-pointer" checked={selected.has(a.id)} onChange={() => toggle(a.id)} aria-label={`Select ${a.title}`} />}
                <div className="min-w-0">
                <button type="button" onClick={() => setEditing(a.id)} className="font-bold text-ink hover:underline text-left cursor-pointer">{a.title}</button>
                <p className="text-xs text-ink-3">{KIND_META[a.kind].label}{ev(a.event_id) ? ` · ${ev(a.event_id)}` : ''}{a.kind === 'quiz' ? ` · ${a.questions.length} questions` : ''} · {a.submission_count} submissions</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Pill tone={a.state === 'live' ? 'red' : a.state === 'scheduled' ? 'blue' : 'grey'}>{a.state}</Pill>
                {a.pending_count > 0 && <Pill tone="yellow">{a.pending_count} to score</Pill>}
                {a.results_published && <Pill tone="green">Results published</Pill>}
                {isAdmin && <Btn variant="ghost" aria-label={`Delete ${a.title}`} title="Delete" onClick={() => setDeleting([{ id: a.id, title: a.title }])}><Trash2 className="w-4 h-4 text-[#d93025]" /></Btn>}
              </div>
            </li>
          ))}
          {!acts.data?.length && <p className="text-sm text-ink-3">No activities yet.</p>}
        </ul>
      )}
    </Card>
  )
}
