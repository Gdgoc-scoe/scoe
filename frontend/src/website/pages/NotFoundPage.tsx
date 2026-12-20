import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui/PageHeaders'

export function NotFoundPage() {
  return (
    <div className="w-full px-4 py-24">
      <EmptyState
        title="This page doesn’t exist"
        action={
          <Link to="/" className="btn-primary inline-flex items-center px-6 py-2.5 rounded-full bg-black text-white dark:bg-white dark:text-black text-sm font-semibold">
            Back to home
          </Link>
        }
      >
        The link may be broken or the page may have moved.
      </EmptyState>
    </div>
  )
}
