import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

/**
 * Plays the site by itself for filming. Started from Admin → Live Arena → "Start test run": it tours
 * the header pages, plays the Arena intro, types the room code and then plays every round while the
 * server's bots compete. Press Esc to stop.
 */
const KEY = 'gdg-testrun'
const TOUR = ['/', '/events', '/leaderboard', '/arena']

type Run = { code: string; roomId: number; seeds: number[]; started?: boolean; done?: string[] }

const read = (): Run | null => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || 'null')
  } catch {
    return null
  }
}
const write = (run: Run | null) => (run ? sessionStorage.setItem(KEY, JSON.stringify(run)) : sessionStorage.removeItem(KEY))

export function startTestRun(run: Run) {
  write(run)
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)

/** Sets a React-controlled input the way typing would. */
function setValue(el: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}
async function type(el: HTMLInputElement, text: string, alive: () => boolean) {
  el.focus()
  for (let i = 1; i <= text.length && alive(); i++) {
    setValue(el, text.slice(0, i))
    await sleep(70 + Math.random() * 80)
  }
}
async function waitFor<T extends Element>(sel: string, alive: () => boolean, ms = 60000): Promise<T | null> {
  for (let t = 0; t < ms && alive(); t += 250) {
    const el = $<T>(sel)
    if (el) return el
    await sleep(250)
  }
  return null
}
/**
 * A colourful block picture from a seed. With `wobble` it is a close but imperfect copy, which is
 * what a player's recreation looks like next to the reference.
 */
export function picture(seed: number, wobble = 0): Promise<File> {
  let s = seed
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = `hsl(${rand() * 360} 60% 88%)`
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 9; i++) {
    const jitter = () => (Math.random() - 0.5) * wobble
    g.fillStyle = `hsl(${rand() * 360 + jitter()} 80% 55%)`
    const [x, y, w, h] = [rand() * 200, rand() * 200, 30 + rand() * 80, 30 + rand() * 80]
    if (i % 3 === 0) {
      g.beginPath()
      g.arc(x + w / 2 + jitter(), y + h / 2 + jitter(), w / 2, 0, Math.PI * 2)
      g.fill()
    } else g.fillRect(x + jitter(), y + jitter(), w, h)
  }
  return new Promise((r) => c.toBlob((b) => r(new File([b!], 'my-recreation.png', { type: 'image/png' })), 'image/png'))
}

export function TestRunDirector() {
  const { pathname } = useLocation()
  const nav = useNavigate()

  useEffect(() => {
    const stop = (e: KeyboardEvent) => e.key === 'Escape' && write(null)
    window.addEventListener('keydown', stop)
    return () => window.removeEventListener('keydown', stop)
  }, [])

  useEffect(() => {
    const run = read()
    if (!run) return
    let live = true
    const alive = () => live && !!read()

    const tour = async () => {
      const at = TOUR.indexOf(pathname)
      await sleep(2800)
      if (!alive()) return
      window.scrollTo({ top: window.innerHeight * 0.9, behavior: 'smooth' })
      await sleep(2200)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      await sleep(1200)
      if (!alive()) return
      const next = TOUR[at + 1]!
      const link = $<HTMLAnchorElement>(`header a[href="${next}"]`)
      if (link) link.click()
      else nav(next)
    }

    const intro = async () => {
      const play = await waitFor<HTMLButtonElement>('.arena-intro-play', alive)
      await sleep(600)
      if (!alive() || !play) return
      play.click()
      await waitFor('.arena-intro[data-phase="live"]', alive)
      const input = await waitFor<HTMLInputElement>('#arena-code', alive)
      await sleep(400)
      if (!input || !alive()) return
      await type(input, run.code, alive)
      await sleep(400)
      $<HTMLButtonElement>('.crt-btn[type="submit"]')?.click()
    }

    const room = async () => {
      if (!run.started) {
        await api.post(`/admin/live/testrun/${run.roomId}/play`).catch(() => {})
        write({ ...run, started: true })
      }
      const done = new Set(read()?.done ?? [])
      const mark = (k: string) => {
        done.add(k)
        const now = read()
        if (now) write({ ...now, done: [...done] })
      }
      while (alive()) {
        await sleep(300)
        // Image rounds: upload a picture, then lock it in.
        const file = $<HTMLInputElement>('.lv-drop input[type="file"]')
        const imageKey = `image:${$('.lv-stage-body')?.closest('[data-look]')?.getAttribute('data-look')}:${location.pathname}:${$('.lv-title')?.textContent}`
        if (file && !done.has(imageKey)) {
          mark(imageKey)
          await sleep(2500)
          const dt = new DataTransfer()
          const second = ($('.lv-title')?.textContent ?? '').includes('2')
          dt.items.add(await picture(run.seeds[second ? 1 : 0] ?? 7, 40))
          file.files = dt.files
          file.dispatchEvent(new Event('change', { bubbles: true }))
          const lock = await waitFor<HTMLButtonElement>('.lv-lock[data-ready]', alive, 15000)
          await sleep(1200)
          lock?.click()
          continue
        }
        // Murder mystery: team name, then choose the verdict.
        const team = $<HTMLInputElement>('.lv-case-tile input:not([type])')
        if (team && !done.has('case')) {
          mark('case')
          await sleep(1500)
          const [name, members] = Array.from(document.querySelectorAll<HTMLInputElement>('.lv-case-tile input:not([type])'))
          if (name) await type(name, 'Team Byte', alive)
          if (members) await type(members, 'Aryan, Aayush', alive)
          const right = ['Kabir Malhotra', 'Financial dispute', 'Financial records', 'handwritten note', 'Statements', 'whereabouts', 'Differences', "alibi and the timeline"]
          for (const option of Array.from(document.querySelectorAll<HTMLLabelElement>('.lv-case-option'))) {
            if (!alive()) break
            if (right.some((r) => option.textContent?.includes(r))) {
              option.click()
              await sleep(450)
            }
          }
          await sleep(900)
          $<HTMLButtonElement>('.lv-lock')?.click()
          continue
        }
        // Quiz: tap an answer, a little slower than the fastest bots.
        const buzzers = document.querySelectorAll<HTMLButtonElement>('.qz-buzzers button:not(:disabled)')
        if (buzzers.length) {
          await sleep(1300 + Math.random() * 1200)
          buzzers[Math.floor(Math.random() * buzzers.length)]?.click()
          await sleep(250)
          continue
        }
        if ($('.lv-over')) {
          await sleep(15000)
          write(null)
          return
        }
      }
    }

    if (TOUR.slice(0, -1).includes(pathname)) void tour()
    else if (pathname === '/arena') void intro()
    else if (pathname.startsWith('/arena/live/')) void room()
    return () => {
      live = false
    }
  }, [pathname, nav])

  return null
}
