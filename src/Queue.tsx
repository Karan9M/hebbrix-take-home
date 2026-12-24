import { useRef, useState } from 'react'
import {
  AlertTriangleIcon,
  CalendarIcon,
  CheckTickCircleIcon,
  ClockIcon,
  ChevronRightIcon,
  SearchIcon,
  CreditCardIcon,
  QrIcon,
  WalletIcon,
} from '@pikaicons/core-free'
import { PikaIcon } from '@pikaicons/react'
import { motion } from 'motion/react'
import type { Bill } from '../mock-api'
import { filterBills, money, risky } from './bills'
import { en, locale, type Filter } from './en'
import { Details, Flags } from './Details'
import type { BillSaves } from './useBillSaves'
import { BulkApproval } from './BulkApproval'

const paymentIcons = { card: CreditCardIcon, upi: QrIcon, cash: WalletIcon }
const filters: Filter[] = ['pending', 'risk', 'approved', 'rejected', 'all']
const day = new Intl.DateTimeFormat(locale, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export function BillsHeading({ bills }: { bills?: Bill[] }) {
  const pending = bills?.filter((bill) => bill.status === 'pending').length ?? 0
  return (
    <div className="heading">
      <div>
        <h1>{en.today}</h1>
        <div className="date">
          <PikaIcon icon={CalendarIcon} size={15} />
          {day.format(new Date())}
        </div>
      </div>
      {bills && (
        <div className="counts">
          <span>
            <PikaIcon icon={ClockIcon} size={17} />
            <b>{pending}</b> {en.pending}
          </span>
          <span className="warning">
            <PikaIcon icon={AlertTriangleIcon} size={17} />
            <b>{bills.filter(risky).length}</b> {en.risk}
          </span>
          <span>
            <PikaIcon icon={CheckTickCircleIcon} size={17} />
            <b>{bills.length - pending}</b> {en.reviewed}
          </span>
        </div>
      )}
    </div>
  )
}

export function Queue({ bills, saves }: { bills: Bill[]; saves: BillSaves }) {
  const [filter, setFilter] = useState<Filter>('pending')
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState<string>()
  const [selection, setSelection] = useState<string[]>([])
  const activeRow = useRef<HTMLButtonElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const active = bills.find((bill) => bill.id === openId)
  const visible = filterBills(bills, filter, search)
  const queueComplete = filter === 'pending' && !search.trim() && !visible.length
  const eligible = visible.filter((bill) => {
    const state = saves.states[bill.id]
    return (
      bill.status === 'pending' && (!state || (!state.pending && state.retryable && state.kind === 'bulk'))
    )
  })
  const selected = visible.filter((bill) => {
    const state = saves.states[bill.id]
    const awaitingBulk = state?.pending && state.kind === 'bulk'
    return selection.includes(bill.id) && (awaitingBulk || eligible.includes(bill))
  })
  const allChecked = eligible.length > 0 && eligible.every((bill) => selection.includes(bill.id))

  function selectAll() {
    setSelection(allChecked ? [] : eligible.map((bill) => bill.id))
  }

  return (
    <>
      <BillsHeading bills={bills} />
      <div className="toolbar">
        <div role="group" aria-label={en.filters} className="filters">
          {filters.map((key) => (
            <button
              key={key}
              aria-pressed={filter === key}
              onClick={() => {
                setSelection([])
                setFilter(key)
              }}
            >
              {filter === key && <motion.span layoutId="filter" className="highlight" />}
              <span className="relative">
                {key === 'risk' ? (
                  <>
                    <span className="fullLabel">{en.risk}</span>
                    <span className="shortLabel">{en.flagged}</span>
                  </>
                ) : (
                  en[key]
                )}
              </span>
            </button>
          ))}
        </div>
        <label className="search">
          <PikaIcon icon={SearchIcon} size={18} />
          <input
            type="search"
            ref={searchInput}
            aria-label={en.search}
            placeholder={en.search}
            value={search}
            onChange={(event) => {
              setSelection([])
              setSearch(event.target.value)
            }}
          />
        </label>
      </div>
      {selected.length > 0 && (
        <BulkApproval selected={selected} saves={saves} clear={() => setSelection([])} />
      )}
      <div className="panel ledger">
        <div className="row labels" hidden={!visible.length}>
          <label className="check">
            <input
              type="checkbox"
              checked={allChecked}
              disabled={!eligible.length}
              ref={(node) => {
                if (node)
                  node.indeterminate = !allChecked && eligible.some((bill) => selection.includes(bill.id))
              }}
              onChange={selectAll}
              aria-label={en.selectAll}
            />
            <span>{en.selectAll}</span>
          </label>
          <span>{en.patient}</span>
          <span>{en.doctor}</span>
          <span>{en.payment}</span>
          <span>{en.status}</span>
          <span className="text-right">{en.amount}</span>
        </div>
        {visible.map((bill) => (
          <div className="row record" key={bill.id}>
            <label className="check">
              <input
                type="checkbox"
                checked={selected.includes(bill)}
                disabled={!eligible.includes(bill)}
                aria-label={en.select({ id: bill.id })}
                onChange={(event) =>
                  setSelection(
                    event.target.checked ? [...selection, bill.id] : selection.filter((id) => id !== bill.id),
                  )
                }
              />
            </label>
            <div className="identity">
              <div>
                <button
                  className="patient"
                  ref={(node) => {
                    if (node && openId === bill.id) activeRow.current = node
                  }}
                  onClick={() => setOpenId(bill.id)}
                  aria-haspopup="dialog"
                >
                  {bill.patient.name}
                  <small>{bill.id}</small>
                </button>
              </div>
            </div>
            <div className="doctor">
              {bill.doctor.split(' (')[0]}
              <small>{en[bill.visitType]}</small>
            </div>
            <span className="payment">
              <PikaIcon icon={paymentIcons[bill.paymentMode]} size={16} />
              {en[bill.paymentMode]}
            </span>
            <div className="status">
              <span className={risky(bill) && filter !== 'all' ? 'sr-only' : bill.status}>
                {en[bill.status]}
              </span>
              <Flags bill={bill} />
              <SaveStatus bill={bill} saves={saves} />
            </div>
            <strong className="amount">{money.format(bill.total)}</strong>
            <PikaIcon icon={ChevronRightIcon} size={16} className="arrow" />
          </div>
        ))}
        {!visible.length && (
          <div className="state" role="status">
            {queueComplete ? en.complete : en.noMatch}
            <button
              onClick={() => {
                setFilter('all')
                setSearch('')
              }}
            >
              {queueComplete ? en.showAll : en.reset}
            </button>
          </div>
        )}
      </div>
      {active && (
        <Details
          bill={active}
          approve={() => {
            setSelection((ids) => ids.filter((id) => id !== active.id))
            void saves.save([active.id], { kind: 'approve' })
          }}
          visible={visible}
          navigate={setOpenId}
          saves={saves}
          close={() => setOpenId(undefined)}
          restoreFocus={() => {
            const target = activeRow.current?.isConnected ? activeRow.current : searchInput.current
            target?.focus()
          }}
        />
      )}
    </>
  )
}

function SaveStatus({ bill, saves }: { bill: Bill; saves: BillSaves }) {
  const state = saves.states[bill.id]
  if (!state) return null
  if (state.pending) return <small role="status">{en.saving}</small>
  const { kind } = state
  return (
    <small className="feedback" role="alert">
      {state.message}
      {state.retryable && (kind === 'bulk' || kind === 'approve') && (
        <button onClick={() => void saves.save([bill.id], { kind })}>{en.retry}</button>
      )}
    </small>
  )
}
