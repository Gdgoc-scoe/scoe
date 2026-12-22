import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from './lib/theme'
import { AuthProvider } from './lib/auth'
import { ApiError } from './lib/api'
import { Layout } from './components/layout/Layout'
import { HomePage } from './pages/HomePage'
import { Spinner } from './components/ui/States'
import { TestRunDirector } from './components/TestRunDirector'

// Route-level code splitting: only the homepage ships in the first bundle.
const EventsPage = lazy(() => import('./pages/EventsPage').then((m) => ({ default: m.EventsPage })))
const EventDetailPage = lazy(() => import('./pages/EventDetailPage').then((m) => ({ default: m.EventDetailPage })))
const ArenaLayout = lazy(() => import('./pages/arena/ArenaLayout').then((m) => ({ default: m.ArenaLayout })))
const ArenaPage = lazy(() => import('./pages/arena/ArenaPage').then((m) => ({ default: m.ArenaPage })))
const LiveRoomPage = lazy(() => import('./pages/arena/LiveRoomPage').then((m) => ({ default: m.LiveRoomPage })))
const ArenaEventPage = lazy(() => import('./pages/arena/ArenaEventPage').then((m) => ({ default: m.ArenaEventPage })))
const ActivityPage = lazy(() => import('./pages/arena/ActivityPage').then((m) => ({ default: m.ActivityPage })))
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })))
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })))
const ResourcesPage = lazy(() => import('./pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage })))
const RewardsPage = lazy(() => import('./pages/rewards/RewardsPage').then((m) => ({ default: m.RewardsPage })))
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })))
const UserPage = lazy(() => import('./pages/UserPage').then((m) => ({ default: m.UserPage })))
const AdminPage = lazy(() => import('./pages/admin/AdminPage').then((m) => ({ default: m.AdminPage })))
const LegalPage = lazy(() => import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })))
const TestLoginPage = lazy(() => import('./pages/TestLoginPage').then((m) => ({ default: m.TestLoginPage })))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
      refetchOnWindowFocus: false,
    },
  },
})

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <TestRunDirector />
            <Suspense fallback={<Spinner />}>
              <Routes>
                {/* Full-bleed Live Arena world (no campus nav/footer) */}
                <Route path="arena" element={<ArenaLayout />}>
                  <Route index element={<ArenaPage />} />
                  <Route path="live/:code" element={<LiveRoomPage />} />
                  <Route path="events/:slug" element={<ArenaEventPage />} />
                  <Route path=":slug" element={<ActivityPage />} />
                </Route>

                {/* Campus site chrome (upstream UI) */}
                <Route element={<Layout />}>
                  <Route index element={<HomePage />} />
                  <Route path="events" element={<EventsPage />} />
                  <Route path="events/:slug" element={<EventDetailPage />} />
                  <Route path="leaderboard" element={<LeaderboardPage />} />
                  <Route path="rewards" element={<RewardsPage />} />
                  <Route path="about" element={<AboutPage />} />
                  {/* old links */}
                  <Route path="team" element={<Navigate to="/about" replace />} />
                  <Route path="teams" element={<Navigate to="/about" replace />} />
                  <Route path="courses" element={<ResourcesPage />} />
                  <Route path="resources" element={<ResourcesPage />} />
                  <Route path="login" element={<LoginPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="u/:username" element={<UserPage />} />
                  <Route path="admin/*" element={<AdminPage />} />
                  <Route path="privacy" element={<LegalPage kind="privacy" />} />
                  <Route path="terms" element={<LegalPage kind="terms" />} />
                  {/* Dev Arena dry-run shortcuts (API rejects these when ENVIRONMENT=production) */}
                  <Route path="1" element={<TestLoginPage />} />
                  <Route path="2" element={<TestLoginPage />} />
                  <Route path="3" element={<TestLoginPage />} />
                  <Route path="4" element={<TestLoginPage />} />
                  <Route path="5" element={<TestLoginPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
