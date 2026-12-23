import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CheckTickCircleIcon, RefreshIcon, SparkleAi01Icon } from '@pikaicons/core-free'
import { PikaIcon } from '@pikaicons/react'
import { motion } from 'motion/react'
import type { LearnedRule, RuleStatus } from '../mock-api'
import { rulesQuery } from './queryClient'
import { date, percent } from './bills'
import { en } from './en'
import type { RuleSaves } from './useRuleSaves'
import { RuleActions } from './RuleActions'
import { Skeleton } from './Skeleton'

const filters = ['all', 'suggested', 'confirmed'] as const
type RuleFilter = RuleStatus | 'all'

export function Rules({ active, saves }: { active: boolean; saves: RuleSaves }) {
  const [filter, setFilter] = useState<RuleFilter>('all')
  if (!active) return null

  return <RuleList filter={filter} setFilter={setFilter} saves={saves} />
}

type ListProps = { filter: RuleFilter; setFilter: (filter: RuleFilter) => void; saves: RuleSaves }

function RuleList({ filter, setFilter, saves }: ListProps) {
  const rules = useQuery(rulesQuery)
  const data = rules.data ?? []
  const suggested = data.filter((rule) => rule.status === 'suggested')
  const confirmed = data.filter((rule) => rule.status === 'confirmed')
  const visible =
    filter === 'all' ? [...suggested, ...confirmed] : filter === 'suggested' ? suggested : confirmed

  return (
    <>
      <div role="status" className="sr-only">
        {saves.announcement}
      </div>
      <div className="heading">
        <h1>{en.learned}</h1>
        {rules.data && (
          <div className="counts">
            <span>
              <PikaIcon icon={SparkleAi01Icon} size={17} />
              <b>{suggested.length}</b> {en.suggested}
            </span>
            <span>
              <PikaIcon icon={CheckTickCircleIcon} size={17} />
              <b>{confirmed.length}</b> {en.confirmed}
            </span>
          </div>
        )}
      </div>
      {rules.isPending && <Skeleton screen="rules" />}
      {rules.isError && (
        <div className="state" role="alert">
          {en.rulesError}
          <button disabled={rules.isFetching} onClick={() => void rules.refetch()}>
            <PikaIcon icon={RefreshIcon} size={18} />
            {rules.isFetching ? en.rulesLoading : en.retry}
          </button>
        </div>
      )}
      {rules.isSuccess && !data.length && <p className="state">{en.noRules}</p>}
      {data.length > 0 && (
        <>
          <div className="toolbar">
            <div role="group" aria-label={en.ruleFilters} className="filters">
              {filters.map((key) => (
                <button key={key} aria-pressed={key === filter} onClick={() => setFilter(key)}>
                  {key === filter && <motion.span className="highlight" layoutId="ruleFilter" />}
                  <span className="relative">{en[key]}</span>
                </button>
              ))}
            </div>
          </div>
          {visible.length === 0 && (
            <p className="state">{filter === 'suggested' ? en.noSuggestions : en.noConfirmed}</p>
          )}
          <div className="ruleList">
            {visible.map((rule) => (
              <RuleCard rule={rule} key={rule.id} saves={saves} />
            ))}
          </div>
        </>
      )}
    </>
  )
}

function RuleCard({ rule, saves }: { rule: LearnedRule; saves: RuleSaves }) {
  const source = rule.learnedFrom
  const suggested = rule.status === 'suggested'
  return (
    <article className="panel ruleCard" aria-label={rule.id}>
      <div className="ruleSummary">
        <div>
          <div className="ruleMeta">
            <span className={suggested ? 'pending' : 'approved'}>
              <PikaIcon icon={suggested ? SparkleAi01Icon : CheckTickCircleIcon} size={15} />
              {en[rule.status]}
            </span>
            <span>{rule.id}</span>
            <span className="confidence">
              <span className="meter" aria-hidden="true">
                <span style={{ width: percent.format(rule.confidence) }} />
              </span>
              {en.confidence({ value: percent.format(rule.confidence) })}
            </span>
          </div>
          <h2>{rule.text}</h2>
        </div>
        <RuleActions rule={rule} saves={saves} />
      </div>
      <dl className="evidence">
        <div>
          <dt>{en.corrections}</dt>
          <dd>{source.correctionCount}</dd>
        </div>
        <div>
          <dt>{en.correctedBy}</dt>
          <dd>{source.correctedBy}</dd>
        </div>
        <div>
          <dt>{en.firstSeen}</dt>
          <dd>{date(source.firstSeen)}</dd>
        </div>
        <div>
          <dt>{en.lastSeen}</dt>
          <dd>{date(source.lastSeen)}</dd>
        </div>
        <div>
          <dt>{en.applied}</dt>
          <dd>{rule.timesApplied}</dd>
        </div>
        <div>
          <dt>{en.examples}</dt>
          <dd>
            {source.exampleBillIds.map((id, index) => (
              <span key={id}>
                {index > 0 && ', '}
                <span className="whitespace-nowrap">{id}</span>
              </span>
            ))}
          </dd>
        </div>
      </dl>
    </article>
  )
}
