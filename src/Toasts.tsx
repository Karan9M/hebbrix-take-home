import { AlertTriangleIcon, CheckTickCircleIcon, MultipleCrossCancelIcon } from '@pikaicons/core-free'
import { PikaIcon } from '@pikaicons/react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { en } from './en'
import './toasts.css'

type Notice = {
  key: number
  ids: string[]
  message: string
  warning: boolean
  expires: number
}

type Notifications = {
  show: (ids: string[], message: string, warning?: boolean) => void
  clear: (ids: string[]) => void
  mount: (target: HTMLDivElement | null) => void
}

const ToastContext = createContext<Notifications | null>(null)

export function useToasts() {
  const notifications = useContext(ToastContext)
  if (!notifications) throw new Error('Missing ToastProvider')
  return notifications
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Notice[]>([])
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  const sequence = useRef(0)
  const region = useRef<HTMLDivElement>(null)

  // A new live region must not replay messages from the previous view.
  const mount = useCallback((node: HTMLDivElement | null) => {
    setItems([])
    setTarget(node)
  }, [])

  useLayoutEffect(() => {
    const host = region.current
    if (!host || !items.length) return
    if (target) {
      // Inserting feedback above the scrollable drawer can shrink its visible area.
      const active = document.activeElement
      if (active?.closest('.drawer .body')) active.scrollIntoView({ block: 'nearest' })
      return
    }

    function position() {
      if (!host || host.contains(document.activeElement)) return
      const header = document.querySelector('header')?.getBoundingClientRect()
      const focus = document.querySelector(':focus-visible')?.getBoundingClientRect()
      let top = Math.max(0, header?.bottom ?? 0) + 12
      if (focus && focus.top < top + host.offsetHeight + 6 && focus.bottom > top - 6) {
        top = focus.bottom + 10
      }
      host.style.top = top + 'px'
    }
    position()
    window.addEventListener('focusin', position)
    window.addEventListener('scroll', position)
    window.addEventListener('resize', position)
    return () => {
      window.removeEventListener('focusin', position)
      window.removeEventListener('scroll', position)
      window.removeEventListener('resize', position)
    }
  }, [target, items])

  function clear(ids: string[]) {
    setItems((old) => (old.length ? old.filter((item) => !item.ids.some((id) => ids.includes(id))) : old))
  }

  function show(ids: string[], message: string, warning = false) {
    const notice = { key: ++sequence.current, ids, message, warning, expires: Date.now() + 4500 }
    // Bound the stack on small screens. Never queue an old result for later.
    setItems((old) => [...old.slice(-1), notice])
  }

  const viewport = (
    <div ref={region} className="notices" aria-live="polite" aria-relevant="additions">
      {items.map((item) => (
        <Toast key={item.key} item={item} dismiss={() => setItems((old) => old.filter((n) => n !== item))} />
      ))}
    </div>
  )

  return (
    <ToastContext.Provider value={{ show, clear, mount }}>
      {children}
      {target ? createPortal(viewport, target) : viewport}
    </ToastContext.Provider>
  )
}

function Toast({ item, dismiss }: { item: Notice; dismiss: () => void }) {
  const [focused, setFocused] = useState(false)
  const previous = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (focused) return
    const timer = window.setTimeout(dismiss, Math.max(0, item.expires - Date.now()))
    return () => window.clearTimeout(timer)
  }, [dismiss, focused, item.expires])

  return (
    <div className={item.warning ? 'toast caution' : 'toast'}>
      <PikaIcon icon={item.warning ? AlertTriangleIcon : CheckTickCircleIcon} size={19} />
      <span>{item.message}</span>
      <button
        aria-label={en.dismissNotice}
        onFocus={(event) => {
          previous.current = event.relatedTarget instanceof HTMLElement ? event.relatedTarget : null
          setFocused(true)
        }}
        onBlur={() => setFocused(false)}
        onClick={() => {
          previous.current?.focus({ preventScroll: true })
          dismiss()
        }}
      >
        <PikaIcon icon={MultipleCrossCancelIcon} size={16} />
      </button>
    </div>
  )
}
