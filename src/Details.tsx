import * as Dialog from '@radix-ui/react-dialog'
import {
  AlertTriangleIcon,
  AlertCircleIcon,
  CopyIcon,
  BulbOnIcon,
  UserCircleIcon,
  MultipleCrossCancelIcon,
  SparkleAi01Icon,
} from '@pikaicons/core-free'
import { PikaIcon } from '@pikaicons/react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import type { Bill } from '../mock-api'
import { rulesQuery } from './queryClient'
import { date, money, percent, subtotal } from './bills'
import { en } from './en'
import { useState } from 'react'
import { PencilEditIcon, CheckTickCircleIcon } from '@pikaicons/core-free'
import { Editor } from './Editor'
import { Skeleton } from './Skeleton'
import { draftOf, validate } from './draft'
import type { BillSaves } from './useBillSaves'

const flagIcons = {
  possible_duplicate: CopyIcon,
  high_amount: AlertTriangleIcon,
  missing_info: UserCircleIcon,
  suggested_rule_used: BulbOnIcon,
  low_confidence: AlertCircleIcon,
}

export function Flags({ bill }: { bill: Bill }) {
  return bill.ai.riskFlags.map((flag) => (
    <span key={flag} className={'flag ' + flag}>
      <PikaIcon icon={flagIcons[flag]} size={15} />
      {en.flags[flag]}
    </span>
  ))
}

function AppliedRules({ ids }: { ids: string[] }) {
  const rules = useQuery(rulesQuery)
  return (
    <div className="rules">
      <h3>{en.rules}</h3>
      {rules.isPending && <Skeleton screen="applied" />}
      {rules.isError && (
        <p role="alert">
          {en.rulesError}
          <button disabled={rules.isFetching} onClick={() => void rules.refetch()}>
            {en.retry}
          </button>
        </p>
      )}
      {!rules.isPending &&
        ids.map((id) => (
          <p key={id}>
            <b>{id}</b> {rules.data && (rules.data.find((rule) => rule.id === id)?.text ?? en.removed)}
          </p>
        ))}
    </div>
  )
}

type Props = { bill: Bill; close: () => void; saves: BillSaves; restoreFocus: () => void }

