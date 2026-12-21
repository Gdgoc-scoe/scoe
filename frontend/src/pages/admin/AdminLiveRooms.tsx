import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, Download, Plus, Radio, Trash2, Users } from 'lucide-react'
import { API_URL, api, errorMessage, mediaUrl } from '../../lib/api'
import type {
  LiveRoomAdmin,
  LiveRoomConfig,
  LiveRoundConfig,
  LiveRoundKey,
  LiveSubmissionAdmin,
  RoomPhase,
  RoomSubphase,
} from '../../lib/types'
import { Card, Field, ImageUpload, Input, Textarea, Toggle, inputCls } from './ui'
import { cn } from '../../lib/cn'

const PHASES: { id: RoomPhase; label: string }[] = [
  { id: 'waiting', label: 'Lobby' },
  { id: 'image_creation_1', label: 'Image · R1' },
  { id: 'image_creation_2', label: 'Image · R2' },
  { id: 'masterclass', label: 'Masterclass' },
  { id: 'murder_mystery', label: 'Murder mystery' },
  { id: 'code_fix', label: 'Code fix' },
  { id: 'finished', label: 'Finished' },
]
const IMAGE_SUBS: RoomSubphase[] = ['idle', 'reveal', 'writing', 'results']
const SIMPLE_SUBS: RoomSubphase[] = ['idle', 'writing'] // murder mystery + code fix: idle → play only
const PLAYABLE: LiveRoundKey[] = ['image_creation_1', 'image_creation_2', 'murder_mystery', 'code_fix']
const SIMPLE_PLAY: LiveRoundKey[] = ['murder_mystery', 'code_fix']
const IMAGE_PLAY: LiveRoundKey[] = ['image_creation_1', 'image_creation_2']

const emptyRound = (title: string, instructions: string): LiveRoundConfig => ({
  title,
  instructions,
  view_seconds: 20,
  write_seconds: 180,
  max_points: 100,
  reference_image_url: '',
  reveal_image_url: '',
  chatgpt_url: '',
  answer_template: '',
  scoring_keywords: [],
})

const defaultConfig = (): LiveRoomConfig => ({
  image_creation_1: emptyRound(
    'Image Creation — Round 1',
    'Memorize the reference, recreate it in ChatGPT, then upload your result image.',
  ),
  image_creation_2: emptyRound(
    'Image Creation — Round 2',
    'New reference — memorize it, recreate in ChatGPT, then upload your result.',
  ),
  masterclass: {
    title: 'Masterclass',
    headline: 'Mentor session in progress',
    body: 'Hang tight while the hosts teach. The next challenge unlocks when they advance the room.',
    tips: ['Be specific: subject, style, constraints', 'Iterate — change one thing at a time', 'Ask ChatGPT to explain its choices'],
  },
    murder_mystery: {
    ...emptyRound(
      'Murder Mystery',
      'Open ChatGPT, solve the case, then paste your structured answer block (include ROOM + PLAYER).',
    ),
    write_seconds: 300, // 5 minutes
    answer_template:
      'ROOM: <room-code>\nPLAYER: <your-username>\nCULPRIT:\nWEAPON:\nLOCATION:\nMOTIVE:\nKEY_CLUE:\n',
  },
  code_fix: {
    ...emptyRound(
      'Code Fix',
      'Open ChatGPT, fix the broken code there, then upload your corrected code file.',
    ),
    write_seconds: 300,
  },
})

function mergeConfig(raw?: Partial<LiveRoomConfig> | null): LiveRoomConfig {
  const d = defaultConfig()
  return {
    image_creation_1: { ...d.image_creation_1, ...(raw?.image_creation_1 || {}) },
    image_creation_2: { ...d.image_creation_2, ...(raw?.image_creation_2 || {}) },
    masterclass: {
      ...d.masterclass,
      ...(raw?.masterclass || {}),
      tips: raw?.masterclass?.tips?.length ? raw.masterclass.tips : d.masterclass.tips,
    },
    murder_mystery: { ...d.murder_mystery, ...(raw?.murder_mystery || {}) },
    code_fix: { ...d.code_fix, ...(raw?.code_fix || {}) },
  }
}

