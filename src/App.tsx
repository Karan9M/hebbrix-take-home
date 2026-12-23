import { PikaIcon } from '@pikaicons/react'
import {
  BuildingApartmentTwoIcon,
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
import { billsKey } from './bills'
import { BillsHeading, Queue } from './Queue'
import { useBillSaves } from './useBillSaves'
import { Rules } from './Rules'
import { Skeleton } from './Skeleton'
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
    <MotionConfig reducedMotion="user" transition={{ duration: 0.19, ease: [0.2, 0.8, 0.2, 1] }}>
      <header>
        <div className="shell flex items-center gap-3">
          <div className="brand">
            <PikaIcon icon={MedicalCrossSolidIcon} size={29} />
            {en.brand}
          </div>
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
          <div className="clinic">
            {bills.data?.[0] && (
              <>
                <PikaIcon icon={BuildingApartmentTwoIcon} size={17} />
                {bills.data[0].clinic}
              </>
            )}
            {bills.isPending && <span aria-hidden="true" className="loadingLine" />}
          </div>
        </div>
      </header>
      <main className="shell">
        <div hidden={screen !== 'today'}>
          {bills.data?.length ? (
            <Queue bills={bills.data} saves={saves} />
          ) : (
            <>
              <BillsHeading />
              {bills.isPending && <Skeleton screen="bills" />}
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
