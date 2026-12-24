import { useState } from 'react'
import type { SaveGuard } from './saveGuard'
import { useQueryClient } from '@tanstack/react-query'
import {
  approveBill,
  approveBills,
  editBill,
  rejectBill,
  MockApiError,
  type Bill,
  type BillLine,
} from '../mock-api'
import { billsKey } from './bills'
import { en } from './en'
import { useToasts } from './Toasts'

type Change =
  | { kind: 'approve' }
  | { kind: 'bulk' }
  | { kind: 'reject'; reason: string }
  | { kind: 'edit'; lines: BillLine[]; discount: number }

type Save = { kind: Change['kind'] } & (
  | { pending: true; message?: never }
  | { pending: false; message: string; retryable: boolean }
)
type Saves = Record<string, Save | undefined>

function saveOne(id: string, change: Exclude<Change, { kind: 'bulk' }>) {
  switch (change.kind) {
    case 'edit':
      return editBill(id, { lines: change.lines, discount: change.discount })
    case 'reject':
      return rejectBill(id, change.reason)
    case 'approve':
      return approveBill(id)
  }
}

export function useBillSaves(guard: SaveGuard) {
  const notices = useToasts()
  const client = useQueryClient()
  const [states, setStates] = useState<Saves>({})

  function clear(id: string) {
    notices.clear([id])
    setStates((old) => (old[id]?.pending ? old : { ...old, [id]: undefined }))
  }

  async function save(ids: string[], change: Change) {
    const bills = client.getQueryData<Bill[]>(billsKey)
    const unique = [...new Set(ids)]
    if (change.kind !== 'bulk' && unique.length !== 1) return false
    if (
      !unique.length ||
      unique.some((id) => !bills?.some((bill) => bill.id === id && bill.status === 'pending'))
    )
      return false

    const release = guard.acquire('bill', unique)
    if (!release) return false
    notices.clear(unique)
    const saving: Saves = {}
    for (const id of unique) {
      saving[id] = { kind: change.kind, pending: true }
    }
    setStates((old) => ({ ...old, ...saving }))
    const results = new Map<string, Bill>()
    const finished: Saves = {}
    let reconcile = false

    function fail(id: string, error: unknown) {
      const known = error instanceof MockApiError
      if (known && (error.code === 'ALREADY_DECIDED' || error.code === 'NOT_FOUND')) reconcile = true
      finished[id] = {
        kind: change.kind,
        pending: false,
        retryable: known && error.retryable,
        message: known ? en.errors[error.code] : en.unexpected,
      }
    }

    try {
      if (change.kind === 'bulk') {
        for (const result of await approveBills(unique)) {
          if (result.ok) results.set(result.id, result.bill)
          else fail(result.id, result.error)
        }
      } else {
        results.set(unique[0], await saveOne(unique[0], change))
      }
    } catch (error) {
      for (const id of unique) fail(id, error)
    } finally {
      if (results.size) {
        void client.cancelQueries({ queryKey: billsKey })
        client.setQueryData<Bill[]>(billsKey, (old) => old?.map((bill) => results.get(bill.id) ?? bill))
      }
      for (const id of unique) {
        if (results.has(id)) finished[id] = undefined
      }
      setStates((old) => ({ ...old, ...finished }))
      release()
      if (reconcile) void client.invalidateQueries({ queryKey: billsKey })
    }
    const id = unique[0]
    if (change.kind === 'bulk') {
      const failed = unique.length - results.size
      const retry = states[id]?.kind === 'bulk'
      notices.show(unique, en.bulkResult({ approved: results.size, failed, retry }), failed > 0)
    } else if (!results.size) {
      notices.show(unique, en.saveFailed[change.kind]({ id }), true)
    } else {
      notices.show(unique, change.kind === 'edit' ? en.saved : en.billSaved[change.kind]({ id }))
    }
    return results.size === unique.length
  }

  return { states, save, clear }
}

export type BillSaves = ReturnType<typeof useBillSaves>
