/**
 * Thin fetch wrapper for the FastAPI backend.
 * - Sends the session cookie (credentials: 'include').
 * - Adds X-GDG-Client on every request; the API rejects state-changing requests without it (CSRF guard).
 * - Turns {"error": {code, message, details}} responses into ApiError.
 */

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

export class ApiError extends Error {
  status: number
  code: string
  details?: Array<{ field: string | null; message: string }>
  constructor(status: number, code: string, message: string, details?: ApiError['details']) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

type Json = object

async function request<T>(method: string, path: string, body?: Json | FormData): Promise<T> {
  const headers: Record<string, string> = { 'X-GDG-Client': 'web' }
  let payload: BodyInit | undefined
  if (body instanceof FormData) payload = body
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  let res: Response
  try {
    res = await fetch(`${API_URL}/api${path}`, { method, headers, body: payload, credentials: 'include' })
  } catch {
    throw new ApiError(0, 'network', 'Can’t reach the server. Check your connection and try again.')
  }
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const err = data?.error
    throw new ApiError(res.status, err?.code ?? 'error', err?.message ?? `Request failed (${res.status})`, err?.details)
  }
  return data as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: Json | FormData) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body?: Json) => request<T>('PUT', path, body ?? {}),
  patch: <T>(path: string, body?: Json) => request<T>('PATCH', path, body ?? {}),
  del: <T>(path: string) => request<T>('DELETE', path),
}

export function qs(params: Record<string, string | number | undefined | null>) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v))
  const s = p.toString()
  return s ? `?${s}` : ''
}

/** Resolve stored media paths (/media/...) against the API origin. */
export function mediaUrl(url: string | null | undefined) {
  if (!url) return null
  return url.startsWith('/media/') ? `${API_URL}${url}` : url
}

/** OAuth must be a full-page navigation to the API. */
export function oauthStartUrl(provider: 'google' | 'github', next = '/profile') {
  return `${API_URL}/api/auth/oauth/${provider}/start${qs({ next })}`
}

export function errorMessage(e: unknown) {
  return e instanceof ApiError ? e.message : 'Something went wrong'
}
