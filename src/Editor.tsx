import { DeleteDustbin01Icon, PlusIcon } from '@pikaicons/core-free'
import { PikaIcon } from '@pikaicons/react'
import { money } from './bills'
import { validate, type Draft } from './draft'
import { en } from './en'

export function Editor({ draft, update }: { draft: Draft; update: (next: Draft) => void }) {
  const { sub, total, error } = validate(draft)
  const { lines } = draft

  return (
    <>
      <h3>{en.items}</h3>
      {lines.map((line) => (
        <div key={line.id} className="editLine">
          {(['description', 'quantity', 'unitPrice'] as const).map((field) => (
            <label key={field}>
              {field === 'unitPrice' ? en.price : en[field]}
              <input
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
            onClick={() => update({ ...draft, lines: lines.filter((item) => item !== line) })}
          >
            <PikaIcon icon={DeleteDustbin01Icon} size={18} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          update({
            ...draft,
            lines: [...lines, { id: crypto.randomUUID(), description: '', quantity: '1', unitPrice: '0' }],
          })
        }
      >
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
        <dd>{Number.isSafeInteger(sub) ? money.format(sub) : '—'}</dd>
        <dt>{en.total}</dt>
        <dd>{error ? '—' : money.format(total)}</dd>
      </dl>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </>
  )
}
