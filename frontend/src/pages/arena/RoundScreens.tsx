import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ExternalLink, FileCode2, ImagePlus, Upload } from 'lucide-react'
import { api, errorMessage, mediaUrl } from '../../lib/api'
import type { LiveRoomState, LiveRoundKey } from '../../lib/types'
import { formatClock, getMasterclassConfig, getRoundConfig, myRound, remainingSeconds, ROUND_BADGE } from './liveHelpers'
import { LiveLeaderboard } from './LiveLeaderboard'

function useCountdown(state: LiveRoomState) {
  const [left, setLeft] = useState(() => remainingSeconds(state))
  useEffect(() => {
    setLeft(remainingSeconds(state))
    const t = setInterval(() => setLeft(remainingSeconds(state)), 250)
    return () => clearInterval(t)
  }, [state.phase_deadline_at, state.server_now, state.phase, state.subphase])
  return left
}

type SubmitMode = 'image' | 'answer' | 'code'

/** ChatGPT-first submit — mode controls what proof is collected. */
function ArtifactSubmit({
  code,
  roundKey,
  chatgptUrl,
  mode,
  notesLabel,
  notesPlaceholder,
  disabled,
}: {
  code: string
  roundKey: LiveRoundKey
  chatgptUrl?: string | null
  mode: SubmitMode
  notesLabel?: string
  notesPlaceholder?: string
  disabled?: boolean
}) {
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [notes, setNotes] = useState('')
  const [fileUrl, setFileUrl] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      const kind = mode === 'code' ? 'code' : 'image'
      return api.post<{ url: string }>(`/live/rooms/${code}/upload?kind=${kind}`, fd)
    },
    onSuccess: (r, file) => {
      setFileUrl(r.url)
      setFileName(file.name)
      setPreview(mode === 'image' ? mediaUrl(r.url) : null)
    },
  })

  const submit = useMutation({
    mutationFn: () =>
      api.post<LiveRoomState>(`/live/rooms/${code}/rounds/${roundKey}/submit`, {
        content: mode === 'image' ? '' : notes,
        image_url: fileUrl,
        link_url: null,
      }),
    onSuccess: (data) => {
      qc.setQueryData(['live-room', code], data)
      qc.invalidateQueries({ queryKey: ['live-lb', code] })
    },
  })

  const locked = disabled || submit.isSuccess
  const canSend =
    mode === 'image' ? !!fileUrl : mode === 'answer' ? !!notes.trim() : !!(fileUrl || notes.trim())

  const pickFile = () => {
    if (!locked && !upload.isPending) fileRef.current?.click()
  }

  return (
    <div className="space-y-4">
      {chatgptUrl ? (
        <a
          href={chatgptUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-btn px-btn-cyan inline-flex items-center gap-2 w-full sm:w-auto justify-center !text-[11px] !py-4"
        >
          OPEN CHATGPT <ExternalLink className="w-3.5 h-3.5" />
        </a>
      ) : (
        <p className="text-lg text-[var(--px-yellow)]">Host hasn&apos;t set a ChatGPT link yet — ask them.</p>
      )}

      {mode === 'image' && (
        <div className="space-y-3">
          <p className="text-xl text-[var(--px-muted)]">Work in ChatGPT, then upload your result image below.</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            disabled={locked || upload.isPending}
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) upload.mutate(f)
            }}
          />
          <div className="px-drop" style={{ minHeight: 160 }}>
            {preview || fileUrl ? (
              <div className="space-y-3">
                {preview ? (
                  <img src={preview} alt="Your upload" className="max-h-48 mx-auto object-contain px-pixel-border bg-black" />
                ) : (
                  <p className="text-xl text-[var(--px-green)]">{fileName || 'Image ready'}</p>
                )}
                {!locked && (
                  <button type="button" className="px-btn px-btn-ghost !text-[8px]" onClick={pickFile}>
                    REPLACE IMAGE
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-2">
                <ImagePlus className="w-10 h-10 text-[var(--px-cyan)]" aria-hidden />
                <p className="px-title text-[10px] text-[var(--px-cyan)]">UPLOAD RESULT IMAGE</p>
                <p className="text-lg text-[var(--px-muted)]">PNG / JPG / WebP</p>
                <button
                  type="button"
                  className="px-btn px-btn-pink !text-[10px] !py-3"
                  disabled={locked || upload.isPending}
                  onClick={pickFile}
                >
                  {upload.isPending ? 'UPLOADING…' : 'CHOOSE IMAGE'}
                </button>
              </div>
            )}
          </div>
          {upload.isError && <p className="text-[var(--px-red)] text-lg">{errorMessage(upload.error)}</p>}
        </div>
      )}

      {mode === 'answer' && (
        <>
          <p className="text-xl text-[var(--px-muted)]">
            Work in ChatGPT, then paste your structured answer (include ROOM and PLAYER).
          </p>
          <label className="block text-lg text-[var(--px-muted)]">
            {notesLabel ?? 'Your answer block'}
            <textarea
              className="px-textarea mt-1 font-mono text-base"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={locked}
              placeholder={notesPlaceholder ?? 'ROOM:\nPLAYER:\nCULPRIT:\nWEAPON:\nLOCATION:\nMOTIVE:\nKEY_CLUE:'}
              rows={8}
            />
          </label>
        </>
      )}

      {mode === 'code' && (
        <>
          <p className="text-xl text-[var(--px-muted)]">Work in ChatGPT, then upload your corrected code file.</p>
          <div className="px-drop">
            {fileUrl ? (
              <div className="space-y-2 text-center">
                <FileCode2 className="w-8 h-8 text-[var(--px-cyan)] mx-auto" />
                <p className="text-xl text-[var(--px-green)]">{fileName || 'Code file ready'}</p>
                {!locked && (
                  <button
                    type="button"
                    className="px-btn px-btn-ghost !text-[8px]"
                    onClick={() => {
                      setFileUrl(null)
                      setFileName(null)
                    }}
                  >
                    REPLACE FILE
                  </button>
                )}
              </div>
            ) : (
              <label className={`flex flex-col items-center gap-2 cursor-pointer ${locked ? 'opacity-50 pointer-events-none' : ''}`}>
                <FileCode2 className="w-8 h-8 text-[var(--px-cyan)]" />
                <span className="px-title text-[9px] text-[var(--px-cyan)]">UPLOAD CODE</span>
                <span className="text-lg text-[var(--px-muted)]">.py .js .ts .java .txt …</span>
                <input
                  type="file"
                  accept=".py,.js,.jsx,.ts,.tsx,.java,.c,.cpp,.h,.cs,.go,.rs,.rb,.php,.html,.css,.sql,.txt,.md,.json,.kt,.swift,text/plain"
                  className="sr-only"
                  disabled={locked || upload.isPending}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) upload.mutate(f)
                  }}
                />
              </label>
            )}
            {upload.isPending && <p className="text-center text-[var(--px-yellow)] mt-2">Uploading…</p>}
            {upload.isError && <p className="text-center text-[var(--px-red)] mt-2">{errorMessage(upload.error)}</p>}
          </div>
          <label className="block text-lg text-[var(--px-muted)]">
            Or paste corrected code <span className="opacity-70">(if you didn&apos;t upload a file)</span>
            <textarea
              className="px-textarea mt-1 font-mono text-base"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={locked}
              placeholder="Paste your fixed code here…"
              rows={6}
            />
          </label>
        </>
      )}

      {submit.isError && <p className="text-[var(--px-red)] text-lg">{errorMessage(submit.error)}</p>}
      {submit.isSuccess && <p className="text-[var(--px-green)] text-lg">LOCKED IN ✓ — watch the board</p>}

      <button
        type="button"
        className="px-btn px-btn-pink inline-flex items-center gap-2"
        disabled={locked || submit.isPending || !canSend}
        onClick={() => submit.mutate()}
      >
        <Upload className="w-3.5 h-3.5" />
        {submit.isPending ? 'SENDING…' : 'SUBMIT'}
      </button>
    </div>
  )
}

