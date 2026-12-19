import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Camera, ExternalLink, LogOut } from 'lucide-react'
import { api, ApiError, errorMessage } from '../lib/api'
import { useAuth, isStaff } from '../lib/auth'
import { useMyStats } from '../lib/queries'
import type { UserMe } from '../lib/types'
import { ErrorState, SignInPrompt, Spinner } from '../components/ui/States'
import { UserAvatar } from '../components/ui/UserAvatar'
import { ThemeSelector } from '../components/ui/ThemeToggle'
import { ProfileStatsView, StatTiles } from '../components/profile/ProfileStatsView'

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(120),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,30}$/, '3–30 characters: lowercase letters, numbers, underscores'),
  github_url: z.union([z.literal(''), z.url({ protocol: /^https?$/, error: 'Use a full https:// link' })]),
})

const pwSchema = z.object({
  current_password: z.string(),
  new_password: z.string().min(8, 'At least 8 characters').max(72),
})

const input = 'w-full rounded-full border-[1.5px] border-line bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-[#4285f4]'

function Settings({ user }: { user: UserMe }) {
  const { setUser, signOut } = useAuth()
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, username: user.username, github_url: user.github_url ?? '' },
  })
  const save = useMutation({
    mutationFn: (v: z.output<typeof profileSchema>) => api.patch<UserMe>('/me', { ...v, github_url: v.github_url || null }),
    onSuccess: (u) => {
      setUser(u)
      form.reset({ name: u.name, username: u.username, github_url: u.github_url ?? '' })
    },
    onError: (e) => e instanceof ApiError && e.code === 'username_taken' && form.setError('username', { message: e.message }),
  })
  const avatar = useMutation({
    mutationFn: (f: File) => {
      const fd = new FormData()
      fd.append('file', f)
      return api.post<UserMe>('/me/avatar', fd)
    },
    onSuccess: (u) => {
      setUser(u)
      qc.invalidateQueries({ queryKey: ['leaderboard'] })
    },
  })
  const pw = useForm({ resolver: zodResolver(pwSchema), defaultValues: { current_password: '', new_password: '' } })
  const changePw = useMutation({
    mutationFn: (v: z.output<typeof pwSchema>) => api.post<UserMe>('/me/password', v),
    onSuccess: (u) => {
      setUser(u)
      pw.reset()
    },
  })
  const e = form.formState.errors

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
        <h2 className="text-base font-extrabold text-ink mb-4">Profile</h2>
        <div className="flex items-center gap-4 mb-5">
          <UserAvatar name={user.name} url={user.avatar_url} size={64} />
          <div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" id="avatar" onChange={(ev) => ev.target.files?.[0] && avatar.mutate(ev.target.files[0])} />
            <label htmlFor="avatar" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-line text-sm font-semibold text-ink hover:border-line-strong cursor-pointer">
              <Camera className="w-4 h-4" /> {avatar.isPending ? 'Uploading…' : 'Change photo'}
            </label>
            <p className="mt-1 text-xs text-ink-3">PNG, JPEG, WebP or GIF, up to 5 MB.</p>
            {avatar.isError && <p role="alert" className="text-xs text-[#d93025]">{errorMessage(avatar.error)}</p>}
          </div>
        </div>
        <form noValidate className="space-y-3.5" onSubmit={form.handleSubmit((v) => save.mutate(v))}>
          <div>
            <label htmlFor="p-name" className="block text-sm font-bold text-ink mb-1">Name</label>
            <input id="p-name" className={input} {...form.register('name')} aria-invalid={!!e.name} />
            {e.name && <p className="mt-1 text-xs text-[#d93025]">{e.name.message}</p>}
          </div>
          <div>
            <label htmlFor="p-username" className="block text-sm font-bold text-ink mb-1">Username</label>
            <input id="p-username" className={input} {...form.register('username')} aria-invalid={!!e.username} autoCapitalize="none" />
            {e.username && <p className="mt-1 text-xs text-[#d93025]">{e.username.message}</p>}
          </div>
          <div>
            <label htmlFor="p-email" className="block text-sm font-bold text-ink mb-1">Email</label>
            <input id="p-email" className={`${input} opacity-70`} value={user.email} readOnly />
          </div>
          <div>
            <label htmlFor="p-gh" className="block text-sm font-bold text-ink mb-1">GitHub profile <span className="font-normal text-ink-3">(optional)</span></label>
            <input id="p-gh" className={input} placeholder="https://github.com/you" {...form.register('github_url')} aria-invalid={!!e.github_url} />
            {e.github_url && <p className="mt-1 text-xs text-[#d93025]">{e.github_url.message}</p>}
          </div>
          {save.isError && !(save.error instanceof ApiError && save.error.code === 'username_taken') && <p role="alert" className="text-sm text-[#d93025]">{errorMessage(save.error)}</p>}
          {save.isSuccess && !form.formState.isDirty && <p className="text-sm text-[#188038]">Saved.</p>}
          <button type="submit" disabled={save.isPending || !form.formState.isDirty} className="px-5 py-2.5 rounded-full bg-black text-white dark:bg-white dark:text-black text-sm font-bold disabled:opacity-40 cursor-pointer">
            {save.isPending ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </section>

      <div className="space-y-4">
        <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-ink mb-1">Appearance</h2>
          <p className="text-sm text-ink-2 mb-4">System follows your device. Your choice is saved to your account.</p>
          <ThemeSelector />
        </section>
        <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-ink mb-1">{user.has_password ? 'Change password' : 'Set a password'}</h2>
          <p className="text-sm text-ink-2 mb-4">
            {user.providers.length ? `Signed in with ${user.providers.map((p) => p[0]!.toUpperCase() + p.slice(1)).join(' & ')}. ` : ''}
            Changing your password signs you out on other devices.
          </p>
          <form noValidate className="space-y-3" onSubmit={pw.handleSubmit((v) => changePw.mutate(v))}>
            {user.has_password && <input type="password" autoComplete="current-password" placeholder="Current password" aria-label="Current password" className={input} {...pw.register('current_password')} />}
            <input type="password" autoComplete="new-password" placeholder="New password" aria-label="New password" className={input} {...pw.register('new_password')} />
            {pw.formState.errors.new_password && <p className="text-xs text-[#d93025]">{pw.formState.errors.new_password.message}</p>}
            {changePw.isError && <p role="alert" className="text-sm text-[#d93025]">{errorMessage(changePw.error)}</p>}
            {changePw.isSuccess && <p className="text-sm text-[#188038]">Password updated.</p>}
            <button type="submit" disabled={changePw.isPending} className="px-5 py-2.5 rounded-full border border-line text-sm font-bold text-ink hover:border-line-strong cursor-pointer">Update password</button>
          </form>
        </section>
        <button type="button" onClick={() => signOut()} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-line text-sm font-semibold text-[#d93025] hover:border-[#d93025] cursor-pointer">
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </div>
    </div>
  )
}

