import { useRef, useState } from 'react'
import {
  AlertTriangleIcon,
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
import { en, type Filter } from './en'
import { Details, Flags } from './Details'
import type { BillSaves } from './useBillSaves'
import { BulkApproval } from './BulkApproval'

const paymentIcons = { card: CreditCardIcon, upi: QrIcon, cash: WalletIcon }
const filters: Filter[] = ['pending', 'risk', 'approved', 'rejected', 'all']

export function Queue({ bills, saves }: { bills: Bill[]; saves: BillSaves }) {
  const [filter, setFilter] = useState<Filter>('pending')
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState<string>()
  const [selection, setSelection] = useState<string[]>([])
  const opener = useRef<HTMLButtonElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const active = bills.find((bill) => bill.id === openId)
  const visible = filterBills(bills, filter, search)
  const pending = bills.filter((bill) => bill.status === 'pending').length
  const risk = bills.filter(risky).length
  const eligible = visible.filter((bill) => {
    const state = saves.states[bill.id]
    return (
      bill.status === 'pending' && (!state || (!state.pending && state.retryable && state.kind === 'bulk'))
    )
  })
  const selected = visible.filter((bill) => bill.status === 'pending' && selection.includes(bill.id))
  const allChecked = eligible.length > 0 && eligible.every((bill) => selection.includes(bill.id))

  function selectAll() {
    setSelection(allChecked ? [] : eligible.map((bill) => bill.id))
  }

  return (
    <>
      <div className="heading">
        <h1>{en.today}</h1>
        <div className="counts">
          <span>
            <b>{pending}</b> {en.pending}
          </span>
          <span>
            <b>{bills.length - pending}</b> {en.reviewed}
          </span>
          <span className="warning">
            <PikaIcon icon={AlertTriangleIcon} size={16} />
            <b>{risk}</b> {en.risk}
          </span>
        </div>
      </div>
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
              <span className="relative">{en[key]}</span>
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
      <div className="panel">
        <div className="row labels">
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
              <span aria-hidden="true" className={'avatar tone' + (Number(bill.id.slice(-2)) % 5)}>
                {bill.patient.name
                  .split(' ')
                  .map((word) => word[0])
                  .join('')}
              </span>
              <div>
                <button
                  className="patient"
                  onClick={(event) => {
                    opener.current = event.currentTarget
                    setOpenId(bill.id)
                  }}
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
              <PikaIcon icon={paymentIcons[bill.paymentMode]} size={17} />
              {en[bill.paymentMode]}
            </span>
            <div className="status">
              {(!risky(bill) || filter === 'all') && <span className={bill.status}>{en[bill.status]}</span>}
              <Flags bill={bill} />
              <SaveStatus bill={bill} saves={saves} />
            </div>
            <strong className="amount">{money.format(bill.total)}</strong>
            <PikaIcon icon={ChevronRightIcon} size={16} className="arrow" />
          </div>
        ))}
        {!visible.length && (
          <div className="state">
            {en.noMatch}
            <button
              onClick={() => {
                setFilter('all')
                setSearch('')
              }}
            >
              {en.reset}
            </button>
          </div>
        )}
      </div>
      {active && (
        <Details
          bill={active}
          saves={saves}
          close={() => setOpenId(undefined)}
          restoreFocus={() => {
            const target = opener.current?.isConnected ? opener.current : searchInput.current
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
