import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage, mediaUrl } from '../../../lib/api'
import type { LiveRoomState, LiveRoundKey } from '../../../lib/types'
import { Peg } from './Darkroom'
import { arenaSound } from '../arenaSound'

export type SubmitMode = 'image' | 'answer' | 'code'

const IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif'
const CODE_TYPES =
  '.py,.js,.jsx,.ts,.tsx,.java,.c,.cpp,.h,.cs,.go,.rs,.rb,.php,.html,.css,.sql,.txt,.md,.json,.kt,.swift,text/plain'

/** Three moves: open ChatGPT, bring the result back, lock it in. */
export function Submit({
  code,
  roundKey,
  chatgptUrl,
  mode,
  placeholder,
}: {
  code: string
  roundKey: LiveRoundKey
  chatgptUrl?: string | null
  mode: SubmitMode
  placeholder?: string
}) {
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [opened, setOpened] = useState(false)
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<{ url: string; name: string } | null>(null)
  const [dragging, setDragging] = useState(false)

  const upload = useMutation({
    mutationFn: async (picked: File) => {
      const fd = new FormData()
      fd.append('file', picked)
      return api.post<{ url: string }>(`/live/rooms/${code}/upload?kind=${mode === 'code' ? 'code' : 'image'}`, fd)
    },
    onSuccess: (r, picked) => {
      setFile({ url: r.url, name: picked.name })
      arenaSound.play(mode === 'image' ? 'shutter' : 'coin')
    },
    onError: () => arenaSound.play('error'),
  })

  const submit = useMutation({
    mutationFn: () =>
      api.post<LiveRoomState>(`/live/rooms/${code}/rounds/${roundKey}/submit`, {
        content: mode === 'image' ? '' : notes,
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
  const ready = mode === 'image' ? !!file : mode === 'answer' ? !!notes.trim() : !!(file || notes.trim())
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
        accept={mode === 'image' ? IMAGE_TYPES : CODE_TYPES}
        className="hidden"
        onChange={(e) => {
          take(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {file && mode === 'image' ? (
        // Remounting per upload replays the photo developing.
        <figure key={file.url} className="lv-photo">
          <img src={mediaUrl(file.url) ?? ''} alt="Your upload" />
          <figcaption>{file.name}</figcaption>
        </figure>
      ) : file ? (
        <p className="lv-disk-name">
          <Disk /> {file.name}
        </p>
      ) : (
        idle
      )}
      <button
        type="button"
        className={`px-btn ${file ? 'px-btn-ghost' : ''}`}
        disabled={locked || upload.isPending}
        onClick={() => fileRef.current?.click()}
      >
        {upload.isPending ? 'Uploading…' : file ? 'Replace' : mode === 'image' ? 'Choose image' : 'Choose file'}
      </button>
      {upload.isError && <p className="lv-error" role="alert">{errorMessage(upload.error)}</p>}
    </div>
  )

  return (
    <ol className="lv-moves" data-mode={mode}>
      <Move n={1} step={step} pegged={mode === 'image'} title={mode === 'image' ? 'Recreate it in ChatGPT' : mode === 'answer' ? 'Investigate in ChatGPT' : 'Debug it with ChatGPT'}>
        {chatgptUrl ? (
          <a
            href={chatgptUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-btn px-btn-cyan"
            onClick={() => setOpened(true)}
          >
            Open ChatGPT
          </a>
        ) : (
          <p className="lv-error">The host hasn't set a ChatGPT link yet. Ask them for it.</p>
        )}
      </Move>

      <Move
        n={2}
        step={step}
        pegged={mode === 'image'}
        title={mode === 'image' ? 'Bring your picture back' : mode === 'answer' ? 'File your report' : 'Bring the fixed code back'}
      >
        {mode === 'image' && dropzone(<p className="lv-muted">Drop it here, or choose a file. PNG, JPG or WebP.</p>)}
        {mode === 'code' &&
          dropzone(
            <p className="lv-muted">
              <Disk /> Drop your file here, or choose one.
            </p>,
          )}
        {mode !== 'image' && (
          <label className="lv-notes">
            <span>{mode === 'answer' ? 'Fill in every line you can' : 'Or paste the fixed code'}</span>
            <textarea
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value)
                arenaSound.play('typewriter')
              }}
              disabled={locked}
              placeholder={placeholder}
              rows={mode === 'answer' ? 9 : 6}
              spellCheck={false}
            />
          </label>
        )}
        {/* The template is only a placeholder, so offer it as a real starting point too. */}
        {mode === 'answer' && !notes && placeholder && (
          <button type="button" className="px-btn px-btn-ghost" onClick={() => setNotes(placeholder)}>
            Start from the form
          </button>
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

function Disk() {
  return (
    <svg className="lv-disk" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden>
      <path fill="currentColor" d="M0 0h10v1h1v1h1v10H0z" />
      <path fill="#04140a" d="M3 0h5v4H3zM2 7h8v5H2z" />
      <path fill="currentColor" d="M6 1h1v2H6zM3 8h6v1H3zM3 10h4v1H3z" />
    </svg>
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
