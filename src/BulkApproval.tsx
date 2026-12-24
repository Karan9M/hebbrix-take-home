import * as Dialog from '@radix-ui/react-dialog'
import { motion } from 'motion/react'
import { useState } from 'react'
import type { Bill } from '../mock-api'
import type { BillSaves } from './useBillSaves'
import { money, risky } from './bills'
import { en } from './en'
import { focusIfLost } from './focus'
import { Flags } from './Details'

type Props = {
  selected: Bill[]
  saves: BillSaves
  clear: () => void
}

export function BulkApproval({ selected, saves, clear }: Props) {
  const [confirm, setConfirm] = useState(false)
  // Saving empties the fresh selection immediately. Keep the reviewed items
  // and Radix's modal shield mounted until the exit animation completes.
  const [exiting, setExiting] = useState<Bill[] | null>(null)
  const fresh: string[] = []
  const retry: string[] = []
  let busy = 0
  for (const bill of selected) {
    const state = saves.states[bill.id]
    if (!state) fresh.push(bill.id)
    else if (state.pending) busy++
    else if (state.retryable && state.kind === 'bulk') retry.push(bill.id)
  }
  const batch = exiting ?? selected.filter((bill) => fresh.includes(bill.id))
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
      {(fresh.length > 0 || exiting) && (
        <Dialog.Root open={confirm} onOpenChange={exiting ? undefined : setConfirm}>
          {!exiting && (
            <Dialog.Trigger className="primary">{en.approveCount({ count: fresh.length })}</Dialog.Trigger>
          )}
          <Dialog.Portal>
            <Dialog.Overlay asChild>
              <motion.div
                className="veil"
                style={{ animation: 'none' }}
                variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
                initial="hidden"
                animate={exiting ? 'hidden' : 'visible'}
                transition={{ duration: 0.18 }}
                onAnimationComplete={(variant) => {
                  if (variant === 'hidden') {
                    setConfirm(false)
                    setExiting(null)
                  }
                }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild>
              <motion.div
                className="confirm"
                initial={{ scale: 0.98 }}
                animate={{ scale: exiting ? 0.98 : 1, opacity: exiting ? 0 : 1 }}
                transition={{ duration: 0.16 }}
              >
                <Dialog.Title>{en.approveCount({ count: batch.length })}</Dialog.Title>
                <Dialog.Description>{en.confirmTotal({ total })}</Dialog.Description>
                {risk > 0 && <p className="warning">{en.riskCount({ count: risk })}</p>}
                <ul className="batchItems" tabIndex={batch.length > 4 || risk > 0 ? 0 : undefined}>
                  {batch.map((bill) => (
                    <li key={bill.id}>
                      <span className="batchPatient">
                        {bill.patient.name}
                        <small>{bill.id}</small>
                      </span>
                      <span>{money.format(bill.total)}</span>
                      {risky(bill) && (
                        <span className="batchFlags">
                          <Flags bill={bill} />
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="actions">
                  <Dialog.Close disabled={!!exiting}>{en.cancel}</Dialog.Close>
                  <button
                    className="primary"
                    disabled={!!exiting}
                    onClick={() => {
                      setExiting(batch)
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
