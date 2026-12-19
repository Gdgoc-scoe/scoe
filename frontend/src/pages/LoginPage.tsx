import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff } from 'lucide-react'
import { api, ApiError, errorMessage, oauthStartUrl } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { UserMe } from '../lib/types'
import { GdgLogo, GithubIcon } from '../components/icons/BrandIcons'
import { cn } from '../lib/cn'

const loginSchema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
})

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(120),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,30}$/, '3–30 characters: lowercase letters, numbers, underscores'),
  email: z.email('Enter a valid email'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .max(72, 'At most 72 characters')
    .refine((v) => /[a-zA-Z]/.test(v) && /[^a-zA-Z]/.test(v), 'Mix letters with numbers or symbols'),
})

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold text-ink mb-1.5">{label}</label>
      {children}
      {error && <p id={`${id}-err`} className="mt-1 text-[13px] text-[#d93025]">{error}</p>}
    </div>
  )
}

const input = 'w-full rounded-full border-[1.5px] border-line bg-surface px-4 py-3 text-[15px] text-ink outline-none focus:border-[#4285f4] focus:shadow-[0_0_0_3px_#4285f426] transition aria-[invalid=true]:border-[#ea4335]'

export function LoginPage() {
  const [params] = useSearchParams()
  const next = params.get('next')?.startsWith('/') && !params.get('next')!.startsWith('//') ? params.get('next')! : '/profile'
  const [mode, setMode] = useState<'login' | 'register'>(params.get('mode') === 'register' ? 'register' : 'login')
  const [show, setShow] = useState(false)
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const providers = useQuery({ queryKey: ['providers'], queryFn: () => api.get<{ google: boolean; github: boolean }>('/auth/providers'), staleTime: Infinity })
  const oauthError = params.get('error')

  const login = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })
  const reg = useForm({ resolver: zodResolver(registerSchema), defaultValues: { name: '', username: '', email: '', password: '' } })

  const mut = useMutation({
    mutationFn: (v: { path: string; body: Record<string, string> }) => api.post<UserMe>(v.path, v.body),
    onSuccess: (u) => {
      setUser(u)
      navigate(next, { replace: true })
    },
    onError: (e) => {
      // Map server field errors back onto the form.
      if (e instanceof ApiError && mode === 'register') {
        if (e.code === 'email_taken') reg.setError('email', { message: e.message })
        if (e.code === 'username_taken') reg.setError('username', { message: e.message })
      }
    },
  })

  useEffect(() => mut.reset(), [mode]) // eslint-disable-line react-hooks/exhaustive-deps

  if (user) return <Navigate to={next} replace />

  return (
    <div className="w-full max-w-md mx-auto px-4 pt-8 sm:pt-14 pb-16">
      <div className="flex flex-col items-center text-center">
        <GdgLogo className="w-14" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink">{mode === 'login' ? 'Welcome back' : 'Join the community'}</h1>
        <p className="mt-1.5 text-sm text-ink-2">An account keeps your Arena scores, points and achievements.</p>
      </div>

      <div className="mt-7 rounded-[28px] border-2 border-neutral-900 dark:border-neutral-600 bg-surface p-5 sm:p-7">
        <div role="tablist" className="grid grid-cols-2 gap-1 p-1 rounded-full bg-surface-2 border border-line mb-6">
          {(['login', 'register'] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn('py-2 rounded-full text-sm font-bold cursor-pointer transition-all', mode === m ? 'bg-surface text-ink shadow-[0_1px_4px_rgba(0,0,0,0.08)]' : 'text-ink-2')}>
              {m === 'login' ? 'Sign in' : 'Create account'}
            </button>
          ))}
        </div>

        {(providers.data?.google || providers.data?.github) && (
          <>
            <div className="grid gap-2.5">
              {providers.data.google && (
                <a href={oauthStartUrl('google', next)} className="flex items-center justify-center gap-2.5 w-full py-3 rounded-full border-[1.5px] border-line bg-surface text-sm font-bold text-ink hover:border-line-strong transition-colors">
                  <GoogleG /> Continue with Google
                </a>
              )}
              {providers.data.github && (
                <a href={oauthStartUrl('github', next)} className="flex items-center justify-center gap-2.5 w-full py-3 rounded-full bg-[#181717] text-white text-sm font-bold hover:bg-black transition-colors">
                  <GithubIcon className="w-5 h-5" /> Continue with GitHub
                </a>
              )}
            </div>
            <div className="my-5 flex items-center gap-3 text-xs text-ink-3"><span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" /></div>
          </>
        )}

        {oauthError && !mut.isError && <p role="alert" className="mb-4 rounded-2xl bg-[#fce8e6] dark:bg-[#4a1f1c] text-[#c5221f] dark:text-[#f28b82] text-sm px-4 py-2.5">{oauthError}</p>}

        {mode === 'login' ? (
          <form noValidate className="space-y-4" onSubmit={login.handleSubmit((v) => mut.mutate({ path: '/auth/login', body: v }))}>
            <Field id="email" label="Email" error={login.formState.errors.email?.message}>
              <input id="email" type="email" autoComplete="email" className={input} aria-invalid={!!login.formState.errors.email} {...login.register('email')} />
            </Field>
            <Field id="password" label="Password" error={login.formState.errors.password?.message}>
              <div className="relative">
                <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" className={cn(input, 'pr-12')} aria-invalid={!!login.formState.errors.password} {...login.register('password')} />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-ink-3 hover:text-ink cursor-pointer">
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </Field>
            {mut.isError && <p role="alert" className="text-sm text-[#d93025]">{errorMessage(mut.error)}</p>}
            <button type="submit" disabled={mut.isPending} className="btn-primary w-full py-3 rounded-full bg-black text-white dark:bg-white dark:text-black text-sm font-bold disabled:opacity-60 cursor-pointer">
              {mut.isPending ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        ) : (
          <form noValidate className="space-y-4" onSubmit={reg.handleSubmit((v) => mut.mutate({ path: '/auth/register', body: v }))}>
            <Field id="name" label="Full name" error={reg.formState.errors.name?.message}>
              <input id="name" autoComplete="name" className={input} aria-invalid={!!reg.formState.errors.name} {...reg.register('name')} />
            </Field>
            <Field id="username" label="Username" error={reg.formState.errors.username?.message}>
              <input id="username" autoComplete="username" autoCapitalize="none" className={input} aria-invalid={!!reg.formState.errors.username} {...reg.register('username')} />
            </Field>
            <Field id="r-email" label="Email" error={reg.formState.errors.email?.message}>
              <input id="r-email" type="email" autoComplete="email" className={input} aria-invalid={!!reg.formState.errors.email} {...reg.register('email')} />
            </Field>
            <Field id="r-password" label="Password" error={reg.formState.errors.password?.message}>
              <input id="r-password" type={show ? 'text' : 'password'} autoComplete="new-password" className={input} aria-invalid={!!reg.formState.errors.password} {...reg.register('password')} />
            </Field>
            {mut.isError && !['email_taken', 'username_taken'].includes((mut.error as ApiError).code) && <p role="alert" className="text-sm text-[#d93025]">{errorMessage(mut.error)}</p>}
            <button type="submit" disabled={mut.isPending} className="btn-primary w-full py-3 rounded-full bg-black text-white dark:bg-white dark:text-black text-sm font-bold disabled:opacity-60 cursor-pointer">
              {mut.isPending ? 'Creating account…' : 'Create account'}
            </button>
            <p className="text-xs text-ink-3 text-center">
              By creating an account you agree to our <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
