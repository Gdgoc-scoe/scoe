import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, LogIn } from 'lucide-react'
import { errorMessage } from '../../lib/api'
import { EmptyState } from './PageHeaders'

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center py-16 text-ink-3 gap-3">
      <span className="w-5 h-5 rounded-full border-2 border-line border-t-[#4285f4] animate-spin" />
      <span className="text-sm">{label}…</span>
    </div>
  )
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-[18px] border border-line bg-surface overflow-hidden">
          <div className="h-[180px] bg-surface-2 animate-pulse" />
          <div className="p-4 space-y-2">
            <div className="h-3 w-1/3 rounded bg-surface-2 animate-pulse" />
            <div className="h-4 w-2/3 rounded bg-surface-2 animate-pulse" />
            <div className="h-3 w-full rounded bg-surface-2 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="max-w-lg mx-auto my-10 rounded-2xl border border-[#fad2cf] dark:border-[#6b2b26] bg-[#fce8e6]/60 dark:bg-[#4a1f1c]/40 px-5 py-6 text-center">
      <AlertTriangle className="w-6 h-6 mx-auto text-[#d93025] dark:text-[#f28b82]" />
      <p className="mt-2 text-sm font-semibold text-ink">{errorMessage(error)}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-3 px-4 py-1.5 rounded-full bg-surface border border-line text-[13px] font-bold text-ink hover:bg-surface-2 cursor-pointer">
          Try again
        </button>
      )}
    </div>
  )
}

export function SignInPrompt({ title = 'Sign in to continue', next }: { title?: string; next: string }) {
  return (
    <EmptyState
      title={title}
      action={
        <Link to={`/login?next=${encodeURIComponent(next)}`} className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-black text-white dark:bg-white dark:text-black text-sm font-semibold">
          <LogIn className="w-4 h-4" /> Sign in
        </Link>
      }
    >
      Browsing is open to everyone. An account keeps your scores, points and achievements.
    </EmptyState>
  )
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI error', error, info.componentStack)
  }
  render() {
    if (this.state.error) {
      return (
        <div className="w-full px-4 py-24">
          <EmptyState
            title="This page hit a problem"
            action={
              <button type="button" onClick={() => location.reload()} className="btn-primary px-5 py-2.5 rounded-full bg-black text-white dark:bg-white dark:text-black text-sm font-semibold cursor-pointer">
                Reload
              </button>
            }
          >
            Something went wrong while showing this page. Reloading usually fixes it.
          </EmptyState>
        </div>
      )
    }
    return this.props.children
  }
}
