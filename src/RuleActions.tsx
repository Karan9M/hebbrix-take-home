import { CheckTickCircleIcon, DeleteDustbin01Icon, RefreshIcon } from '@pikaicons/core-free'
import { PikaIcon } from '@pikaicons/react'
import * as Dialog from '@radix-ui/react-dialog'
import { motion } from 'motion/react'
import type { LearnedRule } from '../mock-api'
import { en } from './en'
import { focusIfLost } from './focus'
import type { RuleSaves } from './useRuleSaves'

export function RuleActions({ rule, saves }: { rule: LearnedRule; saves: RuleSaves }) {
  const state = saves.states[rule.id]
  const busy = state?.pending
  const failure = state && !state.pending ? state : undefined
  const retry = failure?.retryable && (
    <button ref={focusIfLost} className="primary" onClick={() => void saves.save(rule.id, failure.action)}>
      <PikaIcon icon={RefreshIcon} size={16} />
      {en.retry}
    </button>
  )

  return (
    <div className="ruleActions">
      <div className="flex gap-2">
        {failure?.action === 'remove' ? (
          retry
        ) : (
          <Dialog.Root>
            <Dialog.Trigger className="danger" disabled={busy}>
              <PikaIcon icon={DeleteDustbin01Icon} size={16} />
              {busy && state.action === 'remove' ? en.removing : en.remove}
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="veil" />
              <Dialog.Content asChild>
                <motion.div className="confirm" initial={{ scale: 0.98 }} animate={{ scale: 1 }}>
                  <Dialog.Title>{en.removeQuestion({ id: rule.id })}</Dialog.Title>
                  <p>{rule.text}</p>
                  <Dialog.Description>{en.removalEffect}</Dialog.Description>
                  <div className="actions">
                    <Dialog.Close>{en.cancel}</Dialog.Close>
                    <Dialog.Close className="destructive" onClick={() => void saves.save(rule.id, 'remove')}>
                      {en.removeRule}
                    </Dialog.Close>
                  </div>
                </motion.div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        )}
        {rule.status === 'suggested' &&
          (failure?.action === 'confirm' ? (
            retry
          ) : (
            <button className="primary" disabled={busy} onClick={() => void saves.save(rule.id, 'confirm')}>
              <PikaIcon icon={CheckTickCircleIcon} size={16} />
              {busy && state.action === 'confirm' ? en.confirming : en.confirmRule}
            </button>
          ))}
      </div>
      {busy && (
        <span className="sr-only" role="status">
          {en.saving}
        </span>
      )}
      {failure && (
        <p role="alert" className="error">
          {failure.action === 'remove' ? en.removeFailed : en.confirmFailed} {failure.message}
        </p>
      )}
    </div>
  )
}
