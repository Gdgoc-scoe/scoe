/** Small building blocks shared by the admin screens. */
import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ImagePlus } from 'lucide-react'
import { api, errorMessage, mediaUrl } from '../../lib/api'
import { cn } from '../../lib/cn'

export const inputCls = 'w-full rounded-xl border-[1.5px] border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-[#4285f4] focus:shadow-[0_0_0_3px_#4285f426] transition'

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="block text-[13px] font-bold text-ink mb-1">{label}</span>
      {children}
      {hint && !error && <span className="block mt-1 text-xs text-ink-3">{hint}</span>}
      {error && <span className="block mt-1 text-xs text-[#d93025]">{error}</span>}
    </label>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(props, ref) {
  return <input ref={ref} {...props} className={cn(inputCls, props.className)} />
})
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(props, ref) {
  return <textarea ref={ref} rows={4} {...props} className={cn(inputCls, 'resize-y', props.className)} />
})
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(props, ref) {
  return <select ref={ref} {...props} className={cn(inputCls, props.className)} />
})

export function Toggle({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
      <input type="checkbox" {...props} className="peer sr-only" />
      <span className="w-10 h-6 rounded-full bg-line relative transition-colors peer-checked:bg-[#34a853] peer-focus-visible:ring-2 peer-focus-visible:ring-[#4285f4] after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4" />
      <span className="text-sm font-semibold text-ink">{label}</span>
    </label>
  )
}

export function Btn({ variant = 'primary', className, ...props }: { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        variant === 'primary' && 'bg-black text-white dark:bg-white dark:text-black',
        variant === 'secondary' && 'border border-line bg-surface text-ink hover:border-line-strong',
        variant === 'danger' && 'border border-[#ea4335]/40 text-[#d93025] dark:text-[#f28b82] hover:bg-[#fce8e6] dark:hover:bg-[#4a1f1c]',
        variant === 'ghost' && 'text-ink-2 hover:text-ink',
        className,
      )}
    />
  )
}

export function Card({ title, actions, children }: { title?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-4 sm:p-6">
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          {title && <h2 className="text-lg font-extrabold text-ink">{title}</h2>}
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

export function Pill({ tone = 'grey', children }: { tone?: 'green' | 'blue' | 'red' | 'yellow' | 'grey'; children: ReactNode }) {
  const t = {
    green: 'bg-[#e6f4ea] text-[#188038] dark:bg-[#173d24] dark:text-[#81c995]',
    blue: 'bg-[#e8f0fe] text-[#1a73e8] dark:bg-[#1f3354] dark:text-[#8ab4f8]',
    red: 'bg-[#fce8e6] text-[#d93025] dark:bg-[#4a1f1c] dark:text-[#f28b82]',
    yellow: 'bg-[#fef7e0] text-[#b06000] dark:bg-[#43360f] dark:text-[#fdd663]',
    grey: 'bg-surface-2 text-ink-2',
  }[tone]
  return <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap', t)}>{children}</span>
}

export function ErrorText({ error }: { error: unknown }) {
  return error ? <p role="alert" className="text-sm text-[#d93025]">{errorMessage(error)}</p> : null
}

/** Upload an image to /admin/uploads and return its URL. */
export function ImageUpload({ value, onChange, folder = 'banners', label = 'Upload image' }: { value: string | null | undefined; onChange: (url: string) => void; folder?: string; label?: string }) {
  const up = useMutation({
    mutationFn: (f: File) => {
      const fd = new FormData()
      fd.append('file', f)
      return api.post<{ url: string }>(`/admin/uploads?folder=${folder}`, fd)
    },
    onSuccess: (r) => onChange(r.url),
  })
  return (
    <div className="flex items-center gap-3">
      {value && <img src={mediaUrl(value)!} alt="" className="w-20 h-14 object-cover rounded-lg border border-line" />}
      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-line text-[13px] font-semibold text-ink hover:border-line-strong cursor-pointer">
        <ImagePlus className="w-4 h-4" /> {up.isPending ? 'Uploading…' : label}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(e) => e.target.files?.[0] && up.mutate(e.target.files[0])} />
      </label>
      <ErrorText error={up.error} />
    </div>
  )
}

export function useInvalidate() {
  const qc = useQueryClient()
  return (...prefixes: string[]) => prefixes.forEach((p) => qc.invalidateQueries({ queryKey: [p] }))
}
