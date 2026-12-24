import type { Bill, BillLine } from '../mock-api'
import { locale, type Filter } from './en'

export const billsKey = ['bills'] as const
export const money = new Intl.NumberFormat(locale, {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})
export const percent = new Intl.NumberFormat(locale, { style: 'percent' })
const calendar = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })

export function date(value?: string) {
  return calendar.format(value ? new Date(value + 'T00:00:00') : new Date())
}

export function subtotal(lines: BillLine[]) {
  return lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
}

export function risky(bill: Bill) {
  return bill.status === 'pending' && bill.ai.riskFlags.length > 0
}

export function filterBills(bills: Bill[], filter: Filter, search: string) {
  const term = search.trim().toLowerCase()
  return bills
    .filter((bill) => {
      const matches = filter === 'all' || filter === bill.status || (filter === 'risk' && risky(bill))
      return matches && [bill.patient.name, bill.id].some((value) => value.toLowerCase().includes(term))
    })
    .sort((a, b) => Number(risky(b)) - Number(risky(a)))
}
