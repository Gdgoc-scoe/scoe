import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, CheckCircle2, CloudUpload, Send, Timer } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import type { AttemptResult, QuizSession } from '../../lib/types'
import { cn } from '../../lib/cn'

function useServerClock(serverNowIso: string) {
  // Offset between this device's clock and the server's, so the countdown is right even on a wrong phone clock.
  const offset = useMemo(() => new Date(serverNowIso).getTime() - Date.now(), [serverNowIso])
  return useCallback(() => Date.now() + offset, [offset])
}

function useRemaining(deadline: string | null, now: () => number) {
  const calc = () => (deadline ? Math.max(0, Math.floor((new Date(deadline).getTime() - now()) / 1000)) : null)
  const [left, setLeft] = useState(calc)
  useEffect(() => {
    if (!deadline) return
    const id = setInterval(() => setLeft(calc()), 250)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline])
  return left
}

export function QuizRunner({ session, onDone }: { session: QuizSession; onDone: (r: AttemptResult) => void }) {
  const [answers, setAnswers] = useState<Record<string, number>>(session.answers)
  const [i, setI] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const now = useServerClock(session.server_now)
  const left = useRemaining(session.deadline_at, now)
  const pending = useRef<Record<string, number>>({})
  const timer = useRef<number | undefined>(undefined)
  const submittedRef = useRef(false)
  const q = session.questions[i]!
  const total = session.questions.length
  const answered = Object.keys(answers).length

  const flush = useCallback(async () => {
    const batch = pending.current
    if (!Object.keys(batch).length) return
    pending.current = {}
    setSaveState('saving')
    try {
      await api.put(`/arena/attempts/${session.submission_id}/answers`, { answers: batch })
      setSaveState('saved')
    } catch {
      pending.current = { ...batch, ...pending.current }
      setSaveState('error')
    }
  }, [session.submission_id])

  const choose = (qid: number, oid: number) => {
    setAnswers((a) => ({ ...a, [qid]: oid }))
    pending.current[String(qid)] = oid
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, 500)
  }

  const submit = useMutation({
    mutationFn: () => api.post<AttemptResult>(`/arena/attempts/${session.submission_id}/submit`, { answers }),
    onSuccess: (r) => {
      submittedRef.current = true
      onDone(r)
    },
  })

  // Time up → submit what we have (the server grades only answers saved before the deadline).
  useEffect(() => {
    if (left === 0 && !submittedRef.current && !submit.isPending) {
      submittedRef.current = true
      api
        .get<AttemptResult>(`/arena/attempts/${session.submission_id}/result`)
        .then((r) => {
          if (r.status === 'evaluated') onDone(r)
          else submit.mutate()
        })
        .catch(() => submit.mutate())
    }
  }, [left, submit, session.submission_id, onDone])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const mm = left != null ? String(Math.floor(left / 60)).padStart(2, '0') : null
  const ss = left != null ? String(left % 60).padStart(2, '0') : null
  const urgent = left != null && left <= 30

  return (
    <div className="rounded-3xl border-2 border-neutral-900 dark:border-neutral-600 bg-surface overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-line bg-surface-2">
        <span className="text-sm font-bold text-ink">
          Question {i + 1} <span className="text-ink-3 font-medium">of {total}</span>
        </span>
        <span className="flex items-center gap-3">
          <span className="hidden sm:flex items-center gap-1 text-[11px] text-ink-3" aria-live="polite">
            {saveState === 'saving' ? (
              <><CloudUpload className="w-3.5 h-3.5" /> Saving…</>
            ) : saveState === 'saved' ? (
              <><CheckCircle2 className="w-3.5 h-3.5 text-[#34a853]" /> Saved</>
            ) : saveState === 'error' ? (
              <span className="text-[#d93025]">Not saved — check connection</span>
            ) : null}
          </span>
          {mm != null && (
            <span role="timer" aria-label={`${mm} minutes ${ss} seconds left`} className={cn('inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-sm font-bold tabular-nums', urgent ? 'bg-[#fce8e6] text-[#d93025] dark:bg-[#4a1f1c] dark:text-[#f28b82] animate-pulse' : 'bg-accent-soft text-accent')}>
              <Timer className="w-4 h-4" /> {mm}:{ss}
            </span>
          )}
        </span>
      </div>

      <div className="h-1 bg-line">
        <div className="h-full bg-linear-to-r from-[#4285f4] via-[#fbbc05] to-[#34a853] transition-all" style={{ width: `${(answered / total) * 100}%` }} />
      </div>

      <div className="p-4 sm:p-7">
        <fieldset>
          <legend className="text-lg sm:text-xl font-bold text-ink leading-snug whitespace-pre-line">{q.prompt}</legend>
          <p className="mt-1 text-xs text-ink-3">{q.points} {q.points === 1 ? 'point' : 'points'}</p>
          <div className="mt-5 grid gap-2.5">
            {q.options.map((o, oi) => {
              const checked = answers[String(q.id)] === o.id
              return (
                <label
                  key={o.id}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 cursor-pointer transition-all min-h-[52px]',
                    checked ? 'border-[#4285f4] bg-accent-soft' : 'border-line bg-surface hover:border-line-strong',
                  )}
                >
                  <input type="radio" name={`q-${q.id}`} value={o.id} checked={checked} onChange={() => choose(q.id, o.id)} className="sr-only" />
                  <span className={cn('w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold border-2', checked ? 'bg-[#4285f4] border-[#4285f4] text-white' : 'border-line text-ink-2')}>
                    {String.fromCharCode(65 + oi)}
                  </span>
                  <span className="text-[15px] text-ink">{o.text}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
      </div>

      <div className="px-4 sm:px-7 pb-5 flex flex-col gap-4">
        <nav aria-label="Questions" className="flex flex-wrap gap-1.5">
          {session.questions.map((qq, qi) => (
            <button
              key={qq.id}
              type="button"
              onClick={() => setI(qi)}
              aria-label={`Question ${qi + 1}${answers[String(qq.id)] ? ', answered' : ''}`}
              aria-current={qi === i}
              className={cn(
                'w-9 h-9 rounded-full text-xs font-bold border-2 transition-all cursor-pointer',
                qi === i ? 'border-neutral-900 dark:border-white text-ink' : answers[String(qq.id)] ? 'border-[#34a853] bg-[#e6f4ea] dark:bg-[#173d24] text-[#188038] dark:text-[#81c995]' : 'border-line text-ink-3',
              )}
            >
              {qi + 1}
            </button>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-line text-sm font-semibold text-ink disabled:opacity-40 cursor-pointer">
            <ArrowLeft className="w-4 h-4" /> Previous
          </button>
          {i < total - 1 ? (
            <button type="button" onClick={() => setI((x) => Math.min(total - 1, x + 1))} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-black text-white dark:bg-white dark:text-black text-sm font-semibold cursor-pointer">
              Next <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-linear-to-r from-[#34a853] to-[#188038] text-white text-sm font-bold cursor-pointer">
              Submit quiz <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {confirming && (
        <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-surface border border-line p-6 page-fade-enter">
            <h3 id="confirm-title" className="text-lg font-bold text-ink">Submit your answers?</h3>
            <p className="mt-1 text-sm text-ink-2">
              You’ve answered {answered} of {total}. {answered < total ? 'Unanswered questions score zero. ' : ''}You can’t change answers after submitting.
            </p>
            {submit.isError && <p role="alert" className="mt-2 text-sm text-[#d93025]">{errorMessage(submit.error)}</p>}
            <div className="mt-5 flex gap-2 justify-end">
              <button type="button" onClick={() => setConfirming(false)} className="px-4 py-2 rounded-full border border-line text-sm font-semibold text-ink cursor-pointer">
                Keep going
              </button>
              <button type="button" disabled={submit.isPending} onClick={() => submit.mutate()} className="px-5 py-2 rounded-full bg-linear-to-r from-[#34a853] to-[#188038] text-white text-sm font-bold cursor-pointer disabled:opacity-60">
                {submit.isPending ? 'Submitting…' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function ResultCard({ r, title }: { r: AttemptResult; title: string }) {
  const pct = r.score != null && r.max_score ? Math.round((r.score / r.max_score) * 100) : null
  return (
    <div className="rounded-3xl border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-5 sm:p-7">
      <p className="text-[11px] font-bold uppercase tracking-wider text-ink-3">{title}</p>
      {r.status === 'evaluated' && r.score != null ? (
        <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3">
          <div>
            <p className="text-5xl font-black tracking-tight text-ink tabular-nums">
              {r.score}
              <span className="text-2xl text-ink-3">/{r.max_score}</span>
            </p>
            {pct != null && <p className="text-sm text-ink-2">{pct}% correct</p>}
          </div>
          {r.rank != null && (
            <div>
              <p className="text-3xl font-black text-[#1a73e8] dark:text-[#8ab4f8]">#{r.rank}</p>
              <p className="text-sm text-ink-2">in this activity</p>
            </div>
          )}
          <div>
            <p className="text-3xl font-black text-[#188038] dark:text-[#81c995]">+{r.points_awarded}</p>
            <p className="text-sm text-ink-2">leaderboard points</p>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-lg font-bold text-ink">Submitted — waiting for organisers to score it.</p>
      )}
      {r.feedback && <p className="mt-4 rounded-2xl bg-surface-2 border border-line p-3 text-sm text-ink-2"><span className="font-bold text-ink">Feedback: </span>{r.feedback}</p>}

      {r.review ? (
        <ol className="mt-6 space-y-3">
          {r.review.map((q, qi) => {
            const right = q.chosen_option_id != null && q.correct_option_ids.includes(q.chosen_option_id)
            return (
              <li key={q.id} className="rounded-2xl border border-line p-4">
                <p className="font-semibold text-ink"><span className="text-ink-3">{qi + 1}.</span> {q.prompt}</p>
                <ul className="mt-2 space-y-1">
                  {q.options.map((o) => {
                    const correct = q.correct_option_ids.includes(o.id)
                    const chosen = q.chosen_option_id === o.id
                    return (
                      <li key={o.id} className={cn('text-sm px-3 py-1.5 rounded-lg', correct ? 'bg-[#e6f4ea] text-[#137333] dark:bg-[#173d24] dark:text-[#81c995] font-semibold' : chosen ? 'bg-[#fce8e6] text-[#c5221f] dark:bg-[#4a1f1c] dark:text-[#f28b82]' : 'text-ink-2')}>
                        {o.text} {correct ? '✓' : chosen ? '✗ your answer' : ''}
                      </li>
                    )
                  })}
                </ul>
                {!right && q.chosen_option_id == null && <p className="mt-1 text-xs text-ink-3">Not answered</p>}
                {q.explanation && <p className="mt-2 text-xs text-ink-2">{q.explanation}</p>}
              </li>
            )
          })}
        </ol>
      ) : r.status === 'evaluated' ? (
        <p className="mt-5 text-xs text-ink-3">Correct answers are revealed when the activity closes.</p>
      ) : null}
    </div>
  )
}
