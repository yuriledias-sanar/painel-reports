import '@testing-library/jest-dom/vitest'
import { cloneElement, type ReactElement } from 'react'
import { vi } from 'vitest'

// jsdom não mede layout: o ResponsiveContainer do Recharts recebe um tamanho fixo.
vi.mock('recharts', async importOriginal => {
  const actual = await importOriginal<typeof import('recharts')>()
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) =>
      cloneElement(children, { width: 480, height: 240 }),
  }
})

// jsdom não tem ResizeObserver (usado pela grade e pelo Recharts).
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver
