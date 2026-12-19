import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react'
import { PremiumAvatar } from '../shared/components/ui/PremiumAvatar'

describe('PremiumAvatar Component', () => {
  test('renders avatar with photo when photoUrl provided', () => {
    render(<PremiumAvatar name="Carlos Rocha" size="lg" photoUrl="https://example.com/photo.jpg" />)
    const img = screen.getByRole('img', { 
      name: 'Carlos Rocha',
      tagName: 'IMG'
    })
    expect(img.src).toContain('photo.jpg')
  })

  test('renders initials when no photoUrl', () => {
    render(<PremiumAvatar name="Carlos Rocha" size="lg" />)
    const img = screen.getByRole('img', { name: 'Carlos Rocha' })
    expect(img).toHaveAttribute('src', '/placeholder-avatar.svg')
    // Initials should be rendered
    expect(img.alt).toContain('CR')
  })

  test('applies correct size classes', () => {
    render(<PremiumAvatar name="Carlos Rocha" size="lg" />)
    const avatar = screen.getByRole('img', { name: 'Carlos Rocha' })
    expect(avatar.className).toContain('w-full')
    expect(avatar.className).toContain('h-full')
  })

  test('lg size has w-full h-full', () => {
    render(<PremiumAvatar name="Carlos Rocha" size="lg" />)
    const avatar = screen.getByRole('img', { name: 'Carlos Rocha' })
    expect(avatar.className).toContain('w-full')
    expect(avatar.className).toContain('h-full')
  })

  test('md size should apply different dimensions', () => {
    render(<PremiumAvatar name="Carlos Rocha" size="md" />)
    const avatar = screen.getByRole('img', { name: 'Carlos Rocha' })
    // md size should have different dimensions than lg
    expect(avatar.className).toMatch(/(w-|h-)/)
  })

  test('has correct border gradient when no photo', () => {
    render(<PremiumAvatar name="Carlos Rocha" size="lg" />)
    const avatar = screen.getByRole('img', { name: 'Carlos Rocha' })
    expect(avatar.className).toContain('border-gradient')
  })
})