import { cn } from '../../lib/cn'

/**
 * Shows an uploaded image whole (never cropped), whatever its shape, with a blurred copy of the
 * same image filling the space around it. Fills its positioned parent.
 */
export function FitImage({ src, className, lazy = true }: { src: string; className?: string; lazy?: boolean }) {
  const loading = lazy ? 'lazy' : undefined
  return (
    <div className={cn('absolute inset-0 overflow-hidden bg-neutral-900', className)}>
      <img src={src} alt="" aria-hidden="true" loading={loading} decoding="async" className="absolute inset-0 h-full w-full scale-125 object-cover blur-2xl brightness-75" />
      <img src={src} alt="" loading={loading} decoding="async" className="relative h-full w-full object-contain" />
    </div>
  )
}