function RoundShell({
  state,
  roundKey,
  children,
}: {
  state: LiveRoomState
  roundKey: LiveRoundKey
  children: React.ReactNode
}) {
  const cfg = getRoundConfig(state, roundKey)
  const left = useCountdown(state)
  const mine = myRound(state, roundKey)
  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] arena-fade-up">
      <div className="px-panel px-panel-glow p-5 sm:p-7 space-y-4 relative overflow-hidden">
        <div className="absolute inset-0 px-scan opacity-20 pointer-events-none" aria-hidden />
        <div className="relative space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="px-title text-[9px] text-[var(--px-cyan)] mb-2">{ROUND_BADGE[roundKey]}</p>
              <h2 className="px-title text-xs sm:text-sm">{cfg.title}</h2>
            </div>
            {left != null && state.subphase === 'writing' && (
              <div className="text-right">
                <p className="text-sm text-[var(--px-muted)] mb-1">PLAY</p>
                <p className="px-timer">{formatClock(left)}</p>
              </div>
            )}
            {left != null && state.subphase === 'reveal' && (
              <div className="text-right">
                <p className="text-sm text-[var(--px-muted)] mb-1">LOOK</p>
                <p className="px-timer">{formatClock(left)}</p>
              </div>
            )}
          </div>
          {cfg.instructions && <p className="text-xl text-[var(--px-muted)]">{cfg.instructions}</p>}
          {mine?.submitted && (
            <p className="text-lg text-[var(--px-green)]">
              Submitted{mine.score != null ? ` · score ${mine.score}/${mine.max_score}` : ' · awaiting host score'}
            </p>
          )}
          {children}
        </div>
      </div>
      <LiveLeaderboard code={state.code} />
    </div>
  )
}

