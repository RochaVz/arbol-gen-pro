import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
  // Module name mapper to redirect store imports to mock
  // The component imports useAppStore from '../../store'
  // From the project root C:\Users\eduardo\arbol-gen-pro,
  // this resolves to C:\Users\eduardo\arbol-gen-pro\src\store.ts
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  // @ts-ignore
  moduleNameMapper: {
    // Map the exact path that the component uses
    'C:/Users/eduardo/arbol-gen-pro/src/store': '<rootDir>/src/test/mocks/store',
    // Also try with ${rootDir} variable
    '<rootDir>/src/store': '<rootDir>/src/test/mocks/store',
  },
})