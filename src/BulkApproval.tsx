import * as Dialog from '@radix-ui/react-dialog'
import { motion } from 'motion/react'
import { useState } from 'react'
import type { Bill } from '../mock-api'
import type { BillSaves } from './useBillSaves'
import { money, risky } from './bills'
import { en } from './en'
import { focusIfLost } from './focus'

type Props = {
  selected: Bill[]
  saves: BillSaves
  clear: () => void
}

export function BulkApproval({ selected, saves, clear }: Props) {
  const [confirm, setConfirm] = useState(false)
  const fresh: string[] = []
  const retry: string[] = []
  let busy = 0
  for (const bill of selected) {
    const state = saves.states[bill.id]
    if (!state) fresh.push(bill.id)
    else if (state.pending) busy++
    else if (state.retryable && state.kind === 'bulk') retry.push(bill.id)
  }
  const batch = selected.filter((bill) => fresh.includes(bill.id))
  const total = money.format(batch.reduce((sum, bill) => sum + bill.total, 0))
  const risk = batch.filter(risky).length

  return (
    <motion.div className="selection" initial={{ y: 10, scale: 0.98 }} animate={{ y: 0, scale: 1 }}>
      <span role="status">{en.selected({ count: selected.length })}</span>
      <button onClick={clear}>{en.clear}</button>
      {busy > 0 && <span role="status">{en.saving}</span>}
      {retry.length > 0 && (
        <button
          ref={focusIfLost}
          className="primary"
          onClick={() => void saves.save(retry, { kind: 'bulk' })}
        >
          {en.retryFailed({ count: retry.length })}
        </button>
      )}
      {!!fresh.length && (
        <Dialog.Root open={confirm} onOpenChange={setConfirm}>
          <Dialog.Trigger className="primary">{en.approveCount({ count: fresh.length })}</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="veil" />
            <Dialog.Content asChild>
              <motion.div className="confirm" initial={{ scale: 0.98 }} animate={{ scale: 1 }}>
                <Dialog.Title>{en.approveCount({ count: batch.length })}</Dialog.Title>
                <Dialog.Description>{en.confirmTotal({ total })}</Dialog.Description>
                {risk > 0 && <p className="warning">{en.riskCount({ count: risk })}</p>}
                <ul className="batchItems" tabIndex={batch.length > 4 ? 0 : undefined}>
                  {batch.map((bill) => (
                    <li key={bill.id}>
                      <span>
                        {bill.patient.name}
                        <small>{bill.id}</small>
                      </span>
                      <span>{money.format(bill.total)}</span>
                    </li>
                  ))}
                </ul>
                <div className="actions">
                  <Dialog.Close>{en.cancel}</Dialog.Close>
                  <button
                    className="primary"
                    onClick={() => {
                      setConfirm(false)
                      void saves.save(fresh, { kind: 'bulk' })
                    }}
                  >
                    {en.confirmApproval}
                  </button>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </motion.div>
  )
}