function ImageCreationScreen({ state, roundKey }: { state: LiveRoomState; roundKey: 'image_creation_1' | 'image_creation_2' }) {
  const cfg = getRoundConfig(state, roundKey)
  const mine = myRound(state, roundKey)
  const img = cfg.reference_image_url ? mediaUrl(cfg.reference_image_url) : null
  const roundLabel = roundKey === 'image_creation_1' ? 'Round 1' : 'Round 2'

  return (
    <RoundShell state={state} roundKey={roundKey}>
      {state.subphase === 'idle' && (
        <p className="text-2xl text-[var(--px-yellow)]">
          Host is priming Image Creation {roundLabel}… <span className="px-blink">█</span>
        </p>
      )}
      {state.subphase === 'reveal' && (
        <div className="space-y-3">
          <p className="text-xl text-[var(--px-pink)]">Memorize this image — then recreate it in ChatGPT.</p>
          {img ? (
            <img src={img} alt="Reference" className="w-full max-h-[420px] object-contain px-pixel-border bg-black" />
          ) : (
            <div className="px-pixel-border p-10 text-center text-[var(--px-muted)] text-xl">
              No reference image configured yet.
            </div>
          )}
        </div>
      )}
      {state.subphase === 'writing' && (
        <div className="space-y-4">
          <p className="text-xl">
            Reference is hidden. Open ChatGPT, recreate the image, then <span className="text-[var(--px-pink)]">upload your result</span>.
          </p>
          {mine?.submitted ? (
            <p className="text-[var(--px-green)] text-xl">You&apos;re locked in. Watch the board.</p>
          ) : (
            <ArtifactSubmit code={state.code} roundKey={roundKey} chatgptUrl={cfg.chatgpt_url} mode="image" />
          )}
        </div>
      )}
      {state.subphase === 'results' && (
        <p className="text-2xl text-[var(--px-cyan)]">{roundLabel} results — check the temporary leaderboard.</p>
      )}
    </RoundShell>
  )
}

export function ImageCreation1Screen({ state }: { state: LiveRoomState }) {
  return <ImageCreationScreen state={state} roundKey="image_creation_1" />
}

export function ImageCreation2Screen({ state }: { state: LiveRoomState }) {
  return <ImageCreationScreen state={state} roundKey="image_creation_2" />
}

