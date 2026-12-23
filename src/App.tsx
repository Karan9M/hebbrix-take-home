import { PikaIcon } from '@pikaicons/react'
import {
  CalendarIcon,
  MedicalCrossSolidIcon,
  RefreshIcon,
  MedicalFileIcon,
  SparkleAi01Icon,
} from '@pikaicons/core-free'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion, MotionConfig } from 'motion/react'
import { getTodaysBills } from '../mock-api'
import { en } from './en'
import { billsKey, date } from './bills'
import { Queue } from './Queue'
import { useBillSaves } from './useBillSaves'
import { Rules } from './Rules'
import { createSaveGuard } from './saveGuard'
import { useRuleSaves } from './useRuleSaves'

const screens = [
  { key: 'today', icon: MedicalFileIcon },
  { key: 'learned', icon: SparkleAi01Icon },
] as const

export function App() {
  const [screen, setScreen] = useState<(typeof screens)[number]['key']>('today')
  const [guard] = useState(createSaveGuard)
  const saves = useBillSaves(guard)
  const ruleSaves = useRuleSaves(guard)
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
          <nav>
            {screens.map(({ key, icon }) => (
              <button
                key={key}
                aria-current={screen === key ? 'page' : undefined}
                onClick={() => setScreen(key)}
              >
                <PikaIcon icon={icon} size={18} />
                {en[key]}
                {screen === key && <motion.span className="navLine" layoutId="screen" />}
              </button>
            ))}
          </nav>
          <span className="date">
            <PikaIcon icon={CalendarIcon} size={17} />
            {date()}
          </span>
        </div>
      </header>
      <main className="shell">
        <div hidden={screen !== 'today'}>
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
        </div>
        <div hidden={screen !== 'learned'}>
          <Rules active={screen === 'learned'} saves={ruleSaves} />
        </div>
      </main>
    </MotionConfig>
  )
}
