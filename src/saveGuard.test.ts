import { expect, test } from 'vitest'
import { createSaveGuard } from './saveGuard'

test('a conflicting batch reserves none of its IDs, even before React renders', () => {
  const guard = createSaveGuard()
  const release = guard.acquire('bill', ['B-1004'])
  expect(guard.acquire('bill', ['B-1006', 'B-1004'])).toBeUndefined()
  expect(guard.acquire('bill', ['B-1006'])).toBeTypeOf('function')
  expect(guard.acquire('bill', ['B-1004'])).toBeUndefined()
  release?.()
  expect(guard.acquire('bill', ['B-1004'])).toBeTypeOf('function')
})

test('a batch blocks individual saves until release without blocking rules', () => {
  const guard = createSaveGuard()
  const ids = ['1', '2']
  const release = guard.acquire('bill', ids)
  for (const id of ids) {
    expect(guard.acquire('bill', [id])).toBeUndefined()
    expect(guard.acquire('rule', [id])).toBeTypeOf('function')
  }
  release?.()
  expect(guard.acquire('bill', ids)).toBeTypeOf('function')
  expect(guard.acquire('rule', ['1'])).toBeUndefined()
})
