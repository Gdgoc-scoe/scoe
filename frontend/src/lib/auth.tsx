import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import type { UserMe } from './types'
import { useTheme } from './theme'

interface AuthValue {
  user: UserMe | null
  loading: boolean
  signOut: () => Promise<void>
  refresh: () => Promise<unknown>
  setUser: (u: UserMe) => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const { setPreference, preference } = useTheme()

  const me = useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<UserMe | null>('/auth/session'),
    staleTime: 60_000,
    retry: false,
  })

  // Signed-in users carry their theme across devices.
  const user = me.data ?? null
  useEffect(() => {
    if (user && user.theme_preference !== preference) setPreference(user.theme_preference)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const logout = useMutation({ mutationFn: () => api.post('/auth/logout') })

  const signOut = useCallback(async () => {
    await logout.mutateAsync()
    qc.setQueryData(['me'], null)
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
  }, [logout, qc])

  const setUser = useCallback((u: UserMe) => {
    qc.setQueryData(['me'], u)
    qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
  }, [qc])

  const value = useMemo<AuthValue>(
    () => ({ user, loading: me.isLoading, signOut, refresh: () => me.refetch(), setUser }),
    [user, me, signOut, setUser],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export function isStaff(u: UserMe | null) {
  return !!u && (u.role === 'organizer' || u.role === 'admin')
}