export function AdminLiveRooms() {
  const qc = useQueryClient()
  const rooms = useQuery({
    queryKey: ['admin-live-rooms'],
    queryFn: () => api.get<LiveRoomAdmin[]>('/admin/live/rooms'),
    refetchInterval: 4000,
  })
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const selected = useMemo(
    () => rooms.data?.find((r) => r.id === selectedId) ?? rooms.data?.[0] ?? null,
    [rooms.data, selectedId],
  )

  const create = useMutation({
    mutationFn: () => api.post<LiveRoomAdmin>('/admin/live/rooms', { title: 'Prompt Wars Live', config: defaultConfig() }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['admin-live-rooms'] })
      setSelectedId(r.id)
    },
  })

  const activateTests = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error('Select a room first')
      return api.post<{ room_code: string; joined: Array<{ slot: number; name: string }>; hint: string }>(
        `/admin/live/rooms/${selected.id}/activate-test-users`,
      )
    },
    onSuccess: (r) => {
      sessionStorage.setItem('gdg-test-room-code', r.room_code)
      qc.invalidateQueries({ queryKey: ['admin-live-rooms'] })
    },
  })

  const deleteRoom = useMutation({
    mutationFn: (roomId: number) => api.del(`/admin/live/rooms/${roomId}`),
    onSuccess: (_data, roomId) => {
      if (selectedId === roomId) setSelectedId(null)
      qc.invalidateQueries({ queryKey: ['admin-live-rooms'] })
    },
  })

  const deleteRoomConfirm = (r: LiveRoomAdmin) => {
    if (!window.confirm(`Delete room ${r.code} (“${r.title}”)? All members and uploads for this room will be removed.`)) {
      return
    }
    deleteRoom.mutate(r.id)
  }

  const selectAndCopy = async (r: LiveRoomAdmin) => {
    setSelectedId(r.id)
    try {
      await navigator.clipboard.writeText(r.code)
      setCopiedId(r.id)
      window.setTimeout(() => setCopiedId((id) => (id === r.id ? null : id)), 1600)
    } catch {
      /* clipboard may be blocked; selection still works */
    }
  }

  return (
    <div className="space-y-5">
      <Card
        title="Live Arena rooms"
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => activateTests.mutate()}
              disabled={activateTests.isPending || !selected}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-line text-sm font-bold text-ink disabled:opacity-60"
              title="Create 5 Indian-named test players and join them into the selected room"
            >
              <Users className="w-4 h-4" />
              {activateTests.isPending ? 'Activating…' : 'Activate test users & join room'}
            </button>
            <button
              type="button"
              onClick={() => create.mutate()}
              disabled={create.isPending}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-accent text-white text-sm font-bold disabled:opacity-60"
            >
              <Plus className="w-4 h-4" /> New room
            </button>
          </div>
        }
      >
        <p className="text-sm text-ink-2 mb-4">
          Flow: Image Creation (2 rounds) → Masterclass hold screen → Murder Mystery → Code Fix. Players join at{' '}
          <code className="text-xs bg-surface-2 px-1.5 py-0.5 rounded">/arena</code>.
        </p>
        {create.isError && <p className="text-sm text-[#d93025] mb-3">{errorMessage(create.error)}</p>}
        {activateTests.isError && <p className="text-sm text-[#d93025] mb-3">{errorMessage(activateTests.error)}</p>}
        {activateTests.isSuccess && activateTests.data && (
          <p className="text-sm text-[#188038] mb-3">
            Joined {activateTests.data.joined.length} test players into room <b>{activateTests.data.room_code}</b>. Open /1 … /5 in other tabs.
          </p>
        )}
        {rooms.isLoading && <p className="text-sm text-ink-3">Loading rooms…</p>}
        {!rooms.isLoading && (rooms.data?.length ?? 0) === 0 && (
          <p className="text-sm text-ink-3">No rooms yet. Create one to get a join code.</p>
        )}
        {deleteRoom.isError && <p className="text-sm text-[#d93025] mb-3">{errorMessage(deleteRoom.error)}</p>}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {(rooms.data ?? []).map((r) => (
            <div
              key={r.id}
              className={cn(
                'relative rounded-2xl border transition',
                selected?.id === r.id ? 'border-accent bg-accent-soft' : 'border-line hover:border-line-strong',
              )}
            >
              <button type="button" title="Select room and copy code" onClick={() => void selectAndCopy(r)} className="w-full text-left p-4 pr-12">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-lg font-bold tracking-widest text-ink">
                    {r.code}
                    <Copy className="w-3.5 h-3.5 text-ink-3" aria-hidden />
                  </span>
                  <span
                    className={cn(
                      'text-[11px] font-bold uppercase',
                      copiedId === r.id ? 'text-accent' : r.is_open ? 'text-[#188038]' : 'text-ink-3',
                    )}
                  >
                    {copiedId === r.id ? 'copied' : r.is_open ? 'open' : 'locked'}
                  </span>
                </div>
                <div className="mt-1 text-sm font-semibold text-ink">{r.title}</div>
                <div className="mt-2 text-xs text-ink-3">
                  {r.phase}/{r.subphase} · {r.member_count} players
                </div>
              </button>
              <button
                type="button"
                title="Delete room"
                aria-label={`Delete room ${r.code}`}
                disabled={deleteRoom.isPending}
                onClick={() => deleteRoomConfirm(r)}
                className="absolute top-3 right-3 p-1.5 rounded-full text-[#d93025] hover:bg-[#fce8e6] dark:hover:bg-[#4a1f1c] disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </Card>

      {selected && (
        <RoomConsole
          room={selected}
          onChanged={() => qc.invalidateQueries({ queryKey: ['admin-live-rooms'] })}
          onDeleted={() => {
            setSelectedId(null)
            qc.invalidateQueries({ queryKey: ['admin-live-rooms'] })
          }}
        />
      )}
    </div>
  )
}

function ChallengeEditor({
  label,
  value,
  onChange,
  showAnswerTemplate,
  showKeywords,
  showReferenceImage,
  showRevealTimer,
}: {
  label: string
  value: LiveRoundConfig
  onChange: (next: LiveRoundConfig) => void
  showAnswerTemplate?: boolean
  showKeywords?: boolean
  showReferenceImage?: boolean
  showRevealTimer?: boolean
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-line p-4">
      <h3 className="text-sm font-bold text-ink">{label}</h3>
      <Field label="Title">
        <Input value={value.title} onChange={(e) => onChange({ ...value, title: e.target.value })} />
      </Field>
      <Field label="Instructions">
        <Textarea value={value.instructions} onChange={(e) => onChange({ ...value, instructions: e.target.value })} />
      </Field>
      {showReferenceImage && (
        <Field label="Reference image" hint="Upload a PNG or JPG — shown during reveal.">
          <ImageUpload
            folder="live"
            value={value.reference_image_url}
            onChange={(url) => onChange({ ...value, reference_image_url: url })}
            label="Upload image"
          />
        </Field>
      )}
      <Field label="ChatGPT conversation URL" hint="Primary play button for this round.">
        <Input
          value={value.chatgpt_url ?? ''}
          onChange={(e) => onChange({ ...value, chatgpt_url: e.target.value })}
          placeholder="https://chatgpt.com/…"
        />
      </Field>
      {showAnswerTemplate && (
        <Field label="Answer template" hint="Shown as placeholder. Use ROOM + PLAYER lines for anti-copy.">
          <Textarea
            value={value.answer_template ?? ''}
            onChange={(e) => onChange({ ...value, answer_template: e.target.value })}
            rows={7}
          />
        </Field>
      )}
      {showKeywords && (
        <Field label="Scoring keywords" hint="Admin-only. Comma-separated; auto-score from pasted answers when set.">
          <Input
            value={(value.scoring_keywords ?? []).join(', ')}
            onChange={(e) =>
              onChange({
                ...value,
                scoring_keywords: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder="culprit name, weapon, location…"
          />
        </Field>
      )}
      <div className={cn('grid gap-2', showRevealTimer ? 'grid-cols-3' : 'grid-cols-2')}>
        {showRevealTimer && (
          <Field label="Reveal sec">
            <Input
              type="number"
              value={value.view_seconds}
              onChange={(e) => onChange({ ...value, view_seconds: Number(e.target.value) })}
            />
          </Field>
        )}
        <Field label="Play sec">
          <Input
            type="number"
            value={value.write_seconds}
            onChange={(e) => onChange({ ...value, write_seconds: Number(e.target.value) })}
          />
        </Field>
        <Field label="Max pts">
          <Input
            type="number"
            value={value.max_points}
            onChange={(e) => onChange({ ...value, max_points: Number(e.target.value) })}
          />
        </Field>
      </div>
    </div>
  )
}

function RoomConsole({
  room,
  onChanged,
  onDeleted,
}: {
  room: LiveRoomAdmin
  onChanged: () => void
  onDeleted: () => void
}) {
  const qc = useQueryClient()
  const [title, setTitle] = useState(room.title)
  const [cfg, setCfg] = useState<LiveRoomConfig>(() => mergeConfig(room.full_config))

  useEffect(() => {
    setTitle(room.title)
    setCfg(mergeConfig(room.full_config))
  }, [room.id, room.title, room.full_config])

  const save = useMutation({
    mutationFn: () => api.patch<LiveRoomAdmin>(`/admin/live/rooms/${room.id}`, { title, config: cfg, is_open: room.is_open }),
    onSuccess: onChanged,
  })

  const toggleOpen = useMutation({
    mutationFn: (is_open: boolean) => api.patch<LiveRoomAdmin>(`/admin/live/rooms/${room.id}`, { is_open }),
    onSuccess: onChanged,
  })

  const setPhase = useMutation({
    mutationFn: (body: { phase: RoomPhase; subphase: RoomSubphase }) =>
      api.post<LiveRoomAdmin>(`/admin/live/rooms/${room.id}/phase`, body),
    onSuccess: onChanged,
  })

  const del = useMutation({
    mutationFn: () => api.del(`/admin/live/rooms/${room.id}`),
    onSuccess: () => onDeleted(),
  })

  const confirmDelete = () => {
    if (
      !window.confirm(
        `Delete room ${room.code} (“${room.title}”)? This removes all members and submissions. This cannot be undone.`,
      )
    ) {
      return
    }
    del.mutate()
  }

  const filterRound = PLAYABLE.includes(room.phase as LiveRoundKey) ? (room.phase as LiveRoundKey) : undefined

  const subs = useQuery({
    queryKey: ['admin-live-subs', room.id, filterRound ?? 'all'],
    queryFn: () =>
      api.get<LiveSubmissionAdmin[]>(
        `/admin/live/rooms/${room.id}/submissions${filterRound ? `?round_key=${filterRound}` : ''}`,
      ),
    refetchInterval: 3000,
  })

  const score = useMutation({
    mutationFn: (p: { user_id: string; round_key: LiveRoundKey; score: number }) =>
      api.post(`/admin/live/rooms/${room.id}/score`, p),
    onSuccess: () => {
      onChanged()
      qc.invalidateQueries({ queryKey: ['admin-live-subs', room.id] })
    },
  })

  const copyCode = () => navigator.clipboard?.writeText(room.code)
  const isImagePhase = IMAGE_PLAY.includes(room.phase as LiveRoundKey)
  const isSimplePhase = SIMPLE_PLAY.includes(room.phase as LiveRoundKey)
  const subButtons = isImagePhase ? IMAGE_SUBS : isSimplePhase ? SIMPLE_SUBS : []

  return (
    <div className="space-y-5">
      <Card
        title={`Control · ${room.code}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copyCode} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-line text-xs font-bold">
              <Copy className="w-3.5 h-3.5" /> Copy code
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={del.isPending}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#fce8e6] text-[#d93025] text-xs font-bold disabled:opacity-60"
            >
              <Trash2 className="w-3.5 h-3.5" /> {del.isPending ? 'Deleting…' : 'Delete room'}
            </button>
          </div>
        }
      >
        {del.isError && <p className="text-sm text-[#d93025] mb-3">{errorMessage(del.error)}</p>}
        <div className="flex flex-wrap items-center gap-4 mb-5">
          <Toggle label="Accept new joins" checked={room.is_open} onChange={(e) => toggleOpen.mutate(e.target.checked)} />
          <span className="inline-flex items-center gap-1.5 text-sm text-ink-2">
            <Radio className="w-4 h-4 text-[#ea4335]" /> {room.member_count} in room · {room.phase}/{room.subphase}
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 mb-4">
          {PHASES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              disabled={setPhase.isPending}
              onClick={() => setPhase.mutate({ phase: id, subphase: 'idle' })}
              className={cn(
                'rounded-xl border px-3 py-2 text-left text-sm font-bold',
                room.phase === id ? 'border-accent bg-accent-soft text-accent' : 'border-line text-ink-2 hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {subButtons.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {subButtons.map((sub) => (
              <button
                key={sub}
                type="button"
                disabled={setPhase.isPending}
                onClick={() => setPhase.mutate({ phase: room.phase, subphase: sub })}
                className={cn(
                  'px-3 py-1.5 rounded-full border text-xs font-bold uppercase',
                  room.subphase === sub
                    ? 'bg-black text-white dark:bg-white dark:text-black border-transparent'
                    : 'border-line text-ink-2',
                )}
              >
                {sub === 'writing' ? 'play' : sub}
              </button>
            ))}
          </div>
        )}
        {setPhase.isError && <p className="text-sm text-[#d93025] mt-2">{errorMessage(setPhase.error)}</p>}
      </Card>

      <Card title="Event configuration">
        <p className="text-sm text-ink-2 mb-4">
          Upload reference/clue images as files. Players open your ChatGPT link, then submit proof back here.
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          <ChallengeEditor
            label="Image Creation — Round 1"
            value={cfg.image_creation_1}
            onChange={(image_creation_1) => setCfg({ ...cfg, image_creation_1 })}
            showReferenceImage
            showRevealTimer
          />
          <ChallengeEditor
            label="Image Creation — Round 2"
            value={cfg.image_creation_2}
            onChange={(image_creation_2) => setCfg({ ...cfg, image_creation_2 })}
            showReferenceImage
            showRevealTimer
          />
          <div className="space-y-3 rounded-2xl border border-line p-4">
            <h3 className="text-sm font-bold text-ink">Masterclass (hold screen)</h3>
            <Field label="Title">
              <Input
                value={cfg.masterclass.title}
                onChange={(e) => setCfg({ ...cfg, masterclass: { ...cfg.masterclass, title: e.target.value } })}
              />
            </Field>
            <Field label="Headline">
              <Input
                value={cfg.masterclass.headline}
                onChange={(e) => setCfg({ ...cfg, masterclass: { ...cfg.masterclass, headline: e.target.value } })}
              />
            </Field>
            <Field label="Body">
              <Textarea
                value={cfg.masterclass.body}
                onChange={(e) => setCfg({ ...cfg, masterclass: { ...cfg.masterclass, body: e.target.value } })}
              />
            </Field>
            <Field label="Rotating tips" hint="One tip per line.">
              <Textarea
                value={(cfg.masterclass.tips ?? []).join('\n')}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    masterclass: {
                      ...cfg.masterclass,
                      tips: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    },
                  })
                }
                rows={4}
              />
            </Field>
          </div>
          <ChallengeEditor
            label="Murder Mystery (idle → play, 5 min default)"
            value={cfg.murder_mystery}
            onChange={(murder_mystery) => setCfg({ ...cfg, murder_mystery })}
            showAnswerTemplate
            showKeywords
          />
          <ChallengeEditor
            label="Code Fix (idle → play — upload corrected code)"
            value={cfg.code_fix}
            onChange={(code_fix) => setCfg({ ...cfg, code_fix })}
          />
        </div>

        <Field label="Room title" className="mt-5 max-w-md">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        {save.isError && <p className="text-sm text-[#d93025] mt-2">{errorMessage(save.error)}</p>}
        <button
          type="button"
          onClick={() => save.mutate()}
          disabled={save.isPending}
          className="mt-4 px-5 py-2.5 rounded-full bg-black text-white dark:bg-white dark:text-black text-sm font-bold disabled:opacity-60"
        >
          {save.isPending ? 'Saving…' : 'Save configuration'}
        </button>
      </Card>

      <Card
        title="Uploaded artifacts"
        actions={
          <div className="flex flex-wrap gap-2">
            <DownloadZipButton roomId={room.id} roundKey="image_creation_1" label="ZIP Image R1" />
            <DownloadZipButton roomId={room.id} roundKey="image_creation_2" label="ZIP Image R2" />
            <DownloadZipButton roomId={room.id} roundKey="murder_mystery" label="ZIP Mystery" />
            <DownloadZipButton roomId={room.id} roundKey="code_fix" label="ZIP Code fix" />
            <DownloadZipButton roomId={room.id} label="ZIP all events" />
          </div>
        }
      >
        <p className="text-sm text-ink-2 mb-3">
          ZIPs use <code className="text-xs bg-surface-2 px-1 rounded">{'{room}/{event}/{round}/{player}/'}</code> plus{' '}
          <code className="text-xs bg-surface-2 px-1 rounded">manifest.json</code> for offline scoring.
        </p>
        {(subs.data ?? []).length === 0 && <p className="text-sm text-ink-3">No uploads for the current filter yet.</p>}
        <ul className="space-y-3">
          {(subs.data ?? []).map((s) => (
            <li key={s.id} className="rounded-2xl border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <span className="font-bold text-ink">{s.display_name}</span>
                  <span className="text-xs text-ink-3 ml-2">{s.round_key}</span>
                </div>
                <form
                  className="flex items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const fd = new FormData(e.currentTarget)
                    const value = Number(fd.get('score'))
                    score.mutate({
                      user_id: s.user_id,
                      round_key: s.round_key as LiveRoundKey,
                      score: value,
                    })
                  }}
                >
                  <input
                    name="score"
                    type="number"
                    min={0}
                    max={s.max_score}
                    defaultValue={s.score ?? ''}
                    className={cn(inputCls, 'w-20')}
                    placeholder="pts"
                  />
                  <button type="submit" className="text-xs font-bold px-3 py-2 rounded-full border border-line">
                    Set score
                  </button>
                </form>
              </div>
              {s.image_url && (() => {
                const href = mediaUrl(s.image_url) ?? s.image_url
                const isImg = /\.(png|jpe?g|webp|gif)(\?|$)/i.test(s.image_url)
                return isImg ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="block mb-2">
                    <img src={href} alt="" className="max-h-40 rounded-xl border border-line object-contain bg-surface-2" />
                  </a>
                ) : (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="text-xs text-accent underline mb-2 inline-block">
                    Download submitted file
                  </a>
                )
              })()}
              {s.content && <p className="text-sm text-ink-2 whitespace-pre-wrap font-mono">{s.content}</p>}
              {s.link_url && (
                <a href={s.link_url} target="_blank" rel="noopener noreferrer" className="text-xs text-accent underline mt-1 inline-block">
                  {s.link_url}
                </a>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

function DownloadZipButton({
  roomId,
  roundKey,
  label,
}: {
  roomId: number
  roundKey?: LiveRoundKey
  label: string
}) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const download = async () => {
    setBusy(true)
    setErr(null)
    try {
      const q = roundKey ? `?round_key=${roundKey}` : ''
      const res = await fetch(`${API_URL}/api/admin/live/rooms/${roomId}/submissions/zip${q}`, {
        credentials: 'include',
        headers: { 'X-GDG-Client': 'web' },
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error?.message || `Download failed (${res.status})`)
      }
      const blob = await res.blob()
      const cd = res.headers.get('Content-Disposition') || ''
      const match = /filename="([^"]+)"/.exec(cd)
      const name = match?.[1] || `room-${roomId}-submissions.zip`
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = name
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Download failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => void download()}
        disabled={busy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-line text-xs font-bold text-ink disabled:opacity-60"
      >
        <Download className="w-3.5 h-3.5" />
        {busy ? 'Preparing…' : label}
      </button>
      {err && <span className="text-[11px] text-[#d93025] max-w-[14rem] text-right">{err}</span>}
    </span>
  )
}
