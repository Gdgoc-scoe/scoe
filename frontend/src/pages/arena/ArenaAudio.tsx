import { useEffect, useSyncExternalStore } from 'react'
import { arenaSound } from './arenaSound'

/** Unlock audio on the first click, tap or key; click sounds on every button and link. */
export function useArenaAudio() {
  useEffect(() => {
    const target = (e: Event) => (e.target instanceof Element ? e.target : null)
    const unlock = (e: Event) => {
      // The sound button decides for itself whether to switch on or off.
      if (!target(e)?.closest('[data-sound]')) arenaSound.unlock()
    }
    const click = (e: Event) => {
      const control = target(e)?.closest('button, a')
      if (control && !control.matches('[data-sound]')) arenaSound.play('click')
    }
    const visibility = () => arenaSound.pause(document.hidden)
    // Came here by clicking a link on the site: sound is already allowed.
    if (navigator.userActivation?.hasBeenActive) arenaSound.unlock()
    const events = ['pointerup', 'keydown', 'click'] as const
    events.forEach((name) => window.addEventListener(name, unlock, true))
    window.addEventListener('click', click, true)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      events.forEach((name) => window.removeEventListener(name, unlock, true))
      window.removeEventListener('click', click, true)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])
}

export function SoundButton({ className }: { className: string }) {
  const on = useSyncExternalStore(arenaSound.subscribe, arenaSound.isOn, () => false)
  return (
    <button
      type="button"
      data-sound
      className={className}
      aria-pressed={on}
      aria-label="Sound"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={arenaSound.toggle}
    >
      Sound {on ? 'on' : 'off'}
    </button>
  )
}
