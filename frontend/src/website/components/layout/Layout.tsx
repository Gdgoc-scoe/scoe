import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Header } from './Header'
import { BottomNav } from './BottomNav'
import { Footer } from './Footer'
import { Splash } from './Splash'
import { scrollToId, scrollToTop, useLenis, useRevealOnScroll, useScrollProgress } from '../../lib/hooks'

export function Layout() {
  const { pathname, hash } = useLocation()
  const navigate = useNavigate()
  const [splashActive, setSplashActive] = useState(true)
  const finishSplash = useCallback(() => {
    navigate('/', { replace: true })
    scrollToTop(true)
    setSplashActive(false)
  }, [navigate])
  const progressRef = useScrollProgress()
  useLenis()
  useRevealOnScroll(pathname)

  // New page → top; hash link → that section.
  useEffect(() => {
    if (splashActive) return
    if (hash) {
      const id = hash.slice(1)
      const t = setTimeout(() => scrollToId(id), 80)
      return () => clearTimeout(t)
    }
    scrollToTop(true)
  }, [pathname, hash, splashActive])

  return (
    <div className="min-h-screen bg-[#f8f5ef] dark:bg-[#0b0c0e]">
      {splashActive && <Splash onComplete={finishSplash} />}
      <div ref={progressRef} className="scroll-progress" aria-hidden="true" />
      <Header />
      <main key={pathname} className="page-fade-enter w-full flex flex-col items-center">
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
    </div>
  )
}