export function MasterclassScreen({ state }: { state: LiveRoomState }) {
  const cfg = getMasterclassConfig(state)
  const [tipIdx, setTipIdx] = useState(0)
  const tips = cfg.tips?.length ? cfg.tips : ['Stay curious', 'Prompt with constraints', 'Iterate fast']

  useEffect(() => {
    const t = setInterval(() => setTipIdx((i) => (i + 1) % tips.length), 4200)
    return () => clearInterval(t)
  }, [tips.length])

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] arena-fade-up">
      <div className="px-panel px-panel-glow p-6 sm:p-10 relative overflow-hidden min-h-[340px]">
        <div className="absolute inset-0 px-scan opacity-30 pointer-events-none" aria-hidden />
        <div className="absolute -right-8 top-8 w-40 h-40 rounded-full border-4 border-[var(--px-cyan)] opacity-20 animate-pulse" aria-hidden />
        <div className="absolute left-6 bottom-10 w-24 h-24 border-4 border-[var(--px-pink)] opacity-25 rotate-12" aria-hidden />
        <div className="relative space-y-5 text-center sm:text-left">
          <p className="px-title text-[9px] text-[var(--px-yellow)]">INTERMISSION</p>
          <h2 className="px-title text-sm sm:text-base text-[var(--px-cyan)]">{cfg.title}</h2>
          <p className="px-title text-xs sm:text-sm">{cfg.headline}</p>
          <p className="text-xl sm:text-2xl text-[var(--px-muted)] max-w-xl">{cfg.body}</p>
          <div className="px-pixel-border bg-black/40 p-4 mt-4">
            <p className="text-sm text-[var(--px-muted)] mb-2">PROMPT TIP</p>
            <p key={tipIdx} className="text-2xl text-[var(--px-green)] arena-fade-up">
              {tips[tipIdx]}
            </p>
          </div>
          <p className="text-lg text-[var(--px-pink)]">
            Listen up — next challenge soon <span className="px-blink">█</span>
          </p>
        </div>
      </div>
      <LiveLeaderboard code={state.code} />
    </div>
  )
}

export function MurderMysteryScreen({ state }: { state: LiveRoomState }) {
  const cfg = getRoundConfig(state, 'murder_mystery')
  const mine = myRound(state, 'murder_mystery')
  const template = (cfg.answer_template || '')
    .replace(/<room-code>/gi, state.code)
    .replace(/\{room\}/gi, state.code)

  const playing = state.subphase === 'writing'

  return (
    <RoundShell state={state} roundKey="murder_mystery">
      {!playing && (
        <p className="text-2xl text-[var(--px-yellow)]">
          Waiting for host to start Murder Mystery… <span className="px-blink">█</span>
        </p>
      )}
      {playing && (
        <div className="space-y-3">
          {mine?.submitted ? (
            <p className="text-[var(--px-green)] text-xl">Case filed. Watch the board.</p>
          ) : (
            <ArtifactSubmit
              code={state.code}
              roundKey="murder_mystery"
              chatgptUrl={cfg.chatgpt_url}
              mode="answer"
              notesLabel="Your answer block"
              notesPlaceholder={template || 'ROOM:\nPLAYER:\nCULPRIT:\nWEAPON:\nLOCATION:\nMOTIVE:\nKEY_CLUE:'}
            />
          )}
        </div>
      )}
    </RoundShell>
  )
}

export function CodeFixScreen({ state }: { state: LiveRoomState }) {
  const cfg = getRoundConfig(state, 'code_fix')
  const mine = myRound(state, 'code_fix')
  const playing = state.subphase === 'writing'

  return (
    <RoundShell state={state} roundKey="code_fix">
      {!playing && (
        <p className="text-2xl text-[var(--px-yellow)]">
          Waiting for host to start Code Fix… <span className="px-blink">█</span>
        </p>
      )}
      {playing && (
        <div className="space-y-3">
          {mine?.submitted ? (
            <p className="text-[var(--px-green)] text-xl">Submitted. Watch the board.</p>
          ) : (
            <ArtifactSubmit code={state.code} roundKey="code_fix" chatgptUrl={cfg.chatgpt_url} mode="code" />
          )}
        </div>
      )}
    </RoundShell>
  )
}

export function FinishedScreen({ state }: { state: LiveRoomState }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] arena-fade-up">
      <div className="px-panel px-panel-glow p-8 text-center space-y-4 relative overflow-hidden">
        <div className="absolute inset-0 px-scan opacity-25" aria-hidden />
        <div className="relative space-y-4">
          <p className="px-title text-[10px] text-[var(--px-pink)]">GAME OVER</p>
          <h2 className="px-title text-sm sm:text-base">Thanks for playing</h2>
          <p className="text-2xl text-[var(--px-muted)]">Your session score: {state.my_points} pts</p>
          <p className="text-xl">Final temporary board is locked to this room.</p>
        </div>
      </div>
      <LiveLeaderboard code={state.code} />
    </div>
  )
}
