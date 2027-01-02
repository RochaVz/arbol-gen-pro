import { render, screen } from '@testing-library/react'

// Mocks for focused store tests.
const usePersonStoreMock = {
  persons: [],
  setPersons: jest.fn(),
  addPerson: jest.fn(),
  removePerson: jest.fn(),
  updatePerson: jest.fn(),
  selectPerson: jest.fn(),
  deselectPerson: jest.fn(),
}

// Export mock for use in tests
export const mockUsePersonStore = () => ({
  ...usePersonStoreMock,
})
