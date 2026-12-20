import { ArrowRight, Code2, Gamepad2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { chapter } from '../data/site'

const ideas = [
  { icon: Code2, title: 'Build challenges', text: 'Short prompts that turn a new concept into something you can run.' },
  { icon: Users, title: 'Team rounds', text: 'Small-group sprints where members learn by making things together.' },
]

export function ArenaPage() {
  return (
    <div className="w-full flex-1">
      <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24 lg:py-28">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a53f35] dark:text-[#f28b82]">Practice · Play · Progress</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-neutral-950 dark:text-white sm:text-6xl">Arena</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-neutral-600 dark:text-neutral-400 sm:text-base">
            A future home for hands-on challenges and friendly build rounds from the {chapter.short} community.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {ideas.map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-3xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900/60 sm:p-8">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f5ece9] text-[#a53f35] dark:bg-[#39211f] dark:text-[#f28b82]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-5 text-lg font-semibold text-neutral-950 dark:text-white">{title}</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-neutral-600 dark:text-neutral-400">{text}</p>
              <span className="mt-6 inline-flex rounded-full border border-neutral-200 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">Coming soon</span>
            </article>
          ))}
          <div className="flex flex-col justify-between gap-6 rounded-3xl bg-[#f3f1e9] p-6 dark:bg-[#24231f] sm:col-span-2 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-[#8b7448] dark:bg-black/20 dark:text-[#d7c18c]">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-semibold text-neutral-950 dark:text-white">The Arena is being prepared</h2>
                <p className="mt-1 max-w-xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">There are no live challenges or submissions yet. Follow event updates to hear when the first round opens.</p>
              </div>
            </div>
            <Link to="/events" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-neutral-900 hover:text-[#1a73e8] dark:text-white dark:hover:text-[#8ab4f8]">
              View events <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
