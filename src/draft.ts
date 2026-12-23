import type { Bill } from '../mock-api'
import { subtotal } from './bills'
import { en } from './en'

export function draftOf(bill: Bill) {
  return {
    discount: String(bill.discount),
    lines: bill.lines.map((line) => ({
      ...line,
      quantity: String(line.quantity),
      unitPrice: String(line.unitPrice),
    })),
  }
}

export type Draft = ReturnType<typeof draftOf>

function integer(value: string) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : NaN
}

export function validate(draft: Draft) {
  const lines = draft.lines.map((line) => ({
    ...line,
    description: line.description.trim(),
    quantity: integer(line.quantity),
    unitPrice: integer(line.unitPrice),
  }))
  const discount = integer(draft.discount)
  const sub = subtotal(lines)
  let error = ''
  if (!lines.length || lines.some((line) => !line.description)) error = en.invalidDescription
  else if (lines.some((line) => !(line.quantity >= 1))) error = en.invalidQty
  else if (!Number.isSafeInteger(sub)) error = en.invalidPrice
  else if (!(discount >= 0 && discount <= sub)) error = en.invalidDiscount
  return { error, lines, discount, sub, total: sub - discount }
}
