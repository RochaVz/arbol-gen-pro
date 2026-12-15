vi.mock('../../store', () => ({
  useAppStore: () => ({
    trees: [],
    persons: [],
    relationships: [],
    events: [],
    photos: [],
    personPhotoUrls: {},
    activeTreeId: '',
    loading: false,
    error: null,
    canUndo: false,
    canRedo: false,
    undo: () => null,
    redo: () => null,
    setActiveTreeId: () => {},
    load: async () => {},
    addParent: async () => {},
    addChild: async () => {},
  }),
}))

vi.mock('../../store', () => ({
  useAppStore: () => ({
    trees: [],
    persons: [],
    relationships: [],
    events: [],
    photos: [],
    personPhotoUrls: {},
    activeTreeId: '',
    loading: false,
    error: null,
    canUndo: false,
    canRedo: false,
    undo: () => null,
    redo: () => null,
    setActiveTreeId: () => {},
    load: async () => {},
    addParent: async () => {},
    addChild: async () => {},
  }),
}))

import { render, screen, fireEvent } from '@testing-library/react'
import { PersonNode } from '../features/person/components/PersonNode'
import type { Person } from '../features/person/types'

describe('PersonNode Premium Component', () => {
  const mockPerson: Person = {
    id: '1',
    firstName: 'Carlos',
    lastName: 'Rocha',
    birthYear: 1955,
    deathYear: null,
    lifeStatus: 'alive',
    photoUrl: null,
    tags: ['fundador', 'padre'],
  }

  test('renders person node with correct name', () => {
    render(<PersonNode person={mockPerson} onSelect={() => {}} />)
    const nameElement = screen.getByRole('heading', { level: 3 })
    expect(nameElement).toHaveTextContent('Carlos Rocha')
  })

  test('renders avatar with initials when no photo', () => {
    render(<PersonNode person={mockPerson} onSelect={() => {}} />)
    const avatar = screen.getByRole('img', { name: 'Carlos Rocha foto familiar' })
    expect(avatar).toBeInTheDocument()
  })

  test('renders success badge when person is alive', () => {
    render(<PersonNode person={mockPerson} onSelect={() => {}} />)
    const successBadge = screen.getByText('🟢 Vivo')
    expect(successBadge).toBeInTheDocument()
  })

  test('emits onSelect when clicked', () => {
    const onSelect = vi.fn()
    render(<PersonNode person={mockPerson} onSelect={onSelect} />)
    const container = screen.getByRole('heading', { level: 3, name: 'Carlos Rocha' })
    fireEvent.click(container)
    expect(onSelect).toHaveBeenCalledWith('1')
  })

  test('applies correct CSS classes for premium styling', () => {
    render(<PersonNode person={mockPerson} onSelect={() => {}} />)
    const node = screen.getByRole('heading', { level: 3, name: 'Carlos Rocha' })
    // Verify premium styling classes exist
    expect(node.className).toContain('rounded-3xl')
    expect(node.className).toContain('p-6')
    expect(node.className).toContain('bg-card')
  })

  test('renders death year when person is deceased', () => {
    const deceasedPerson: Person = {
      ...mockPerson,
      firstName: 'Maria',
      lastName: 'Garcia',
      birthYear: 1950,
      deathYear: 2020,
      lifeStatus: 'deceased',
      photoUrl: null,
      tags: [],
    }

    render(<PersonNode person={deceasedPerson} onSelect={() => {}} />)
    const deathText = screen.getByText('1950 - 2020')
    expect(deathText).toBeInTheDocument()

    const warningBadge = screen.getByText('⚰️ Fallecido')
    expect(warningBadge).toBeInTheDocument()
  })

  test('renders photo when photoUrl is provided', () => {
    const personWithPhoto: Person = {
      ...mockPerson,
      firstName: 'Laura',
      lastName: 'Muñoz',
      photoUrl: 'https://example.com/photo.jpg',
    }

    render(<PersonNode person={personWithPhoto} onSelect={() => {}} />)
    const avatarImg = screen.getByRole('img', {
      name: 'Laura Muñoz foto familiar',
      tagName: 'IMG',
    })
    expect(avatarImg.src).toContain('photo.jpg')
  })

  test('renders tags as chips', () => {
    render(<PersonNode person={mockPerson} onSelect={() => {}} />)
    const tagChips = screen.getAllByRole('span', {
      attribute: 'class',
      contains: 'rounded-full',
    })
    expect(tagChips.length).toBe(2) // 2 tags: 'fundador', 'padre'
  })
})