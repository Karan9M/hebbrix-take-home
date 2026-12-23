import { MoonIcon, SunIcon } from '@pikaicons/core-free'
import { PikaIcon } from '@pikaicons/react'
import { motion } from 'motion/react'
import { useState, useSyncExternalStore } from 'react'
import { en } from './en'

const systemTheme = window.matchMedia?.('(prefers-color-scheme: dark)')

function subscribe(onChange: () => void) {
  systemTheme?.addEventListener('change', onChange)
  return () => systemTheme?.removeEventListener('change', onChange)
}

export function ThemeToggle() {
  const prefersDark = useSyncExternalStore(subscribe, () => systemTheme?.matches ?? false)
  const [choice, setChoice] = useState(() => document.documentElement.style.colorScheme)
  const dark = choice ? choice === 'dark' : prefersDark
  const label = dark ? en.switchLight : en.switchDark

  function toggle() {
    const next = dark ? 'light' : 'dark'
    document.documentElement.style.colorScheme = next
    setChoice(next)
    try {
      localStorage.setItem('hebbrix-theme', next)
    } catch {
      // The choice still applies to this page when browser storage is blocked.
    }
  }

  return (
    <button className="themeToggle" aria-label={label} title={label} onClick={toggle}>
      <motion.span key={label} initial={{ rotate: -24, scale: 0.88 }} animate={{ rotate: 0, scale: 1 }}>
        <PikaIcon icon={dark ? SunIcon : MoonIcon} size={19} />
      </motion.span>
    </button>
  )
}
