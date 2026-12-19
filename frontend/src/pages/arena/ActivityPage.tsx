import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, ExternalLink, Info, Lock, Play, RotateCcw, Send, ShieldCheck } from 'lucide-react'
import { api, errorMessage } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { keys, useActivity, useRankings } from '../../lib/queries'
import type { ActivityDetail, AttemptResult, QuizSession } from '../../lib/types'
import { duration, fmtDateTime } from '../../lib/format'
import { ErrorState, Spinner } from '../../components/ui/States'
import { EmptyState } from '../../components/ui/PageHeaders'
import { QuizRunner, ResultCard } from '../../components/arena/QuizRunner'
import { KIND_META, STATE_META } from '../../components/arena/ActivityCardView'
import { UserAvatar } from '../../components/ui/UserAvatar'
import { cn } from '../../lib/cn'

const submissionSchema = z.object({
  content: z.string().trim().min(1, 'Write your answer').max(20000),
  link_url: z.union([z.literal(''), z.url({ protocol: /^https?$/, message: 'Use a full http(s) link' })]),
})

function SubmissionForm({ a, onDone }: { a: ActivityDetail; onDone: (r: AttemptResult) => void }) {
  const form = useForm({ resolver: zodResolver(submissionSchema), defaultValues: { content: '', link_url: '' } })
  const mut = useMutation({
    mutationFn: (v: z.output<typeof submissionSchema>) =>
      api.post<AttemptResult>(`/arena/activities/${a.slug}/submissions`, { content: v.content, link_url: v.link_url || null }),
    onSuccess: onDone,
  })
  const err = form.formState.errors
  return (
    <form onSubmit={form.handleSubmit((v) => mut.mutate(v))} className="rounded-3xl border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-5 sm:p-6 space-y-4" noValidate>
      <div>
        <label htmlFor="content" className="block text-sm font-bold text-ink">Your submission</label>
        <textarea id="content" rows={8} {...form.register('content')} aria-invalid={!!err.content} className="mt-2 w-full rounded-2xl border-[1.5px] border-line bg-surface-2 p-3.5 text-[15px] text-ink outline-none focus:border-[#4285f4] resize-y" placeholder="Paste your prompt or answer here…" />
        {err.content && <p className="mt-1 text-sm text-[#d93025]">{err.content.message}</p>}
      </div>
      <div>
        <label htmlFor="link_url" className="block text-sm font-bold text-ink">Link <span className="font-normal text-ink-3">(optional — e.g. a shared chat or repo)</span></label>
        <input id="link_url" type="url" inputMode="url" {...form.register('link_url')} aria-invalid={!!err.link_url} className="mt-2 w-full rounded-full border-[1.5px] border-line bg-surface-2 px-4 py-2.5 text-sm text-ink outline-none focus:border-[#4285f4]" placeholder="https://" />
        {err.link_url && <p className="mt-1 text-sm text-[#d93025]">{err.link_url.message}</p>}
      </div>
      {mut.isError && <p role="alert" className="text-sm text-[#d93025]">{errorMessage(mut.error)}</p>}
      <button type="submit" disabled={mut.isPending} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-linear-to-r from-[#4285F4] to-[#1a73e8] text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
        {mut.isPending ? 'Submitting…' : 'Submit'} <Send className="w-4 h-4" />
      </button>
      <p className="text-xs text-ink-3">{a.max_attempts === 1 ? 'One submission per person. ' : `Up to ${a.max_attempts} submissions. `}Scored out of {a.max_points} by organisers.</p>
    </form>
  )
}

function Rankings({ slug, kind }: { slug: string; kind: ActivityDetail['kind'] }) {
  const r = useRankings(slug)
  if (kind === 'external') return null
  return (
    <section className="rounded-3xl border border-line bg-surface p-5">
      <h2 className="text-base font-extrabold text-ink mb-3">Rankings</h2>
      {r.isLoading ? (
        <p className="text-sm text-ink-3">Loading…</p>
      ) : !r.data?.length ? (
        <p className="text-sm text-ink-3">{kind === 'submission' ? 'Rankings appear when results are published.' : 'No completed attempts yet.'}</p>
      ) : (
        <ol className="space-y-1.5">
          {r.data.slice(0, 15).map((row) => (
            <li key={row.user_id} className="flex items-center gap-2.5 text-sm">
              <span className={cn('w-7 text-center font-black', row.rank <= 3 ? 'text-[#fbbc05]' : 'text-ink-3')}>{row.rank}</span>
              <UserAvatar name={row.name} url={row.avatar_url} size={26} />
              <Link to={`/u/${row.username}`} className="flex-1 truncate font-semibold text-ink hover:underline">{row.name}</Link>
              <span className="tabular-nums font-bold text-ink">{row.score}</span>
              {row.duration_seconds != null && <span className="text-xs text-ink-3 w-14 text-right">{duration(row.duration_seconds)}</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export function ActivityPage() {
  const { slug = '' } = useParams()
  const { pathname } = useLocation()
  const { user } = useAuth()
  const qc = useQueryClient()
  const q = useActivity(slug)
  const [session, setSession] = useState<QuizSession | null>(null)
  const [result, setResult] = useState<AttemptResult | null>(null)
  const [viewing, setViewing] = useState<number | null>(null)

  const viewed = useQuery({
    queryKey: ['attempt', viewing],
    queryFn: () => api.get<AttemptResult>(`/arena/attempts/${viewing}/result`),
    enabled: viewing != null && !result,
  })

  const start = useMutation({
    mutationFn: () => api.post<QuizSession>(`/arena/activities/${slug}/start`),
    onSuccess: (s) => {
      setResult(null)
      setSession(s)
    },
  })

  const finish = (r: AttemptResult) => {
    setSession(null)
    setResult(r)
    qc.invalidateQueries({ queryKey: keys.activity(slug) })
    qc.invalidateQueries({ queryKey: keys.rankings(slug) })
    qc.invalidateQueries({ queryKey: ['leaderboard'] })
    qc.invalidateQueries({ queryKey: keys.myStats })
  }

  if (q.isLoading) return <Spinner />
  if (q.isError || !q.data)
    return (
      <div className="w-full px-4 py-16">
        {(q.error as { status?: number })?.status === 404 ? (
          <EmptyState title="Activity not found" action={<Link to="/arena" className="px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1a73e8] text-[12.5px] font-bold">Back to Arena</Link>}>
            It may not be open yet.
          </EmptyState>
        ) : (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        )}
      </div>
    )

  const a = q.data
  const k = KIND_META[a.kind]
  const st = STATE_META[a.state]
  const inProgress = a.attempts.find((x) => x.status === 'in_progress')
  const done = a.attempts.filter((x) => x.status !== 'in_progress')
  const shown = result ?? (viewing != null ? viewed.data : null)

  return (
    <div className="w-full max-w-[1180px] mx-auto px-4 sm:px-7 pb-16 pt-6">
      <Link to={a.event_slug ? `/arena/events/${a.event_slug}` : '/arena'} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-ink mb-5">
        <ArrowLeft className="w-4 h-4" /> {a.event_title ? `${a.event_title} Arena` : 'Arena'}
      </Link>

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold', k.tint)}>
            <k.Icon className="w-3.5 h-3.5" /> {k.label}
          </span>
          <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold', st.cls)}>
            <span className={cn('w-1.5 h-1.5 rounded-full', st.dot)} /> {st.label}
          </span>
        </div>
        <h1 className="mt-3 text-3xl sm:text-[44px] font-bold tracking-tight leading-[1.08] text-ink">{a.title}</h1>
        {a.summary && <p className="mt-2 text-base sm:text-lg text-ink-2 max-w-3xl">{a.summary}</p>}
        <ul className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-ink-2">
          {a.time_limit_seconds && <li className="px-3 py-1.5 rounded-full bg-surface-2 border border-line">⏱ {Math.round(a.time_limit_seconds / 60)} minutes</li>}
          {a.kind === 'quiz' && <li className="px-3 py-1.5 rounded-full bg-surface-2 border border-line">{a.question_count} questions</li>}
          {a.kind !== 'external' && <li className="px-3 py-1.5 rounded-full bg-surface-2 border border-line">{a.max_attempts === 1 ? 'One attempt' : `${a.max_attempts} attempts`}</li>}
          {a.starts_at && <li className="px-3 py-1.5 rounded-full bg-surface-2 border border-line">Opens {fmtDateTime(a.starts_at)}</li>}
          {a.ends_at && <li className="px-3 py-1.5 rounded-full bg-surface-2 border border-line">Closes {fmtDateTime(a.ends_at)}</li>}
        </ul>
      </header>

      <div className="grid lg:grid-cols-[1fr_340px] gap-8 items-start">
        <div className="min-w-0 space-y-6">
          {session ? (
            <QuizRunner session={session} onDone={finish} />
          ) : shown ? (
            <>
              <ResultCard r={shown} title={a.kind === 'quiz' ? 'Your result' : 'Your submission'} />
              <button type="button" onClick={() => { setResult(null); setViewing(null) }} className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent cursor-pointer">
                <ArrowLeft className="w-4 h-4" /> Back to instructions
              </button>
            </>
          ) : (
            <>
              {(a.instructions || a.rules.length > 0) && (
                <section className="rounded-3xl border border-line bg-surface p-5 sm:p-7">
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-ink"><Info className="w-4 h-4 text-accent" /> Instructions</h2>
                  {a.instructions && <p className="mt-3 text-[15px] leading-relaxed text-ink-2 whitespace-pre-line">{a.instructions}</p>}
                  {a.rules.length > 0 && (
                    <>
                      <h3 className="mt-5 text-sm font-bold text-ink">Rules</h3>
                      <ul className="mt-2 space-y-1.5">
                        {a.rules.map((r) => (
                          <li key={r} className="flex items-start gap-2 text-sm text-ink-2"><ShieldCheck className="w-4 h-4 mt-0.5 text-[#34a853] shrink-0" /> {r}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </section>
              )}

              {/* Action area */}
              {a.kind === 'external' ? (
                <section className="rounded-3xl border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-5 sm:p-7">
                  {a.state === 'live' && a.external_url ? (
                    <>
                      <p className="text-sm text-ink-2">This activity opens an organiser-prepared page in a new tab. Come back here when you’re done.</p>
                      <a href={a.external_url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="mt-4 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-linear-to-r from-[#34a853] to-[#188038] text-white text-sm font-bold">
                        Launch activity <ExternalLink className="w-4 h-4" />
                      </a>
                      <p className="mt-2 text-xs text-ink-3">Opens {new URL(a.external_url).hostname} in a new tab.</p>
                    </>
                  ) : (
                    <p className="flex items-center gap-2 text-sm font-semibold text-ink-2">
                      <Lock className="w-4 h-4" />
                      {a.state === 'live' ? 'Organisers will share the launch link during the session.' : a.state === 'scheduled' ? 'The launch link appears here when the activity opens.' : 'This activity has closed.'}
                    </p>
                  )}
                </section>
              ) : !user ? (
                <section className="rounded-3xl border-2 border-dashed border-line bg-surface-2 p-6 text-center">
                  <p className="font-bold text-ink">Sign in to take part</p>
                  <p className="mt-1 text-sm text-ink-2">Your score and points are saved to your profile and the leaderboard.</p>
                  <Link to={`/login?next=${encodeURIComponent(pathname)}`} className="mt-4 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-black text-white dark:bg-white dark:text-black text-sm font-semibold">
                    Sign in
                  </Link>
                </section>
              ) : a.kind === 'quiz' ? (
                <section className="rounded-3xl border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-5 sm:p-7">
                  {a.can_start ? (
                    <>
                      <p className="text-sm text-ink-2">
                        {inProgress ? 'You have an attempt in progress — the timer kept running.' : a.time_limit_seconds ? `The ${Math.round(a.time_limit_seconds / 60)}-minute timer starts when you press Start. Answers save automatically.` : 'Answers save automatically as you go.'}
                      </p>
                      <button type="button" onClick={() => start.mutate()} disabled={start.isPending} className="mt-4 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-linear-to-r from-[#4285F4] to-[#1a73e8] text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
                        {inProgress ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />} {start.isPending ? 'Starting…' : inProgress ? 'Resume quiz' : 'Start quiz'}
                      </button>
                      {start.isError && <p role="alert" className="mt-2 text-sm text-[#d93025]">{errorMessage(start.error)}</p>}
                    </>
                  ) : (
                    <p className="flex items-center gap-2 text-sm font-semibold text-ink-2">
                      <Lock className="w-4 h-4" /> {a.blocked_reason}
                      {a.blocked_reason?.startsWith('Register') && a.event_slug && (
                        <Link to={`/events/${a.event_slug}#register`} className="ml-1 text-accent underline">Register</Link>
                      )}
                    </p>
                  )}
                </section>
              ) : a.can_start ? (
                <SubmissionForm a={a} onDone={finish} />
              ) : (
                <section className="rounded-3xl border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-5 sm:p-7">
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink-2"><Lock className="w-4 h-4" /> {a.blocked_reason}</p>
                </section>
              )}
            </>
          )}
        </div>

        <aside className="space-y-4">
          {done.length > 0 && (
            <section className="rounded-3xl border border-line bg-surface p-5">
              <h2 className="text-base font-extrabold text-ink mb-3">Your attempts</h2>
              <ul className="space-y-2">
                {done.map((t) => (
                  <li key={t.submission_id}>
                    <button type="button" onClick={() => { setResult(null); setSession(null); setViewing(t.submission_id) }} className="w-full flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-sm hover:border-line-strong cursor-pointer">
                      <span className="text-ink-2">Attempt {t.attempt_no}</span>
                      <span className="font-bold text-ink">{t.score != null ? `${t.score}/${t.max_score}` : t.status === 'submitted' ? 'Awaiting score' : '—'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Rankings slug={a.slug} kind={a.kind} />
        </aside>
      </div>
    </div>
  )
}
