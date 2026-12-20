import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { PixelSprite, SPRITES } from '../components/rewards/PixelSprite'

describe('PixelSprite', () => {
  it('every sprite is a clean rectangle that only uses known colours', () => {
    for (const [name, rows] of Object.entries(SPRITES)) {
      const width = rows[0]!.length
      for (const row of rows) {
        expect(row.length, `${name} row "${row}"`).toBe(width)
        expect(row, `${name} row "${row}"`).toMatch(/^[.KWwYyBbRrGg]+$/)
      }
    }
  })

  it('renders as a decorative SVG unless given a title', () => {
    const { container, rerender } = render(<PixelSprite name="gift" size={24} />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(svg.querySelectorAll('rect').length).toBeGreaterThan(10)
    rerender(<PixelSprite name="gift" size={24} title="Gift" />)
    expect(container.querySelector('svg')!.getAttribute('aria-label')).toBe('Gift')
  })
})
