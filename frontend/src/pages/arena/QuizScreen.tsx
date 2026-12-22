import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../lib/api'
import type { LiveQuizState, LiveRoomState } from '../../lib/types'
import { arenaSound } from './arenaSound'
import { formatClock } from './liveHelpers'
import { LiveLeaderboard } from './LiveLeaderboard'
import { MyResult, Podium } from './live/Podium'
import { useCountdown, useCountdownSound } from './live/hooks'

/** A game show where everyone starts together and races through the questions at their own pace. */
export function QuizScreen({ state }: { state: LiveRoomState }) {
  const cfg = state.config.quiz
  const quiz = state.quiz
  return (
    <div className="lv-main">
      <section className="lv-stage qz">
        <div className="qz-head">
          <h2 className="lv-title">{cfg.title}</h2>
          {quiz && quiz.stage !== 'done' && <Lamps quiz={quiz} />}
        </div>
        {state.subphase === 'results' ? (
          <div className="lv-results">
            <MyResult state={state} roundKey="quiz" />
            <Podium code={state.code} />
          </div>
        ) : quiz ? (
          <Live state={state} quiz={quiz} />
        ) : (
          <div className="lv-idle">
            <p className="qz-count">{cfg.question_count ?? 10}</p>
            <p className="qz-count-label">questions, {formatClock((cfg.question_count ?? 10) * cfg.question_seconds)} on the clock</p>
            <p className="lv-big-note">{cfg.instructions}</p>
          </div>
        )}
      </section>
      <LiveLeaderboard code={state.code} />
    </div>
  )
}

/** One lamp per question. */
function Lamps({ quiz }: { quiz: LiveQuizState }) {
  return (
    <div className="qz-lamps" role="img" aria-label={`${quiz.results.filter(Boolean).length} right so far`}>
      {Array.from({ length: quiz.total }, (_, i) => (
        <i key={i} data-state={i < quiz.index ? (quiz.results[i] ? 'right' : 'wrong') : i === quiz.index ? 'now' : undefined} />
      ))}
    </div>
  )
}

function Live({ state, quiz }: { state: LiveRoomState; quiz: LiveQuizState }) {
  const qc = useQueryClient()
  const { code } = state
  const cfg = state.config.quiz
  const left = useCountdown({ ...state, phase_deadline_at: quiz.ends_at }) ?? 0
  useCountdownSound(quiz.stage === 'question' ? left : null, 10)

  const ended = left <= 0
  useEffect(() => {
    if (!ended) return
    // Spread over a moment, so a full room does not ask all at once.
    const t = setTimeout(() => void qc.invalidateQueries({ queryKey: ['live-room', code] }), 50 + Math.random() * 300)
    return () => clearTimeout(t)
  }, [ended, quiz.ends_at, code, qc])

  if (quiz.stage === 'ready')
    return (
      <div className="lv-idle">
        <p className="qz-count" key={Math.ceil(left)}>{Math.max(1, Math.ceil(left))}</p>
        <p className="qz-count-label">Get ready</p>
      </div>
    )
  if (quiz.stage === 'finished')
    return (
      <div className="lv-idle">
        <p className="qz-count">{quiz.results.filter(Boolean).length}/{quiz.total}</p>
        <p className="qz-count-label">You're done!</p>
        <MyResult state={state} roundKey="quiz" />
        <p className="lv-big-note">Results in {formatClock(Math.ceil(left))}, or sooner if the host ends it.</p>
      </div>
    )
  const share = Math.min(1, left / (quiz.total * cfg.question_seconds))
  return (
    <>
      <div className="qz-board" key={quiz.index}>
        <p className="qz-number">Question {quiz.index + 1} of {quiz.total}</p>
        <p className="qz-prompt">{quiz.prompt}</p>
        <div className="qz-timer" data-urgent={left <= 10 || undefined}>
          <span role="timer">{formatClock(Math.ceil(left))}</span>
          <span className="qz-timer-bar" aria-hidden>
            <i style={{ transform: `scaleX(${share})` }} />
          </span>
          {cfg.speed_bonus > 0 && <span>Bonus +{Math.round(cfg.speed_bonus * share)}</span>}
        </div>
      </div>
      <Buzzers key={`b${quiz.index}`} code={code} quiz={quiz} closed={ended} />
    </>
  )
}

function Buzzers({ code, quiz, closed }: { code: string; quiz: LiveQuizState; closed: boolean }) {
  const qc = useQueryClient()
  const [mine, setMine] = useState<number | null>(null)
  const answer = useMutation({
    mutationFn: (choice: number) =>
      api.post<LiveRoomState>(`/live/rooms/${code}/quiz/answer`, { index: quiz.index, choice }),
    onSuccess: async (next) => {
      arenaSound.play(next.quiz?.results[quiz.index] ? 'coin' : 'error')
      // An update asked for before this answer must not put the old question back.
      await qc.cancelQueries({ queryKey: ['live-room', code] })
      qc.setQueryData(['live-room', code], next)
    },
    onError: () => {
      arenaSound.play('error')
      setMine(null)
      void qc.invalidateQueries({ queryKey: ['live-room', code] })
    },
  })
  return (
    <>
      <ul className="qz-buzzers">
        {quiz.options.map((text, i) => (
          <li key={i}>
            <button
              type="button"
              data-mine={mine === i || undefined}
              data-dim={(mine != null && mine !== i) || undefined}
              disabled={closed || mine != null}
              onClick={() => {
                setMine(i)
                answer.mutate(i)
              }}
            >
              <b aria-hidden>{'ABCD'[i]}</b>
              <span>{text}</span>
            </button>
          </li>
        ))}
      </ul>
      {answer.isError && <p className="qz-verdict" role="alert">{errorMessage(answer.error)}</p>}
    </>
  )
}
