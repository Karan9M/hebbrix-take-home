import type { BillStatus, RiskFlag } from '../mock-api'

export const en = {
  approve: 'Approve', reject: 'Reject', edit: 'Edit', save: 'Save changes', cancel: 'Cancel',
  confirmReject: 'Reject bill', saving: 'Saving…', saved: 'Changes saved. Approval is still required.',
  addLine: 'Add line', removeLine: ({ name }: { name: string }) => 'Remove line ' + name,
  invalidDescription: 'Enter a description for every line.',
  invalidQty: 'Use whole quantities of 1 or more.',
  invalidPrice: 'Use nonnegative whole rupees and check the subtotal.',
  invalidDiscount: 'Enter a whole rupee discount between zero and the subtotal.',
  discard: 'Discard unsaved changes?', reasonRequired: 'Enter a reason to reject this bill.',
  errors: {
    NETWORK: 'Could not save. Please retry.',
    DUPLICATE: 'A save is in progress. Check the bill again.',
    ALREADY_DECIDED: 'This bill was already reviewed. Refreshing bills…',
    NOT_FOUND: 'Bill unavailable. Refreshing bills…',
    INVALID: 'Check the bill details and correct your changes.',
  },
  unexpected: 'Could not verify the save. Check the bill before continuing.',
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
