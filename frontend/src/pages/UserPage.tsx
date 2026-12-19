import { useParams } from 'react-router-dom'
import { GithubIcon } from '../components/icons/BrandIcons'
import { usePublicProfile } from '../lib/queries'
import { ErrorState, Spinner } from '../components/ui/States'
import { EmptyState } from '../components/ui/PageHeaders'
import { UserAvatar } from '../components/ui/UserAvatar'
import { ProfileStatsView, StatTiles } from '../components/profile/ProfileStatsView'

export function UserPage() {
  const { username = '' } = useParams()
  const q = usePublicProfile(username)
  if (q.isLoading) return <Spinner />
  if (q.isError || !q.data)
    return (
      <div className="w-full px-4 py-16">
        {(q.error as { status?: number })?.status === 404 ? <EmptyState title="Member not found">Check the username and try again.</EmptyState> : <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      </div>
    )
  const { user, stats } = q.data
  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pb-12 pt-8 sm:pt-12">
      <header className="flex items-center gap-4 mb-8">
        <UserAvatar name={user.name} url={user.avatar_url} size={72} />
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">{user.name}</h1>
          <p className="flex items-center gap-2 text-sm text-ink-2">
            @{user.username}
            {user.github_url && (
              <a href={user.github_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ink hover:underline">
                <GithubIcon className="w-3.5 h-3.5" /> GitHub
              </a>
            )}
          </p>
        </div>
      </header>
      <div className="space-y-4">
        <StatTiles s={stats} />
        <ProfileStatsView s={stats} />
      </div>
    </div>
  )
}
