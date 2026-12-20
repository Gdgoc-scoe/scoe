import { MiHome } from '../components/home/mi/MiHome'
import { ErrorState } from '../components/ui/States'
import { useHome } from '../lib/queries'

/**
 * Homepage — styled after my.moodi.org (see components/home/mi). The previous sections
 * (Hero, UpcomingEvent, RecentEvents, AboutSection, …) stay in components/home.
 */
export function HomePage() {
  const home = useHome()
  return (
    <>
      <MiHome data={home.data} loading={home.isLoading} />
      {home.isError && (
        <div className="w-full bg-black py-10">
          <ErrorState error={home.error} onRetry={() => home.refetch()} />
        </div>
      )}
    </>
  )
}
