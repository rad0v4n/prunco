import { useState } from 'react'
import { resolveLoc, type Loc } from '../locations'
import { resolveMaterial } from '../materials'
import { daysUntilNext, formatDue, periodStart, splitContracts, toDayNumber } from '../schedule'
import type { Contract, Materials } from '../types'
import { Icon } from './Icon'
import { LocationPicker, MaterialPicker, NumberInput, Select } from './Inputs'
import { MaterialTag } from './MaterialTag'

export function fmt(n: number) {
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

function ContractCard({ c, materials, today, done, onToggle }: { c: Contract; materials: Materials; today: number; done: boolean; onToggle: () => void }) {
  const m = materials[c.ticker]
  return (
    <div className={`contract ${c.side} ${done ? 'done' : ''}`}>
      <div className="row">
        <span className="side"><Icon name={c.side} /> {c.side.toUpperCase()}</span>
        <span className="what">{fmt(c.amount)} × <MaterialTag ticker={c.ticker} materials={materials} /></span>
        <button className={`check ${done ? 'on' : ''}`} title={done ? 'Done for this period (click to undo)' : 'Mark as done for this period'} onClick={onToggle}>
          <Icon name="check" size={14} />
        </button>
      </div>
      <div className="total"><Icon name="coin" size={22} /> {fmt(c.price * c.amount)}<small>total</small></div>
      <div className="unit">{fmt(c.price)} per unit</div>
      <div className="row meta">
        <span title="Weight"><Icon name="weight" /> {m ? `${fmt(m.weight * c.amount)} t` : '? t'}</span>
        <span title="Volume"><Icon name="volume" /> {m ? `${fmt(m.volume * c.amount)} m³` : '? m³'}</span>
      </div>
      <div className="row meta">
        <span title="Schedule"><Icon name="clock" /> every {c.every}d</span>
        <span className="due">{done ? 'next ' : ''}{formatDue(daysUntilNext(c, today))}</span>
      </div>
      {c.who && <div className="meta"><Icon name="profile" /> {c.who}</div>}
      {(c.from || c.to) && <div className="meta"><Icon name="route" /> {c.from || '?'} → {c.to || '?'}</div>}
    </div>
  )
}

export function ContractsPanel({ contracts, setContracts, materials, onHide }: { contracts: Contract[]; setContracts: (c: Contract[]) => void; materials: Materials; onHide: () => void }) {
  const today = toDayNumber(new Date())
  const { active, done } = splitContracts(contracts, today)
  // Checking stores the current period; it lapses by itself when the next period starts.
  const toggle = (c: Contract) => setContracts(contracts.map((x) => (x.id === c.id ? { ...x, doneFor: done.includes(c) ? undefined : periodStart(c, today) } : x)))
  const list = (items: Contract[], isDone: boolean) =>
    items.map((c) => <ContractCard key={c.id} c={c} materials={materials} today={today} done={isDone} onToggle={() => toggle(c)} />)
  return (
    <aside className="panel">
      <h2><Icon name="contracts" size={15} /> Contracts<button className="collapse" title="Hide panel" onClick={onHide}>»</button></h2>
      {contracts.length === 0 && <p className="muted">No contracts yet.</p>}
      {contracts.length > 0 && <h2 className="section">Active ({active.length})</h2>}
      {contracts.length > 0 && active.length === 0 && <p className="muted">Everything is done for now.</p>}
      {list(active, false)}
      {done.length > 0 && <h2 className="section">Done ({done.length})</h2>}
      {list(done, true)}
    </aside>
  )
}

const blank = (): Omit<Contract, 'id' | 'startDate'> => ({ side: 'sell', amount: 100, ticker: '', price: 0, every: 7, delay: 0 })

export function ContractsMenu(props: {
  contracts: Contract[]
  setContracts: (c: Contract[]) => void
  materials: Materials
  locs: Loc[]
}) {
  const { contracts, setContracts, materials, locs } = props
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState(blank())
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [who, setWho] = useState('')
  const [error, setError] = useState('')

  const reset = () => { setEditing(null); setForm(blank()); setFrom(''); setTo(''); setWho(''); setError('') }

  const submit = () => {
    const ticker = resolveMaterial(form.ticker, materials)
    if (!ticker) return setError('Unknown material')
    if (!(form.amount > 0) || form.price < 0 || !(form.every >= 1) || !Number.isInteger(form.delay)) return setError('Check amount, price, schedule and delay')
    const f = from.trim() ? resolveLoc(from, locs) : undefined
    const t = to.trim() ? resolveLoc(to, locs) : undefined
    if (from.trim() && !f) return setError('Unknown start location')
    if (to.trim() && !t) return setError('Unknown destination')
    // Saving re-anchors the schedule to today, so the delay counts from now.
    const next = { ...form, ticker, from: f, to: t, who: who.trim() || undefined, doneFor: undefined, startDate: new Date().toISOString().slice(0, 10) }
    if (editing) {
      setContracts(contracts.map((c) => (c.id === editing ? { ...c, ...next } : c)))
    } else {
      setContracts([...contracts, { ...next, id: crypto.randomUUID() }])
    }
    reset()
  }

  const set = <K extends keyof typeof form>(k: K) => (v: (typeof form)[K]) => setForm({ ...form, [k]: v })

  return (
    <div className="menu-body">
      {contracts.map((c) => (
        <div key={c.id} className={`row contract-item ${c.side}`}>
          <span><Icon name={c.side} /> {c.side} {c.amount} × <MaterialTag ticker={c.ticker} materials={materials} /> @ {c.price}{c.who ? ` · ${c.who}` : ''}</span>
          <span className="actions">
            <button title="Edit" onClick={() => {
              setEditing(c.id)
              setForm({ side: c.side, amount: c.amount, ticker: c.ticker, price: c.price, every: c.every, delay: c.delay })
              setFrom(c.from ?? ''); setTo(c.to ?? ''); setWho(c.who ?? ''); setError('')
            }}><Icon name="edit" /></button>
            <button className="danger" title="Remove" onClick={() => setContracts(contracts.filter((x) => x.id !== c.id))}><Icon name="trash" /></button>
          </span>
        </div>
      ))}
      <h3>{editing ? 'Edit contract' : 'Add contract'}</h3>
      <div className="form">
        <div className="pair">
          <div className="field">Type
            <Select value={form.side} onChange={(v) => setForm({ ...form, side: v })} options={[{ value: 'buy', label: 'Buy' }, { value: 'sell', label: 'Sell' }]} />
          </div>
          <div className="field">Material
            <MaterialPicker value={form.ticker} onChange={set('ticker')} materials={materials} />
          </div>
        </div>
        <div className="pair">
          <div className="field">Amount<NumberInput min={1} value={form.amount} onChange={set('amount')} /></div>
          <div className="field">Price per unit<NumberInput min={0} step={1} value={form.price} onChange={set('price')} /></div>
        </div>
        <div className="pair">
          <div className="field">Schedule (days)<NumberInput min={1} value={form.every} onChange={set('every')} /></div>
          <div className="field">Delay (days)<NumberInput value={form.delay} onChange={set('delay')} /></div>
        </div>
        <div className="pair">
          <div className="field">Start (optional)<LocationPicker value={from} onChange={setFrom} locs={locs} /></div>
          <div className="field">Destination (optional)<LocationPicker value={to} onChange={setTo} locs={locs} /></div>
        </div>
        <div className="field">Contract with (optional)
          <input type="text" value={who} placeholder="Who is it for?" onChange={(e) => setWho(e.target.value)} />
        </div>
        {error && <div className="error">{error}</div>}
        <div className="actions">
          <button className="primary" onClick={submit}><Icon name={editing ? 'edit' : 'plus'} /> {editing ? 'Save' : 'Add'}</button>
          {editing && <button onClick={reset}>Cancel</button>}
        </div>
      </div>
    </div>
  )
}
