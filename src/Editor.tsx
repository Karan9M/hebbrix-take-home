import { DeleteDustbin01Icon, PlusIcon } from '@pikaicons/core-free'
import { PikaIcon } from '@pikaicons/react'
import { money } from './bills'
import type { Draft, validate } from './draft'
import { en } from './en'
import { useRef, useState } from 'react'

// Session-local IDs also work on a phone accessing the dev server over HTTP.
let nextLineId = 0

type Props = {
  draft: Draft
  validation: ReturnType<typeof validate>
  update: (next: Draft) => void
}

export function Editor({ draft, validation, update }: Props) {
  const { sub, total, error, lines: parsed } = validation
  const { lines } = draft
  const [focusId, setFocusId] = useState(lines[0]?.id)
  const addButton = useRef<HTMLButtonElement>(null)

  function addLine() {
    nextLineId += 1
    const id = 'draft-' + nextLineId
    setFocusId(id)
    update({ ...draft, lines: [...lines, { id, description: '', quantity: '1', unitPrice: '0' }] })
  }

  return (
    <>
      <h3>{en.items}</h3>
      {lines.map((line, index) => {
        const amount = parsed[index].unitPrice * parsed[index].quantity
        return (
          <div
            key={line.id}
            className="editLine"
            role="group"
            aria-label={en.lineNumber({ number: index + 1 })}
          >
            {(['description', 'quantity', 'unitPrice'] as const).map((field) => (
              <label key={field}>
                {field === 'unitPrice' ? en.price : en[field]}
                <input
                  autoFocus={field === 'description' && focusId === line.id}
                  inputMode={field === 'description' ? 'text' : 'numeric'}
                  value={line[field]}
                  onChange={(event) =>
                    update({
                      ...draft,
                      lines: lines.map((item) =>
                        item === line ? { ...line, [field]: event.target.value } : item,
                      ),
                    })
                  }
                />
              </label>
            ))}
            <button
              type="button"
              disabled={lines.length === 1}
              aria-label={en.removeLine({ name: line.description })}
              onClick={() => {
                update({ ...draft, lines: lines.filter((item) => item !== line) })
                addButton.current?.focus()
              }}
            >
              <PikaIcon icon={DeleteDustbin01Icon} size={18} />
            </button>
            <small>
              {en.lineTotal({
                amount:
                  Number.isSafeInteger(amount) && parsed[index].quantity > 0
                    ? money.format(amount)
                    : en.unavailable,
              })}
            </small>
          </div>
        )
      })}
      <button ref={addButton} type="button" onClick={addLine}>
        <PikaIcon icon={PlusIcon} size={16} />
        {en.addLine}
      </button>
      <label className="discount">
        {en.discount}
        <input
          inputMode="numeric"
          value={draft.discount}
          onChange={(event) => update({ ...draft, discount: event.target.value })}
        />
      </label>
      <dl aria-live="polite">
        <dt>{en.subtotal}</dt>
        <dd>{Number.isSafeInteger(sub) ? money.format(sub) : en.unavailable}</dd>
        <dt>{en.total}</dt>
        <dd>{error ? en.unavailable : money.format(total)}</dd>
      </dl>
    </>
  )
}