export function Details({ bill, close, saves, restoreFocus }: Props) {
  const { patient } = bill
  const [mode, setMode] = useState<'view' | 'reject' | 'edit'>('view')
  const [draft, setDraft] = useState(() => draftOf(bill))
  const [reason, setReason] = useState('')
  const [saved, setSaved] = useState(false)
  const state = saves.states[bill.id]
  const busy = state?.pending
  const failure = state && !state.pending ? state : undefined
  const editable = bill.status === 'pending'
  const invalid = mode === 'edit' ? !!validate(draft).error : !reason.trim()

  function cancel(exit: boolean) {
    if (mode !== 'view') {
      if (busy) return
      const dirty = reason.length > 0 || JSON.stringify(draft) !== JSON.stringify(draftOf(bill))
      if (dirty && !window.confirm(en.discard)) return
      saves.clear(bill.id)
      setDraft(draftOf(bill))
      setReason('')
      setMode('view')
    }
    if (exit) close()
  }

  async function submit() {
    if (invalid || busy || mode === 'view') return
    const { discount, lines } = validate(draft)
    const success = await saves.save(
      [bill.id],
      mode === 'edit' ? { kind: 'edit', discount, lines } : { kind: 'reject', reason: reason.trim() },
    )
    if (success) {
      setMode('view')
      setSaved(mode === 'edit')
    }
  }

  function start(next: 'edit' | 'reject') {
    saves.clear(bill.id)
    setSaved(false)
    setDraft(draftOf(bill))
    setMode(next)
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) cancel(true)
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content
          asChild
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            restoreFocus()
          }}
        >
          <motion.article className="drawer" initial={{ x: 32 }} animate={{ x: 0 }}>
            <div className="bar">
              <Dialog.Title>{en.detail({ id: bill.id })}</Dialog.Title>
              <span role="status" className={bill.status}>
                {en[bill.status]}
              </span>
              <Dialog.Close disabled={busy && mode !== 'view'} aria-label={en.close}>
                <PikaIcon icon={MultipleCrossCancelIcon} size={20} />
              </Dialog.Close>
            </div>
            <div className="body" key={mode}>
              {editable && mode !== 'view' ? (
                <fieldset disabled={busy}>
                  <h2>{patient.name}</h2>
                  {mode === 'edit' ? (
                    <Editor
                      draft={draft}
                      update={(next) => {
                        saves.clear(bill.id)
                        setDraft(next)
                      }}
                    />
                  ) : (
                    <label>
                      {en.reason}
                      <textarea
                        autoFocus
                        rows={5}
                        required
                        value={reason}
                        onChange={(event) => {
                          saves.clear(bill.id)
                          setReason(event.target.value)
                        }}
                      />
                      {invalid && <span>{en.reasonRequired}</span>}
                    </label>
                  )}
                </fieldset>
              ) : (
                <BillSummary bill={bill} />
              )}
            </div>
            {editable && (
              <footer>
                <span className="sr-only" role="status">
                  {busy && en.saving}
                </span>
                {failure && (
                  <p className="error" role="alert">
                    {failure.message}
                  </p>
                )}
                {saved && !state && <p role="status">{en.saved}</p>}
                <div className="actions">
                  {mode === 'view' ? (
                    <>
                      <button disabled={busy} onClick={() => start('edit')}>
                        <PikaIcon icon={PencilEditIcon} size={16} />
                        {en.edit}
                      </button>
                      <button className="danger" disabled={busy} onClick={() => start('reject')}>
                        {en.reject}
                      </button>
                      <button
                        className="primary"
                        disabled={busy || failure?.retryable === false}
                        onClick={() => void saves.save([bill.id], { kind: 'approve' })}
                      >
                        <PikaIcon icon={CheckTickCircleIcon} size={17} />
                        {busy ? en.saving : failure ? en.retry : en.approve}
                      </button>
                    </>
                  ) : (
                    <>
                      <button disabled={busy} onClick={() => cancel(false)}>
                        {en.cancel}
                      </button>
                      <button
                        className={mode === 'edit' ? 'primary' : 'destructive'}
                        disabled={busy || invalid || failure?.retryable === false}
                        onClick={() => void submit()}
                      >
                        {busy ? en.saving : failure ? en.retry : mode === 'edit' ? en.save : en.confirmReject}
                      </button>
                    </>
                  )}
                </div>
              </footer>
            )}
          </motion.article>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function BillSummary({ bill }: { bill: Bill }) {
  const { patient, ai } = bill
  return (
    <>
      <section>
        <h2>{patient.name}</h2>
        <p>
          {en.age({ age: patient.age })} · {patient.phone ?? en.phoneMissing}
        </p>
        <dl>
          <dt>{en.doctor}</dt>
          <dd>{bill.doctor}</dd>
          <dt>{en.visit}</dt>
          <dd>
            {date(bill.visitDate)} · {en[bill.visitType]}
          </dd>
          {bill.previousVisitDate && (
            <>
              <dt>{en.previous}</dt>
              <dd>{date(bill.previousVisitDate)}</dd>
            </>
          )}
          <dt>{en.payment}</dt>
          <dd>{en[bill.paymentMode]}</dd>
        </dl>
      </section>
      {bill.rejectReason && (
        <section>
          <h3>{en.reason}</h3>
          {bill.rejectReason}
        </section>
      )}
      <section className="notes">
        <h3>
          <PikaIcon icon={SparkleAi01Icon} size={18} />
          {en.notes}
          <small>{en.confidence({ value: percent.format(ai.confidence) })}</small>
        </h3>
        <div className="flex flex-wrap gap-1">
          <Flags bill={bill} />
        </div>
        <p>{ai.summary}</p>
        {!!ai.appliedRuleIds.length && <AppliedRules ids={ai.appliedRuleIds} />}
      </section>
      <section>
        <h3>{en.items}</h3>
        <table>
          <thead>
            <tr>
              <th>{en.description}</th>
              <th>{en.quantity}</th>
              <th>{en.price}</th>
              <th>{en.amount}</th>
            </tr>
          </thead>
          <tbody>
            {bill.lines.map((line) => (
              <tr key={line.id}>
                <td>{line.description}</td>
                <td>{line.quantity}</td>
                <td>{money.format(line.unitPrice)}</td>
                <td>{money.format(line.quantity * line.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl>
          <dt>{en.subtotal}</dt>
          <dd>{money.format(subtotal(bill.lines))}</dd>
          <dt>{en.discount}</dt>
          <dd>−{money.format(bill.discount)}</dd>
          <dt>
            <strong>{en.total}</strong>
          </dt>
          <dd>
            <strong>{money.format(bill.total)}</strong>
          </dd>
        </dl>
      </section>
    </>
  )
}
