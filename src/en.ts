import type { BillStatus, RiskFlag } from '../mock-api'

export const en = {
  title: 'Clinic billing review', brand: 'Hebbrix', today: 'Today’s bills',
  loading: 'Loading bills…', error: 'Could not load today’s bills.',
  retry: 'Retry', empty: 'No bills today.', noMatch: 'No bills match your filters.',
  reset: 'Reset filters', search: 'Search patient or bill ID', filters: 'Filter bills',
  pending: 'Pending', approved: 'Approved', rejected: 'Rejected', all: 'All',
  reviewed: 'Reviewed', risk: 'Needs review', patient: 'Patient', visit: 'Visit',
  doctor: 'Doctor', payment: 'Payment', amount: 'Amount', status: 'Status',
  cash: 'Cash', upi: 'UPI', card: 'Card', new: 'New visit', follow_up: 'Follow-up',
  flags: {
    high_amount: 'High amount', possible_duplicate: 'Possible duplicate',
    low_confidence: 'Low confidence', suggested_rule_used: 'Unconfirmed rule',
    missing_info: 'Missing information',
  } satisfies Record<RiskFlag, string>,
  detail: ({ id }: { id: string }) => 'Bill ' + id,
  age: ({ age }: { age: number }) => age + ' years old',
  phoneMissing: 'Phone unavailable', previous: 'Previous visit', close: 'Close',
  notes: 'AI notes', confidence: ({ value }: { value: string }) => value + ' confidence',
  rules: 'Applied rules', removed: 'Rule unavailable or removed',
  rulesLoading: 'Loading rules…', rulesError: 'Could not load rule details.',
  items: 'Line items', description: 'Description', quantity: 'Qty', price: 'Unit price',
  subtotal: 'Subtotal', discount: 'Discount', total: 'Total', reason: 'Rejection reason',
} as const

export type Filter = BillStatus | 'all' | 'risk'
