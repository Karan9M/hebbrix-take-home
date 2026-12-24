import * as Dialog from '@radix-ui/react-dialog'
import {
  AlertTriangleIcon,
  AlertCircleIcon,
  CopyIcon,
  BulbOnIcon,
  UserCircleIcon,
  MultipleCrossCancelIcon,
  SparkleAi01Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MedicalFileIcon,
  PencilEditIcon,
  CheckTickCircleIcon,
} from '@pikaicons/core-free'
import { PikaIcon } from '@pikaicons/react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import type { Bill } from '../mock-api'
import { rulesQuery } from './queryClient'
import { date, money, percent, subtotal } from './bills'
import { en } from './en'
import { useLayoutEffect, useRef, useState } from 'react'
import { useToasts } from './Toasts'
import { focusIfLost } from './focus'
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

type Props = {
  bill: Bill
  approve: () => void
  visible: Bill[]
  navigate: (id: string) => void
  close: () => void
  restoreFocus: () => void
  saves: BillSaves
}

export function Details({ bill, approve, visible, navigate, close, saves, restoreFocus }: Props) {
  const { patient } = bill
  const notices = useToasts()
  const [closing, setClosing] = useState(false)
  const [discardTarget, setDiscardTarget] = useState<'close' | 'view' | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  // Keep the queue position even when approval removes a row from the pending filter.
  const [order] = useState(() => visible.map((item) => item.id))
  const position = order.indexOf(bill.id)
  const [mode, setMode] = useState<'view' | 'reject' | 'edit'>('view')
  const [draft, setDraft] = useState(() => draftOf(bill))
  const [reason, setReason] = useState('')
  const [saved, setSaved] = useState(false)
  const state = saves.states[bill.id]
  const busy = state?.pending
  const failure = state && !state.pending ? state : undefined
  const editable = bill.status === 'pending'
  const validation = validate(draft)
  const invalid = mode === 'edit' ? !!validation.error : !reason.trim()

  useLayoutEffect(() => {
    if (saved) focusIfLost(editButton.current)
  }, [saved])

  function cancel(target: 'close' | 'view') {
    if (mode === 'view') {
      setClosing(true)
      return
    }
    if (busy) return
    const dirty = reason.length > 0 || JSON.stringify(draft) !== JSON.stringify(draftOf(bill))
    if (dirty) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setDiscardTarget(target)
    } else discard(target)
  }

  function discard(target: 'close' | 'view') {
    saves.clear(bill.id)
    setDiscardTarget(null)
    if (target === 'close') setClosing(true)
    else {
      setReason('')
      setMode('view')
    }
  }

  function move(offset: number) {
    notices.clear([bill.id])
    setSaved(false)
    setReason('')
    navigate(order[position + offset])
  }

  async function submit() {
    if (invalid || busy || mode === 'view') return
    const { discount, lines } = validation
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
        if (!open) cancel('close')
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={closing ? 'veil leaving' : 'veil'} />
        <Dialog.Content
          asChild
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            restoreFocus()
          }}
        >
          <motion.article
            className="drawer"
            initial={{ x: '104%' }}
            animate={closing ? 'closed' : 'open'}
            variants={{
              open: { x: 0, transition: { duration: 0.32, ease: [0.2, 0.85, 0.24, 1] } },
              closed: { x: '104%', transition: { duration: 0.17, ease: [0.4, 0, 0.8, 0.4] } },
            }}
            onAnimationComplete={(variant) => {
              if (variant === 'closed') close()
            }}
            inert={closing}
          >
            <div className="bar">
              <Dialog.Title aria-live="polite">
                <PikaIcon icon={MedicalFileIcon} size={18} />
                {en.detail({ id: bill.id })}
              </Dialog.Title>
              <span className={bill.status}>
                {en[bill.status]}
              </span>
              <div className="steps">
                {mode === 'view' && order.length > 1 && (
                  <>
                    <button
                      aria-label={en.previousBill}
                      title={en.previousBill}
                      disabled={position === 0}
                      onClick={() => move(-1)}
                    >
                      <PikaIcon icon={ChevronLeftIcon} size={18} />
                    </button>
                    <button
                      aria-label={en.nextBill}
                      title={en.nextBill}
                      disabled={position === order.length - 1}
                      onClick={() => move(1)}
                    >
                      <PikaIcon icon={ChevronRightIcon} size={18} />
                    </button>
                  </>
                )}
              </div>
              <Dialog.Close disabled={busy && mode !== 'view'} aria-label={en.close}>
                <PikaIcon icon={MultipleCrossCancelIcon} size={20} />
              </Dialog.Close>
            </div>
            {/* Keep notifications inside Radix's focus and accessibility boundary. */}
            <div ref={closing ? undefined : notices.mount} />
            <div className="body" key={bill.id + mode}>
              {editable && mode !== 'view' ? (
                <fieldset disabled={busy}>
                  <h2>{patient.name}</h2>
                  {mode === 'edit' ? (
                    <Editor
                      draft={draft}
                      validation={validation}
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
                {mode === 'edit' && validation.error && (
                  <p className="error" role="alert">
                    {validation.error}
                  </p>
                )}
                <div className="actions">
                  {mode === 'view' ? (
                    <>
                      <button ref={editButton} disabled={busy} onClick={() => start('edit')}>
                        <PikaIcon icon={PencilEditIcon} size={16} />
                        {en.edit}
                      </button>
                      <button className="danger" disabled={busy} onClick={() => start('reject')}>
                        {en.reject}
                      </button>
                      <button
                        className="primary"
                        ref={failure?.retryable ? focusIfLost : undefined}
                        disabled={busy || failure?.retryable === false}
                        onClick={approve}
                      >
                        <PikaIcon icon={CheckTickCircleIcon} size={17} />
                        {busy ? en.saving : failure ? en.retry : en.approve}
                      </button>
                    </>
                  ) : (
                    <>
                      <button disabled={busy} onClick={() => cancel('view')}>
                        {en.cancel}
                      </button>
                      {mode === 'edit' && (
                        <span className="editTotal">
                          <small>{en.total}</small>
                          <strong>{validation.error ? en.unavailable : money.format(validation.total)}</strong>
                        </span>
                      )}
                      <button
                        className={mode === 'edit' ? 'primary' : 'destructive'}
                        ref={failure?.retryable ? focusIfLost : undefined}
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
            <Dialog.Root open={discardTarget !== null} onOpenChange={() => setDiscardTarget(null)}>
              <Dialog.Portal>
                <Dialog.Overlay className="veil discardVeil" />
                <Dialog.Content
                  className="confirm discardPrompt"
                  onCloseAutoFocus={(event) => {
                    event.preventDefault()
                    const target = returnFocus.current?.isConnected ? returnFocus.current : editButton.current
                    target?.focus()
                  }}
                >
                  <Dialog.Title>{en.discard}</Dialog.Title>
                  <Dialog.Description>{en.discardDetail({ id: bill.id })}</Dialog.Description>
                  <div className="actions">
                    <Dialog.Close>{en.keepEditing}</Dialog.Close>
                    <button className="destructive" onClick={() => discardTarget && discard(discardTarget)}>
                      {en.discardChanges}
                    </button>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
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
      <section className="patientSummary">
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
        <div className="warnings">
          <Flags bill={bill} />
        </div>
        <p>{ai.summary}</p>
        {!!ai.appliedRuleIds.length && <AppliedRules ids={ai.appliedRuleIds} />}
      </section>
      <section className="charges">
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
          <dd>{money.format(bill.discount ? -bill.discount : 0)}</dd>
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
