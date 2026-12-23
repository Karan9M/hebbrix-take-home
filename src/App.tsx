import { PikaIcon } from '@pikaicons/react'
import { CalendarIcon, MedicalCrossSolidIcon, RefreshIcon } from '@pikaicons/core-free'
import { useQuery } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { getTodaysBills } from '../mock-api'
import { en } from './en'
import { billsKey, date } from './bills'
import { Queue } from './Queue'
import { useBillSaves } from './useBillSaves'

export function App() {
  const saves = useBillSaves()
  const bills = useQuery({ queryKey: billsKey, queryFn: getTodaysBills })
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.16, ease: 'easeOut' }}>
      <header>
        <div className="shell flex items-center gap-3">
          <div className="brand">
            <PikaIcon icon={MedicalCrossSolidIcon} size={29} />
            {en.brand}
          </div>
          <span className="clinic">{bills.data?.[0]?.clinic}</span>
          <span className="date">
            <PikaIcon icon={CalendarIcon} size={17} />
            {date()}
          </span>
        </div>
      </header>
      <main className="shell">
        {bills.data?.length ? (
          <Queue bills={bills.data} saves={saves} />
        ) : (
          <>
            <h1>{en.today}</h1>
            {bills.isPending && (
              <div role="status" className="state">
                <progress />
                {en.loading}
              </div>
            )}
            {bills.isError && (
              <div role="alert" className="state">
                {en.error}
                <button disabled={bills.isFetching} onClick={() => void bills.refetch()}>
                  <PikaIcon icon={RefreshIcon} size={18} />
                  {bills.isFetching ? en.loading : en.retry}
                </button>
              </div>
            )}
            {bills.isSuccess && <p className="state">{en.empty}</p>}
          </>
        )}
      </main>
    </MotionConfig>
  )
}
