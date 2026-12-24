import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { confirmRule, removeRule, MockApiError } from '../mock-api'
import { en } from './en'
import { rulesQuery } from './queryClient'
import type { SaveGuard } from './saveGuard'
import { useToasts } from './Toasts'

type Action = 'confirm' | 'remove'
type RuleSave = { action: Action } & (
  | { pending: true }
  | { pending: false; message: string; retryable: boolean }
)

export function useRuleSaves(guard: SaveGuard) {
  const client = useQueryClient()
  const [states, setStates] = useState<Record<string, RuleSave | undefined>>({})
  const notices = useToasts()
  const { queryKey } = rulesQuery

  async function save(id: string, action: Action) {
    const rule = client.getQueryData(queryKey)?.find((item) => item.id === id)
    if (!rule || (action === 'confirm' && rule.status !== 'suggested')) return
    const release = guard.acquire('rule', [id])
    if (!release) return

    setStates((old) => ({ ...old, [id]: { action, pending: true } }))
    notices.clear([id])
    try {
      const updated = action === 'confirm' ? await confirmRule(id) : await removeRule(id)
      await client.cancelQueries({ queryKey })
      client.setQueryData(queryKey, (old) =>
        updated
          ? old?.map((item) => (item.id === id ? updated : item))
          : old?.filter((item) => item.id !== id),
      )
      setStates((old) => ({ ...old, [id]: undefined }))
      notices.show([id], action === 'confirm' ? en.ruleConfirmed({ id }) : en.ruleRemoved({ id }))
    } catch (error) {
      const known = error instanceof MockApiError
      const failure: RuleSave = {
        action,
        pending: false,
        retryable: known && error.retryable,
        message: known ? en.ruleErrors[error.code] : en.ruleUnknown,
      }
      setStates((old) => ({ ...old, [id]: failure }))
      notices.show([id], en.saveFailed[action]({ id }), true)
      if (!failure.retryable) void client.invalidateQueries({ queryKey })
    } finally {
      release()
    }
  }

  return { states, save }
}

export type RuleSaves = ReturnType<typeof useRuleSaves>
