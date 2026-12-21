import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Play } from 'lucide-react'
import { api } from '../../lib/api'
import type { ArenaTheme, ScreenTheme, WarpTheme } from '../../lib/types'
import { ErrorState, Spinner } from '../../components/ui/States'
import { contrast, DEFAULT_THEME, drawTunnel, feelOf, type ScreenKey } from '../arena/arenaTheme'
import { Btn, Card, ErrorText, Field, Select } from './ui'

const SCREENS: Array<[ScreenKey, string]> = [
  ['lobby', 'Lobby'],
  ['image', 'Image creation'],
  ['masterclass', 'Masterclass'],
  ['mystery', 'Murder mystery'],
  ['code', 'Code fix'],
  ['finished', 'Game over'],
]

/** Colours of every Live Arena screen, and the tunnel players fly through after entering a code. */
export function AdminArenaLook() {
  const qc = useQueryClient()
  const saved = useQuery({ queryKey: ['admin-live-theme'], queryFn: () => api.get<ArenaTheme>('/admin/live/theme') })
  const [draft, setDraft] = useState<ArenaTheme | null>(null)
  const save = useMutation({
    mutationFn: (theme: ArenaTheme) => api.put<ArenaTheme>('/admin/live/theme', theme),
    onSuccess: (theme) => {
      qc.setQueryData(['admin-live-theme'], theme)
      setDraft(null)
    },
  })

  if (saved.isError) return <ErrorState error={saved.error} onRetry={() => void saved.refetch()} />
  if (!saved.data) return <Spinner />
  const theme = draft ?? saved.data
  const setWarp = (warp: Partial<WarpTheme>) => setDraft({ ...theme, warp: { ...theme.warp, ...warp } })
  const setScreen = (key: ScreenKey, screen: Partial<ScreenTheme>) =>
    setDraft({ ...theme, [key]: { ...theme[key], ...screen } })

  return (
    <div className="space-y-5">
      <Card title="Enter-room animation">
        <div className="grid gap-6 lg:grid-cols-2">
          <WarpPreview warp={theme.warp} />
          <div className="space-y-4">
            <Field label="Intensity">
              <Select
                value={theme.warp.intensity}
                onChange={(e) => setWarp({ intensity: e.target.value as WarpTheme['intensity'] })}
              >
                <option value="calm">Calm: smooth glide</option>
                <option value="normal">Normal: some spin</option>
                <option value="wild">Wild: the original, pixelated and fast</option>
              </Select>
            </Field>
            <Field label={`Speed: ${theme.warp.speed}x`} hint={`${((feelOf(theme.warp).inMs + feelOf(theme.warp).outMs) / 1000).toFixed(1)} seconds in total`}>
              <input
                type="range" min={0.5} max={2} step={0.1} value={theme.warp.speed}
                onChange={(e) => setWarp({ speed: Number(e.target.value) })}
                className="w-full accent-[#4285f4]"
              />
            </Field>
            <div className="flex flex-wrap gap-4">
              {theme.warp.colors.map((color, i) => (
                <Color
                  key={i} label={`Ring ${i + 1}`} value={color}
                  onChange={(c) => setWarp({ colors: theme.warp.colors.map((old, j) => (j === i ? c : old)) })}
                />
              ))}
              <Color label="Background" value={theme.warp.background} onChange={(background) => setWarp({ background })} />
            </div>
          </div>
        </div>
      </Card>

      <Card title="Screen colours">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SCREENS.map(([key, label]) => (
            <div key={key} className="rounded-2xl border border-line p-4 space-y-3">
              <ScreenPreview label={label} theme={theme[key]} />
              <div className="flex flex-wrap gap-4">
                <Color label="Main" value={theme[key].accent} onChange={(accent) => setScreen(key, { accent })} />
                <Color label="Second" value={theme[key].second} onChange={(second) => setScreen(key, { second })} />
                <Color label="Background" value={theme[key].background} onChange={(background) => setScreen(key, { background })} />
              </div>
              {(contrast(theme[key].accent, theme[key].background) < 4.5 || contrast('#f3f5fa', theme[key].background) < 7) && (
                <p className="text-xs text-[#d93025]">Hard to read. Use a darker background or a brighter main colour.</p>
              )}
            </div>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Btn disabled={!draft || save.isPending} onClick={() => save.mutate(theme)}>
          {save.isPending ? 'Saving…' : 'Save look'}
        </Btn>
        <Btn variant="secondary" disabled={!draft} onClick={() => setDraft(null)}>Undo changes</Btn>
        <Btn variant="ghost" onClick={() => setDraft(DEFAULT_THEME)}>Use default look</Btn>
        <span className="text-sm text-ink-2">
          {draft ? 'Not saved yet.' : 'Applies to every room. Players see changes within a few seconds.'}
        </span>
        <ErrorText error={save.error} />
      </div>
    </div>
  )
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  return (
    <label className="text-xs font-semibold text-ink-2">
      <input
        type="color" value={value} onChange={(e) => onChange(e.target.value)}
        className="block w-14 h-9 mb-1 rounded-lg border border-line bg-surface cursor-pointer"
      />
      {label}
    </label>
  )
}

function ScreenPreview({ label, theme }: { label: string; theme: ScreenTheme }) {
  return (
    <div
      aria-hidden
      className="rounded-xl p-3 text-[#f3f5fa]"
      style={{
        background: `radial-gradient(ellipse at 50% -20%, ${theme.accent}40, transparent 70%), ${theme.background}`,
        border: `1px solid ${theme.accent}`,
      }}
    >
      <p className="text-xs" style={{ color: theme.accent }}>Round</p>
      <p className="text-lg font-bold">{label}</p>
      <div className="mt-3 flex items-center gap-2">
        <span className="h-1.5 flex-1" style={{ background: theme.accent }} />
        <span className="h-1.5 w-1/3" style={{ background: theme.second }} />
      </div>
    </div>
  )
}

/** The real animation, at its real speed, with the unsaved settings. */
function WarpPreview({ warp }: { warp: WarpTheme }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [run, setRun] = useState(0)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const feel = feelOf(warp)
    const started = performance.now()
    let last = started
    let travelled = 0
    let pace = 0
    let raf = 0
    const draw = (now: number) => {
      const t = Math.max(0, now - started)
      travelled += (Math.min(50, Math.max(0, now - last)) / 1000) * pace
      last = now
      pace = drawTunnel(ctx, warp, {
        into: Math.min(1, t / feel.inMs),
        out: Math.min(1, Math.max(0, (t - feel.inMs) / feel.outMs)),
        travelled,
      })
      if (t < feel.inMs + feel.outMs) raf = requestAnimationFrame(draw)
      // Rest on a frame from the middle, so the colours stay visible while you edit.
      else drawTunnel(ctx, warp, { into: 1, out: 0, travelled })
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [warp, run])
  return (
    <div>
      <canvas ref={ref} width={640} height={360} className="w-full rounded-xl bg-[#101522]" />
      <Btn variant="secondary" className="mt-3" onClick={() => setRun((n) => n + 1)}>
        <Play className="w-4 h-4" /> Play
      </Btn>
    </div>
  )
}
