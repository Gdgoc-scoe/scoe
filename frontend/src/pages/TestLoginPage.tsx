import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { UserMe } from '../lib/types'
import { Spinner } from '../components/ui/States'

const NAMES: Record<number, string> = {
  1: 'Aarav Sharma',
  2: 'Priya Patel',
  3: 'Rohan Iyer',
  4: 'Ananya Reddy',
  5: 'Kabir Singh',
}

/** Dev shortcut: /1 … /5 signs in as a test player and opens their live room (or /arena). */
export function TestLoginPage() {
  const { pathname } = useLocation()
  const slot = Number(pathname.replace(/^\//, ''))
  const nav = useNavigate()
  const { setUser } = useAuth()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!Number.isInteger(slot) || slot < 1 || slot > 5) {
      setError('Use /1 through /5')
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const data = await api.post<{ user: UserMe; room_code: string | null }>(`/auth/test-login/${slot}`)
        if (cancelled) return
        setUser(data.user)
        if (data.room_code) {
          sessionStorage.setItem('gdg-test-room-code', data.room_code)
          nav(`/arena/live/${data.room_code}`, { replace: true })
        } else {
          nav('/arena', { replace: true })
        }
      } catch (e) {
        if (!cancelled) setError(errorMessage(e))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [slot, nav, setUser])

  if (error) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-16 text-center space-y-3">
        <p className="text-lg font-bold text-ink">Test login failed</p>
        <p className="text-sm text-ink-2">{error}</p>
        <p className="text-xs text-ink-3">
          Open Admin → Live rooms and click “Activate test users & join room” first. This shortcut is disabled when ENVIRONMENT=production.
        </p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md mx-auto px-4 py-16 text-center space-y-3">
      <Spinner />
      <p className="text-sm text-ink-2">Signing in as {NAMES[slot] ?? `player ${slot}`}…</p>
    </div>
  )
}
