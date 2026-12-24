import { PikaIcon } from '@pikaicons/react'
import {
  BuildingApartmentTwoIcon,
  MedicalCrossSolidIcon,
  RefreshIcon,
  MedicalFileIcon,
  SparkleAi01Icon,
} from '@pikaicons/core-free'
import { Activity, useState, useSyncExternalStore } from 'react'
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
import { ThemeToggle } from './ThemeToggle'
import { ToastProvider } from './Toasts'

const screens = [
  { key: 'today', icon: MedicalFileIcon },
  { key: 'learned', icon: SparkleAi01Icon },
] as const

function subscribeToScreen(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function currentScreen() {
  return window.location.hash === '#learned' ? 'learned' : 'today'
}

export function App() {
  return (
    <ToastProvider>
      <Workspace />
    </ToastProvider>
  )
}

function Workspace() {
  const screen = useSyncExternalStore(subscribeToScreen, currentScreen)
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
                onClick={() => {
                  if (screen !== key) window.location.hash = key
                }}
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
          <ThemeToggle />
        </div>
      </header>
      <main className="shell">
        <Activity mode={screen === 'today' ? 'visible' : 'hidden'}>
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
        </Activity>
        <Rules active={screen === 'learned'} saves={ruleSaves} />
      </main>
    </MotionConfig>
  )
}
