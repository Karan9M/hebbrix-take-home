import { PikaIcon } from '@pikaicons/react'
import { RefreshIcon } from '@pikaicons/core-free'
import { useQuery } from '@tanstack/react-query'
import { getTodaysBills } from '../mock-api'
import { en } from './en'

export function App() {
  const bills = useQuery({ queryKey: ['bills'], queryFn: getTodaysBills })

  return (
    <main className="mx-auto max-w-5xl p-6 text-slate-900">
      <h1 className="mb-3 text-2xl font-semibold">{en.title}</h1>
      {bills.isPending && <p role="status">{en.loading}</p>}
      {bills.isError && (
        <div role="alert">
          <p>{en.error}</p>
          <button
            className="flex items-center gap-2 py-3 text-teal-800 underline"
            disabled={bills.isFetching}
            onClick={() => void bills.refetch()}
          >
            <PikaIcon icon={RefreshIcon} size={18} />
            {bills.isFetching ? en.loading : en.retry}
          </button>
        </div>
      )}
      {bills.isSuccess && <p>{bills.data[0]?.clinic ?? en.empty}</p>}
    </main>
  )
}
