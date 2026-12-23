import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from './App'
import { createQueryClient } from './queryClient'

test('loads the clinic name from today’s bills', async () => {
  render(<QueryClientProvider client={createQueryClient()}><App /></QueryClientProvider>)
  expect(screen.getByRole('status')).toBeDefined()
  await screen.findByText(/Sabarmati Family Clinic/, {}, { timeout: 3000 })
})
