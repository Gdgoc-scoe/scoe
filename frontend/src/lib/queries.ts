import { useQuery } from '@tanstack/react-query'
import { api, qs } from './api'
import type {
  ActivityCard,
  ActivityDetail,
  Board,
  EventCard,
  EventDetail,
  HomeData,
  LeaderboardPage,
  ProfileStats,
  RankingRow,
  Resource,
  Reward,
  RewardsMe,
  SiteData,
  UserPublic,
} from './types'

export const keys = {
  rewards: ['rewards'] as const,
  myRewards: ['my-rewards'] as const,
  home: ['home'] as const,
  site: ['site'] as const,
  events: (p: object) => ['events', p] as const,
  event: (slug: string) => ['event', slug] as const,
  activities: (event?: string) => ['activities', event ?? null] as const,
  activity: (slug: string) => ['activity', slug] as const,
  rankings: (slug: string) => ['rankings', slug] as const,
  leaderboard: (p: object) => ['leaderboard', p] as const,
  myStats: ['me-stats'] as const,
  resources: ['resources'] as const,
}

export const useHome = () => useQuery({ queryKey: keys.home, queryFn: () => api.get<HomeData>('/home'), staleTime: 60_000 })
export const useSite = () => useQuery({ queryKey: keys.site, queryFn: () => api.get<SiteData>('/site'), staleTime: 5 * 60_000 })

export const useEvents = (p: { status?: string; category?: string; q?: string }) =>
  useQuery({ queryKey: keys.events(p), queryFn: () => api.get<EventCard[]>(`/events${qs(p)}`), placeholderData: (prev) => prev })

export const useEvent = (slug: string) => useQuery({ queryKey: keys.event(slug), queryFn: () => api.get<EventDetail>(`/events/${slug}`) })

export const useActivities = (event?: string) =>
  useQuery({ queryKey: keys.activities(event), queryFn: () => api.get<ActivityCard[]>(`/arena/activities${qs({ event })}`), refetchInterval: 30_000 })

export const useActivity = (slug: string) =>
  useQuery({ queryKey: keys.activity(slug), queryFn: () => api.get<ActivityDetail>(`/arena/activities/${slug}`) })

export const useRankings = (slug: string) =>
  useQuery({ queryKey: keys.rankings(slug), queryFn: () => api.get<RankingRow[]>(`/arena/activities/${slug}/rankings`), refetchInterval: 20_000 })

/** Rankings refresh together on this timer rather than jumping about with every single point. */
export const LEADERBOARD_MS = 30_000

export const useLeaderboard = (p: { board: Board; event?: string; page: number; page_size?: number }) =>
  useQuery({
    queryKey: keys.leaderboard(p),
    queryFn: () => api.get<LeaderboardPage>(`/leaderboard${qs({ ...p, page_size: p.page_size ?? 20 })}`),
    placeholderData: (prev) => prev,
    refetchInterval: LEADERBOARD_MS,
    enabled: p.board !== 'event' || !!p.event,
  })

export const useMyStats = (enabled = true) =>
  useQuery({ queryKey: keys.myStats, queryFn: () => api.get<ProfileStats>('/me/stats'), enabled })

export const usePublicProfile = (username: string) =>
  useQuery({
    queryKey: ['user', username],
    queryFn: async () => {
      const [user, stats] = await Promise.all([api.get<UserPublic>(`/users/${username}`), api.get<ProfileStats>(`/users/${username}/stats`)])
      return { user, stats }
    },
  })

export const useResources = () => useQuery({ queryKey: keys.resources, queryFn: () => api.get<Resource[]>('/resources'), staleTime: 5 * 60_000 })

export const useRewards = () => useQuery({ queryKey: keys.rewards, queryFn: () => api.get<Reward[]>('/rewards'), staleTime: 15_000 })
export const useMyRewards = (enabled: boolean) =>
  useQuery({ queryKey: keys.myRewards, queryFn: () => api.get<RewardsMe>('/rewards/me'), enabled })
