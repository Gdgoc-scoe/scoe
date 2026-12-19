import { useEffect, useState } from 'react'
import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary, Spinner } from '../ui/States'
import { Header } from './Header'
import { BottomNav } from './BottomNav'
import { Footer } from './Footer'
import { GdgLogo } from '../icons/BrandIcons'
import { scrollToId, scrollToTop, useLenis, useRevealOnScroll, useScrollProgress } from '../../lib/hooks'

function Splash() {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setGone(true), 1400)
    return () => clearTimeout(t)
  }, [])
  if (gone) return null
  return (
    <div className="splash fixed inset-0 z-[10000] bg-white dark:bg-[#0b0c0e] flex items-center justify-center pointer-events-none" aria-hidden="true">
      <GdgLogo className="splash-logo w-32 sm:w-40" />
    </div>
  )
}

export function Layout() {
  const { pathname, hash } = useLocation()
  const progressRef = useScrollProgress()
  useLenis()
  useRevealOnScroll(pathname)

  // New page → top; hash link → that section.
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1)
      const t = setTimeout(() => scrollToId(id), 80)
      return () => clearTimeout(t)
    }
    scrollToTop(true)
  }, [pathname, hash])

  return (
    <div className="min-h-screen bg-page">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-full focus:bg-surface focus:text-ink focus:border focus:border-line">
        Skip to content
      </a>
      <Splash />
      <div ref={progressRef} className="scroll-progress" aria-hidden="true" />
      <Header />
      <main id="main" key={pathname} className="page-fade-enter w-full flex flex-col items-center min-h-[50vh]">
        <ErrorBoundary>
          <Suspense fallback={<Spinner />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <BottomNav />
    </div>
  )
}
