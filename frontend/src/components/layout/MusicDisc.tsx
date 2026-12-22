import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { anthem } from '../../lib/anthem'

/**
 * Spinning vinyl that plays the site's original anthem (lib/anthem.ts) — silent until pressed.
 * "floating": fixed bottom-left on larger screens. "header": a small record in the header on phones.
 * Both read the same player, so they always agree.
 */
export function MusicDisc({ variant = 'floating' }: { variant?: 'floating' | 'header' }) {
  const on = useSyncExternalStore(anthem.subscribe, anthem.getPlaying, () => false)
  const [error, setError] = useState(false)
  const { pathname } = useLocation()
  // The anthem belongs to the homepage: leaving it stops the music.
  useEffect(() => { if (pathname !== '/') anthem.stop() }, [pathname])
  const toggle = () => {
    try {
      if (on) anthem.stop()
      else anthem.start()
    } catch {
      setError(true)
    }
  }
  if (error) return null
  const label = on ? 'Pause the GDGoC SCOE anthem' : 'Play the GDGoC SCOE anthem'
  return (
    <button type="button" onClick={toggle} aria-pressed={on} title={label} aria-label={label}
      className={variant === 'header' ? 'mi-disc mi-disc-header' : 'mi-disc mi-disc-floating grid'}>
      <span className={on ? 'mi-disc-vinyl spinning' : 'mi-disc-vinyl'} aria-hidden="true"><span className="mi-disc-label" /></span>
      <span className="mi-disc-icon" aria-hidden="true">
        {on ? (
          <svg viewBox="0 0 24 24" width="22" height="22"><rect x="5" y="4" width="5" height="16" rx="1" fill="#fff" stroke="#000" strokeWidth="1.5" /><rect x="14" y="4" width="5" height="16" rx="1" fill="#fff" stroke="#000" strokeWidth="1.5" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4 L20 12 L7 20 Z" fill="#fff" stroke="#000" strokeWidth="1.5" strokeLinejoin="round" /></svg>
        )}
      </span>
      {variant === 'floating' && <span className="mi-disc-tip" aria-hidden="true">{on ? 'Now playing · GDGoC SCOE anthem' : 'Play the anthem ♪'}</span>}
      {on && <span className="mi-disc-eq" aria-hidden="true"><i /><i /><i /><i /></span>}
    </button>
  )
}
