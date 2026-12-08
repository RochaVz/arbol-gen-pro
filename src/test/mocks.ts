import { render, screen } from '@testing-library/react'

// Mock for useAppStore - simplified version for testing PersonNode
const useAppStoreMock = {
  persons: [],
  setPersons: jest.fn(),
  addPerson: jest.fn(),
  removePerson: jest.fn(),
  updatePerson: jest.fn(),
  selectPerson: jest.fn(),
  deselectPerson: jest.fn(),
}

// Export mock for use in tests
export const mockUseAppStore = () => ({
  ...useAppStoreMock,
})
