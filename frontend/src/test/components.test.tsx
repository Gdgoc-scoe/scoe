import { describe, expect, it, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider, useTheme } from '../lib/theme'
import { AuthProvider } from '../lib/auth'
import { api, ApiError } from '../lib/api'
import { BottomNav } from '../components/layout/BottomNav'
import { Header } from '../components/layout/Header'
import { StatsTicker } from '../components/home/StatsTicker'
import { ThemeSelector } from '../components/ui/ThemeToggle'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.className = ''
})

function wrap(ui: React.ReactNode, path = '/') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <ThemeProvider>
      <QueryClientProvider client={qc}>
        <AuthProvider>
          <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>,
  )
}

describe('api client', () => {
  it('sends the client header and credentials, and turns error bodies into ApiError', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { code: 'email_taken', message: 'An account with this email already exists' } }), { status: 409 }),
    )
    const err = (await api.post('/auth/register', { email: 'a@b.c' }).catch((e) => e)) as ApiError
    expect(err).toBeInstanceOf(ApiError)
    expect(err.code).toBe('email_taken')
    const [, init] = fetchMock.mock.calls[0]!
    expect((init as RequestInit).credentials).toBe('include')
    expect((init as RequestInit).headers).toMatchObject({ 'X-GDG-Client': 'web' })
  })
})

describe('BottomNav', () => {
  it('shows the six sections in order and marks the current one', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('null'))
    wrap(<BottomNav />, '/arena')
    const links = screen.getAllByRole('link').map((l) => l.textContent)
    expect(links).toEqual(['Home', 'Events', 'Arena', 'Leaderboard', 'Rewards', 'About'])
    expect(screen.getByRole('link', { name: 'Arena' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('Header', () => {
  it('lists the six sections in the black header and marks the current one', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('null'))
    const { container } = wrap(<Header />, '/arena')
    const main = container.querySelector('nav[aria-label="Main"]')!
    const links = [...main.querySelectorAll('a')].map((l) => l.textContent)
    expect(links).toEqual(['Home', 'Events', 'Arena', 'Leaderboard', 'Rewards', 'About'])
    expect(main.querySelector('a[aria-current="page"]')).toHaveTextContent('Arena')
  })
})

describe('StatsTicker', () => {
  it('renders nothing when there are no admin-managed stats', () => {
    const { container } = render(<StatsTicker stats={[]} />)
    expect(container).toBeEmptyDOMElement()
  })
  it('lists each figure once for screen readers', () => {
    render(<StatsTicker stats={[{ id: 1, value: '30', label: 'Core Team Members', sort: 0, is_active: true }]} />)
    expect(screen.getByText('30 Core Team Members')).toBeInTheDocument()
  })
})

describe('theme', () => {
  function Probe() {
    const { preference, resolved } = useTheme()
    return <p data-testid="t">{preference}/{resolved}</p>
  }
  it('keeps the one fixed site theme while still saving the stored preference', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('null'))
    wrap(<><ThemeSelector /><Probe /></>)
    expect(screen.getByTestId('t')).toHaveTextContent('system/light')
    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(screen.getByTestId('t')).toHaveTextContent('dark/light')
    expect(document.documentElement).not.toHaveClass('dark')
    expect(localStorage.getItem('gdgoc-theme')).toBe('dark')
  })

})
