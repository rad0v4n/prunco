import { endsBeforeMidnight, formatFinish, nextFinish, burnLevel, sortByBurn } from '../bases'
import type { Base, Burn, Materials } from '../types'
import { MaterialTag } from './MaterialTag'
import { Icon } from './Icon'

const days = (b?: Burn) => (b ? (b.days >= 100 ? '99+' : b.days.toFixed(1)) : '–')
const cls = (b?: Burn) => burnLevel(b)

const incoming = (b: Base) =>
  Object.entries(b.incoming ?? {}).filter(([, v]) => v.amount > 0).sort(([a], [c]) => a.localeCompare(c))

function Table({ title, bases, materials, now }: { title: string; bases: Base[]; materials: Materials; now: number }) {
  const fin = (at?: number, cycle?: number) => nextFinish(at, cycle, now)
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
              <th className="cnum" title="Materials the running orders will produce"><Icon name="buy" size={16} /></th>
            </tr>
          </thead>
          <tbody>
            {sortByBurn(bases).map((b) => (
              <tr key={b.planetId} title={b.planetId} className={`${b.lines.running < b.lines.total ? 'unused' : ''} ${incoming(b).length > 2 ? 'dense' : ''}`}>
                <td className="bname">
                  {b.planetName}
                  {b.lines.running < b.lines.total && (
                    <span className="warn" title={`Only ${b.lines.running} of ${b.lines.total} production slots are active`}> !</span>
                  )}
                </td>
                <td className={`cnum ${cls(b.workforceBurn)}`} title={b.workforceBurn?.ticker}>{days(b.workforceBurn)}</td>
                <td className={`cnum ${cls(b.productionBurn)}`} title={b.productionBurn?.ticker}>{days(b.productionBurn)}</td>
                <td className="cnum">
                  {incoming(b).length === 0
                    ? <span className={endsBeforeMidnight(fin(b.finishesAt, b.finishesCycleMs), now) ? 'low' : ''}>{formatFinish(fin(b.finishesAt, b.finishesCycleMs), now)}</span>
                    : incoming(b).map(([t, v]) => (
                      <span key={t} className={`inc ${endsBeforeMidnight(fin(v.finishesAt, v.cycleMs), now) ? 'low' : ''}`}>{formatFinish(fin(v.finishesAt, v.cycleMs), now)}</span>
                    ))}
                </td>
                <td className="cnum incoming">
                  {incoming(b).map(([t, v]) => (
                    <span key={t} className="inc">+{Math.round(v.amount).toLocaleString('en-US')} <MaterialTag ticker={t} materials={materials} /></span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

export function BasesPanel({ bases, leases, materials, now, onHide }: { bases: Base[]; leases: Base[]; materials: Materials; now: number; onHide: () => void }) {
  return (
    <aside className="panel panel-left">
      <h2><Icon name="bases" size={15} /> Bases<button className="collapse" title="Hide panel" onClick={onHide}>«</button></h2>
      <Table title="Own bases" bases={bases} materials={materials} now={now} />
      {leases.length > 0 && <Table title="Leases" bases={leases} materials={materials} now={now} />}
    </aside>
  )
}
