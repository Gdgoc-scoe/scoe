import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, X } from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import { Btn, useInvalidate } from './ui'

export interface DeleteImpact {
  registrations: number
  activities: number
  submissions: number
  points_entries: number
  points_total: number
  members_affected: number
  has_participation: boolean
}

type Kind = 'events' | 'activities'
export interface DeleteTarget { id: number; title: string }

const sum = (xs: DeleteImpact[]): DeleteImpact => ({
  registrations: xs.reduce((n, x) => n + x.registrations, 0),
  activities: xs.reduce((n, x) => n + x.activities, 0),
  submissions: xs.reduce((n, x) => n + x.submissions, 0),
  points_entries: xs.reduce((n, x) => n + x.points_entries, 0),
  points_total: xs.reduce((n, x) => n + x.points_total, 0),
  members_affected: Math.max(0, ...xs.map((x) => x.members_affected)),
  has_participation: xs.some((x) => x.has_participation),
})

/**
 * Confirms deleting one or more events / Arena activities (admins only). Shows exactly what goes
 * with them; if any real participation would be removed, the admin types DELETE to confirm.
 */
export function DeleteDialog({ kind, targets, onClose, onDeleted }: { kind: Kind; targets: DeleteTarget[]; onClose: () => void; onDeleted: () => void }) {
  const inv = useInvalidate()
  const [impacts, setImpacts] = useState<DeleteImpact[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(0)
  const noun = kind === 'events' ? (targets.length === 1 ? 'event' : 'events') : targets.length === 1 ? 'Arena activity' : 'Arena activities'

  useEffect(() => {
    let live = true
    Promise.all(targets.map((t) => api.get<DeleteImpact>(`/admin/${kind}/${t.id}/delete-impact`)))
      .then((r) => live && setImpacts(r))
      .catch((e) => live && setError(e instanceof ApiError ? e.message : 'Could not check what would be deleted.'))
    return () => { live = false }
  }, [kind, targets])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const total = useMemo(() => (impacts ? sum(impacts) : null), [impacts])
  const needsTyping = !!total?.has_participation
  const canDelete = !!total && !busy && (!needsTyping || typed.trim().toUpperCase() === 'DELETE')

  const run = async () => {
    setBusy(true)
    setError(null)
    try {
      for (const [i, t] of targets.entries()) {
        await api.del(`/admin/${kind}/${t.id}${impacts?.[i]?.has_participation ? '?force=true' : ''}`)
        setDone(i + 1)
      }
      inv('admin-events', 'admin-activities', 'admin-overview', 'admin-submissions', 'home', 'events', 'event', 'arena', 'activity', 'leaderboard', 'rankings', 'rewards', 'my-rewards')
      onDeleted()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Delete failed.')
      inv('admin-events', 'admin-activities')
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[80] grid place-items-center p-4 bg-black/60" onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="del-title" className="relative w-full max-w-lg rounded-2xl border-[3px] border-black bg-white text-[#111] p-6 shadow-[0_8px_0_#000]">
        <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="absolute top-4 right-4 p-1 rounded-full hover:bg-neutral-100"><X className="w-5 h-5" /></button>
        <div className="flex items-start gap-3">
          <span className="grid place-items-center w-10 h-10 rounded-full bg-[#fce8e6] text-[#d93025] shrink-0"><AlertTriangle className="w-5 h-5" /></span>
          <div className="min-w-0">
            <h2 id="del-title" className="text-lg font-bold">Delete {targets.length > 1 ? `${targets.length} ` : ''}{noun}?</h2>
            <ul className="mt-1 text-sm text-neutral-600 max-h-28 overflow-auto">
              {targets.map((t) => <li key={t.id} className="truncate">• {t.title}</li>)}
            </ul>
          </div>
        </div>

        {!total && !error && <p className="mt-5 text-sm text-neutral-600">Checking what goes with it…</p>}
        {total && (
          <div className="mt-5 rounded-xl bg-neutral-50 border border-neutral-200 p-4 text-sm">
            {total.has_participation || total.activities ? (
              <>
                <p className="font-semibold">This also permanently deletes:</p>
                <ul className="mt-2 space-y-1 text-neutral-700">
                  {kind === 'events' && total.activities > 0 && <li>• {total.activities} Arena {total.activities === 1 ? 'activity' : 'activities'} linked to {targets.length === 1 ? 'it' : 'them'}</li>}
                  {total.registrations > 0 && <li>• {total.registrations} registration{total.registrations === 1 ? '' : 's'}</li>}
                  {total.submissions > 0 && <li>• {total.submissions} Arena submission{total.submissions === 1 ? '' : 's'}</li>}
                  {total.points_entries > 0 && <li>• {total.points_total} leaderboard point{total.points_total === 1 ? '' : 's'} earned from {targets.length === 1 ? 'it' : 'them'}{total.members_affected ? ` (members lose these points)` : ''}</li>}
                </ul>
              </>
            ) : <p>Nobody has registered, submitted or earned points here, so nothing else is affected.</p>}
            <p className="mt-3 font-semibold text-[#d93025]">This can't be undone.</p>
          </div>
        )}

        {needsTyping && (
          <label className="mt-4 block text-sm">
            <span className="font-semibold">Type DELETE to confirm</span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus className="mt-1 w-full rounded-xl border-2 border-neutral-300 px-3 py-2 outline-none focus:border-[#d93025]" />
          </label>
        )}
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#d93025]">{error}</p>}
        {busy && targets.length > 1 && <p className="mt-3 text-sm text-neutral-600">Deleted {done} of {targets.length}…</p>}

        <div className="mt-6 flex justify-end gap-2">
          <Btn variant="secondary" onClick={onClose} disabled={busy}>Cancel</Btn>
          <Btn variant="danger" onClick={run} disabled={!canDelete}>{busy ? 'Deleting…' : `Delete ${targets.length > 1 ? targets.length : ''}`.trim()}</Btn>
        </div>
      </div>
    </div>,
    document.body,
  )
}
