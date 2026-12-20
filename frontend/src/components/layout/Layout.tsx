import { useEffect } from 'react'
import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary, Spinner } from '../ui/States'
import { Header } from './Header'
import { Footer } from './Footer'
import { Splash } from './Splash'
import { MusicDisc } from './MusicDisc'
import { scrollToId, scrollToTop, useLenis, useRevealOnScroll, useScrollProgress } from '../../lib/hooks'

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
    <div className="mi-shell min-h-screen bg-page">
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
      <MusicDisc />
    </div>
  )
}
