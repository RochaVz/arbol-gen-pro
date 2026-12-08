import { render, screen } from '@testing-library/react'
import { FamilyTreeEmptyState } from '../shared/components/EmptyState'

describe('FamilyTreeEmptyState Component', () => {
  test('renders emotional empty state message', () => {
    render(<FamilyTreeEmptyState />)
    const title = screen.getByRole('heading', { level: 2 })
    expect(title).toHaveTextContent('¡Comienza creando tu historia familiar!')
  })

  test('renders CTA button with correct text', () => {
    render(<FamilyTreeEmptyState />)
    const ctaButton = screen.getByRole('button', { name: /Agregar primer familiar/ })
    expect(ctaButton).toBeInTheDocument()
    expect(ctaButton).toHaveClass('btn-primary')
  })

  test('renders illustration container', () => {
    render(<FamilyTreeEmptyState />)
    const illustration = screen.getByRole('img', { name: /ilustración moderna/ })
    expect(illustration).toBeInTheDocument()
  })

  test('applies premium styling classes', () => {
    render(<FamilyTreeEmptyState />)
    const wrapper = screen.getByTestId('empty-state-wrapper')
    expect(wrapper.className).toContain('premium')
    expect(wrapper.className).toContain('glass')
  })

  test('has correct gap between elements', () => {
    render(<FamilyTreeEmptyState />)
    const title = screen.getByRole('heading', { level: 2 })
    const button = screen.getByRole('button', { name: /+ Agregar primer familiar/i })
    const p = screen.getByRole('paragraph')
    expect(p).toBeInTheDocument()
  })
})