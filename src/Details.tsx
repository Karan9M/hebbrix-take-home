import * as Dialog from '@radix-ui/react-dialog'
import { AlertTriangleIcon, MultipleCrossCancelIcon, SparkleAi01Icon } from '@pikaicons/core-free'
import { PikaIcon } from '@pikaicons/react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { getLearnedRules, type Bill } from '../mock-api'
import { date, money, percent, subtotal } from './bills'
import { en } from './en'

export function Flags({ bill }: { bill: Bill }) {
  return bill.ai.riskFlags.map(flag => (
    <span key={flag} className="flag">
      <PikaIcon icon={AlertTriangleIcon} size={15} />{en.flags[flag]}
    </span>
  ))
}

function AppliedRules({ ids }: { ids: string[] }) {
  const rules = useQuery({ queryKey: ['rules'], queryFn: getLearnedRules })
  return (
    <div className="rules">
      <h3>{en.rules}</h3>
      {rules.isPending && <p role="status">{en.rulesLoading}</p>}
      {rules.isError && <p role="alert">{en.rulesError}
        <button disabled={rules.isFetching} onClick={() => void rules.refetch()}>{en.retry}</button>
      </p>}
      {ids.map(id => <p key={id}><b>{id}</b> {rules.data && (rules.data.find(rule => rule.id === id)?.text ?? en.removed)}</p>)}
    </div>
  )
}

export function Details({ bill, close }: { bill: Bill; close: () => void }) {
  const { patient, ai } = bill
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) close() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content asChild aria-describedby={undefined}>
          <motion.article className="drawer" initial={{ x: 32 }} animate={{ x: 0 }}>
            <div className="bar">
              <Dialog.Title>{en.detail({ id: bill.id })}</Dialog.Title>
              <span className={bill.status}>{en[bill.status]}</span>
              <Dialog.Close aria-label={en.close}><PikaIcon icon={MultipleCrossCancelIcon} size={20}/></Dialog.Close>
            </div>
            <div className="body">
              <section>
                <h2>{patient.name}</h2>
                <p>{en.age({ age: patient.age })} · {patient.phone ?? en.phoneMissing}</p>
                <dl>
                  <dt>{en.doctor}</dt><dd>{bill.doctor}</dd>
                  <dt>{en.visit}</dt><dd>{date(bill.visitDate)} · {en[bill.visitType]}</dd>
                  {bill.previousVisitDate && <><dt>{en.previous}</dt><dd>{date(bill.previousVisitDate)}</dd></>}
                  <dt>{en.payment}</dt><dd>{en[bill.paymentMode]}</dd>
                </dl>
              </section>
              {bill.rejectReason && <section><h3>{en.reason}</h3>{bill.rejectReason}</section>}
              <section className="notes">
                <h3><PikaIcon icon={SparkleAi01Icon} size={18} />{en.notes}
                  <small>{en.confidence({ value: percent.format(ai.confidence) })}</small>
                </h3>
                <div className="flex flex-wrap gap-1"><Flags bill={bill} /></div>
                <p>{ai.summary}</p>
                {!!ai.appliedRuleIds.length && <AppliedRules ids={ai.appliedRuleIds} />}
              </section>
              <section>
                <h3>{en.items}</h3>
                <table>
                  <thead><tr><th>{en.description}</th><th>{en.quantity}</th><th>{en.price}</th><th>{en.amount}</th></tr></thead>
                  <tbody>{bill.lines.map(line => (
                    <tr key={line.id}><td>{line.description}</td><td>{line.quantity}</td>
                      <td>{money.format(line.unitPrice)}</td><td>{money.format(line.quantity * line.unitPrice)}</td></tr>
                  ))}</tbody>
                </table>
                <dl>
                  <dt>{en.subtotal}</dt><dd>{money.format(subtotal(bill.lines))}</dd>
                  <dt>{en.discount}</dt><dd>−{money.format(bill.discount)}</dd>
                  <dt><strong>{en.total}</strong></dt><dd><strong>{money.format(bill.total)}</strong></dd>
                </dl>
              </section>
            </div>
          </motion.article>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

