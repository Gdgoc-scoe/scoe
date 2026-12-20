import { ArrowRight, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { chapter } from '../data/site'

export function LeaderboardPage() {
  return (
    <div className="w-full flex-1">
      <section className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-28">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#188038] dark:text-[#81c995]">Community · {chapter.batch}</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-neutral-950 dark:text-white sm:text-6xl">Leaderboard</h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-neutral-600 dark:text-neutral-400 sm:text-base">
            A place to recognise the people who learn, build, and contribute with the GDGoC SCOE community.
          </p>
          <p className="mt-3 max-w-xl text-sm leading-7 text-neutral-500 dark:text-neutral-500">
            Rankings will appear once chapter activity is connected. No points or standings are being shown yet.
          </p>
          <Link to="/events" className="mt-7 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200">
            Explore events <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative overflow-hidden rounded-[28px] border border-neutral-200 bg-[#f6f7f4] p-6 dark:border-neutral-800 dark:bg-neutral-900 sm:p-9">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#c0a36e]/15 blur-3xl" aria-hidden="true" />
          <div className="relative flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-white/70 px-6 py-10 text-center dark:border-neutral-700 dark:bg-black/10">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#eee8d8] text-[#8b7448] dark:bg-[#332e21] dark:text-[#d7c18c]">
              <Trophy className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-lg font-semibold text-neutral-900 dark:text-white">The board is getting ready</h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-neutral-600 dark:text-neutral-400">
              Member activity and rankings will be added here after the chapter’s participation system is in place.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