export function ProfilePage() {
  const { user, loading } = useAuth()
  const stats = useMyStats(!!user)
  if (loading) return <Spinner />
  if (!user) return <div className="w-full px-4 py-16"><SignInPrompt next="/profile" title="Sign in to see your dashboard" /></div>

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pb-12 pt-8 sm:pt-12">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <UserAvatar name={user.name} url={user.avatar_url} size={72} />
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">{user.name}</h1>
            <p className="text-sm text-ink-2">@{user.username} · {user.role === 'participant' ? 'Member' : user.role[0]!.toUpperCase() + user.role.slice(1)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/u/${user.username}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-line text-sm font-semibold text-ink hover:border-line-strong">
            Public profile <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          {isStaff(user) && <Link to="/admin" className="px-4 py-2 rounded-full bg-[#e6f4ea] dark:bg-[#173d24] text-[#188038] dark:text-[#81c995] text-sm font-bold">Admin dashboard</Link>}
        </div>
      </header>

      {stats.isLoading ? <Spinner /> : stats.isError ? <ErrorState error={stats.error} onRetry={() => stats.refetch()} /> : stats.data && (
        <div className="space-y-4">
          <StatTiles s={stats.data} />
          <ProfileStatsView s={stats.data} showHistory />
        </div>
      )}

      <h2 className="mt-12 mb-4 text-xl font-extrabold text-ink">Settings</h2>
      <Settings user={user} />
    </div>
  )
}
