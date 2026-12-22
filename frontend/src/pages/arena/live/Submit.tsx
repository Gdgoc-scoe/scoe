import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage, mediaUrl } from '../../../lib/api'
import type { LiveRoomState, LiveRoundKey } from '../../../lib/types'
import { Peg } from './Darkroom'
import { arenaSound } from '../arenaSound'
import { useAuth } from '../../../lib/auth'

export type SubmitMode = 'image' | 'answer'

/** The murder mystery answer, one tile per line of the case form. */
const CASE_FIELDS = ['ROOM', 'PLAYER', 'CULPRIT', 'WEAPON', 'LOCATION', 'MOTIVE', 'KEY_CLUE'] as const

const IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif'

/** Three moves: open ChatGPT or Gemini, bring the result back, lock it in. */
export function Submit({
  code,
  roundKey,
  chatgptUrl,
  geminiUrl,
  mode,
}: {
  code: string
  roundKey: LiveRoundKey
  chatgptUrl?: string | null
  geminiUrl?: string | null
  mode: SubmitMode
  /** Unused since the case form became tiles; kept so callers need no change. */
  placeholder?: string
}) {
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [opened, setOpened] = useState(false)
  const { user } = useAuth()
  const [fields, setFields] = useState<Record<string, string>>(() => ({ ROOM: code, PLAYER: user?.username ?? '' }))
  const caseText = CASE_FIELDS.map((k) => `${k}: ${(fields[k] ?? '').trim()}`).join('\n')
  const [file, setFile] = useState<{ url: string; name: string } | null>(null)
  const [dragging, setDragging] = useState(false)

  const upload = useMutation({
    mutationFn: async (picked: File) => {
      const fd = new FormData()
      fd.append('file', picked)
      return api.post<{ url: string }>(`/live/rooms/${code}/upload`, fd)
    },
    onSuccess: (r, picked) => {
      setFile({ url: r.url, name: picked.name })
      arenaSound.play('shutter')
    },
    onError: () => arenaSound.play('error'),
  })

  const submit = useMutation({
    mutationFn: () =>
      api.post<LiveRoomState>(`/live/rooms/${code}/rounds/${roundKey}/submit`, {
        content: mode === 'image' ? '' : caseText,
        image_url: file?.url ?? null,
        link_url: null,
      }),
    onSuccess: (data) => {
      arenaSound.play('lock')
      qc.setQueryData(['live-room', code], data)
      qc.invalidateQueries({ queryKey: ['live-lb', code] })
    },
    onError: () => arenaSound.play('error'),
  })

  const locked = submit.isSuccess || submit.isPending
  const ready = mode === 'image' ? !!file : CASE_FIELDS.slice(2).some((k) => fields[k]?.trim())
  const step = ready ? 3 : opened ? 2 : 1

  const take = (picked: File | undefined) => {
    if (picked && !locked && !upload.isPending) upload.mutate(picked)
  }
  const drop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    take(e.dataTransfer.files[0])
  }

  const dropzone = (idle: ReactNode) => (
    <div
      className="lv-drop"
      data-dragging={dragging || undefined}
      data-filled={!!file || undefined}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={drop}
    >
      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_TYPES}
        className="hidden"
        onChange={(e) => {
          take(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {file ? (
        // Remounting per upload replays the photo developing.
        <figure key={file.url} className="lv-photo">
          <img src={mediaUrl(file.url) ?? ''} alt="Your upload" />
          <figcaption>{file.name}</figcaption>
        </figure>
      ) : (
        idle
      )}
      <button
        type="button"
        className={`px-btn ${file ? 'px-btn-ghost' : ''}`}
        disabled={locked || upload.isPending}
        onClick={() => fileRef.current?.click()}
      >
        {upload.isPending ? 'Uploading…' : file ? 'Replace' : 'Choose image'}
      </button>
      {upload.isError && <p className="lv-error" role="alert">{errorMessage(upload.error)}</p>}
    </div>
  )

  return (
    <ol className="lv-moves" data-mode={mode}>
      <Move n={1} step={step} pegged={mode === 'image'} title={mode === 'image' ? 'Recreate it with AI' : 'Investigate with AI'}>
        {chatgptUrl || geminiUrl ? (
          <div className="lv-ai-links">
            {chatgptUrl && (
              <a href={chatgptUrl} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-cyan" onClick={() => setOpened(true)}>
                Open ChatGPT
              </a>
            )}
            {geminiUrl && (
              <a href={geminiUrl} target="_blank" rel="noopener noreferrer" className="px-btn px-btn-ghost" onClick={() => setOpened(true)}>
                Open Gemini
              </a>
            )}
          </div>
        ) : (
          <p className="lv-error">The host hasn't set a link yet. Ask them for it.</p>
        )}
      </Move>

      <Move
        n={2}
        step={step}
        pegged={mode === 'image'}
        title={mode === 'image' ? 'Bring your picture back' : 'File your report'}
      >
        {mode === 'image' && dropzone(<p className="lv-muted">Drop it here, or choose a file. PNG, JPG or WebP.</p>)}
        {mode !== 'image' && (
          <div className="lv-case">
            {CASE_FIELDS.map((k) => (
              <label key={k} className="lv-case-tile" data-wide={k === 'MOTIVE' || k === 'KEY_CLUE' || undefined}>
                <span>{k.replace('_', ' ')}</span>
                <input
                  value={fields[k] ?? ''}
                  onChange={(e) => {
                    setFields({ ...fields, [k]: e.target.value })
                    arenaSound.play('typewriter')
                  }}
                  disabled={locked}
                  maxLength={300}
                  spellCheck={false}
                />
              </label>
            ))}
          </div>
        )}
      </Move>

      <Move n={3} step={step} pegged={mode === 'image'} title="Lock it in">
        <button
          type="button"
          className="px-btn px-btn-pink lv-lock"
          data-ready={(ready && !locked) || undefined}
          disabled={locked || !ready || upload.isPending}
          onClick={() => submit.mutate()}
        >
          {submit.isPending ? 'Sending…' : 'Submit'}
        </button>
        <p className="lv-muted">One entry per round. No changes after this.</p>
        {submit.isError && <p className="lv-error" role="alert">{errorMessage(submit.error)}</p>}
      </Move>
    </ol>
  )
}

function Move({ n, step, title, pegged, children }: { n: number; step: number; title: string; pegged?: boolean; children: ReactNode }) {
  return (
    <li className="lv-move" data-state={n < step ? 'done' : n === step ? 'now' : 'next'}>
      {pegged && <Peg />}
      <p className="lv-move-title">
        <span aria-hidden>{n < step ? '✓' : n}</span> {title}
      </p>
      <div className="lv-move-body">{children}</div>
    </li>
  )
}

/** After locking in. The stamp only slams down if you submitted just now, not on a reload. */
export function LockedIn({ stamp, line }: { stamp: string; line: string }) {
  const [fresh, setFresh] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setFresh(false), 700)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="lv-locked" data-fresh={fresh || undefined}>
      <p className="lv-stamp">{stamp}</p>
      <p className="lv-big-note">{line}</p>
    </div>
  )
}
