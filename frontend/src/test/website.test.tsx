import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { BottomNav } from '../website/components/layout/BottomNav'
import { EventsPage } from '../website/pages/EventsPage'
import { TeamsPage } from '../website/pages/TeamsPage'

afterEach(cleanup)

describe('ZIP website pages', () => {
  it('links the team section to the about route', () => {
    render(<MemoryRouter initialEntries={['/about']}><BottomNav /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Team' })).toHaveAttribute('href', '/about')
    expect(screen.getByRole('link', { name: 'Team' })).toHaveAttribute('aria-current', 'page')
  })

  it('filters the proposed calendar by event type', async () => {
    render(<MemoryRouter><EventsPage /></MemoryRouter>)
    await userEvent.click(screen.getByRole('button', { name: /^Workshops/ }))
    expect(screen.getByRole('heading', { name: 'Hands-on Workshop' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Buildathon' })).not.toBeInTheDocument()
  })

  it('shows an empty state for an unmatched team search', async () => {
    render(<MemoryRouter initialEntries={['/about']}><TeamsPage /></MemoryRouter>)
    await userEvent.type(screen.getByPlaceholderText('Search by name or role…'), 'no matching member')
    expect(screen.getAllByText('No members match your search').length).toBeGreaterThan(0)
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(screen.queryByText('No members match your search')).not.toBeInTheDocument()
  })
})
