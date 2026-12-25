import { endsBeforeMidnight, formatFinish, burnLevel, sortByBurn } from '../bases'
import type { Base, Burn } from '../types'
import { Icon } from './Icon'

const days = (b?: Burn) => (b ? (b.days >= 100 ? '99+' : b.days.toFixed(1)) : '–')
const cls = (b?: Burn) => burnLevel(b)

function Table({ title, bases, now }: { title: string; bases: Base[]; now: number }) {
  return (
    <>
      <h2 className="section">{title}</h2>
      {bases.length === 0 ? (
        <p className="muted">None selected.</p>
      ) : (
        <table className="bases-table">
          <thead>
            <tr>
              <th title="Base"><Icon name="bases" size={16} /></th>
              <th className="cnum" title="Days of workforce supplies left"><Icon name="profile" size={16} /></th>
              <th className="cnum" title="Days of production inputs left"><Icon name="factory" size={16} /></th>
              <th className="cnum" title="When the last running order finishes"><Icon name="clock" size={16} /></th>
            </tr>
          </thead>
          <tbody>
            {sortByBurn(bases).map((b) => (
              <tr key={b.planetId} title={b.planetId}>
                <td className="bname">
                  {b.planetName}
                  {b.lines.running < b.lines.total && (
                    <span className="warn" title={`Only ${b.lines.running} of ${b.lines.total} production slots are active`}> !</span>
                  )}
                </td>
                <td className={`cnum ${cls(b.workforceBurn)}`} title={b.workforceBurn?.ticker}>{days(b.workforceBurn)}</td>
                <td className={`cnum ${cls(b.productionBurn)}`} title={b.productionBurn?.ticker}>{days(b.productionBurn)}</td>
                <td className={`cnum ${endsBeforeMidnight(b.finishesAt, now) ? 'low' : ''}`}>{formatFinish(b.finishesAt, now)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

export function BasesPanel({ bases, leases, now, onHide }: { bases: Base[]; leases: Base[]; now: number; onHide: () => void }) {
  return (
    <aside className="panel panel-left">
      <h2><Icon name="bases" size={15} /> Bases<button className="collapse" title="Hide panel" onClick={onHide}>«</button></h2>
      <Table title="Own bases" bases={bases} now={now} />
      {leases.length > 0 && <Table title="Leases" bases={leases} now={now} />}
    </aside>
  )
}
