import { en } from './en'
import './skeleton.css'

function BillRows() {
  return (
    <div className="panel">
      <div className="row labels">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      {Array.from({ length: 9 }, (_, index) => (
        <div className="row placeholder" key={index}>
          <i />
          <div className="identity">
            <i />
            <i />
          </div>
          <div className="doctor">
            <i />
            <i />
          </div>
          <i className="payment" />
          <i className="status" />
          <i className="amount" />
        </div>
      ))}
    </div>
  )
}

function RuleRows() {
  return (
    <div className="ruleList">
      {Array.from({ length: 4 }, (_, index) => (
        <div className="panel ruleCard" key={index}>
          <div className="ruleSummary">
            <div className="ruleLines">
              <i />
              <i />
            </div>
            <div className="ruleActions">
              <i />
              <i />
            </div>
          </div>
          <div className="evidence">
            {Array.from({ length: 6 }, (_, column) => (
              <div key={column}>
                <i />
                <i />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function Skeleton({ screen }: { screen: 'bills' | 'rules' | 'applied' }) {
  const bills = screen === 'bills'
  return (
    <div role="status">
      <span className="sr-only">{bills ? en.loading : en.rulesLoading}</span>
      <div className="skeleton" aria-hidden="true" aria-busy="true">
        {screen === 'applied' ? (
          <div className="appliedLines">
            <i />
            <i />
          </div>
        ) : (
          <>
            <div className="toolbar">
              <div className="filterLines">
                <i />
                <i />
                <i />
                {bills && (
                  <>
                    <i />
                    <i />
                  </>
                )}
              </div>
              {bills && <i className="searchLine" />}
            </div>
            {bills ? <BillRows /> : <RuleRows />}
          </>
        )}
      </div>
    </div>
  )
}
