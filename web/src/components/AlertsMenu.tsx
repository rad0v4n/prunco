import { useState } from 'react'
import { OP_LABEL, currentAmount, isTriggered } from '../alerts'
import { resolveMaterial } from '../materials'
import type { Alert, AlertOp, Base, Materials } from '../types'
import { Icon } from './Icon'
import { MaterialPicker, NumberInput, Select } from './Inputs'
import { MaterialTag } from './MaterialTag'

interface Props {
  alerts: Alert[]
  setAlerts: (a: Alert[]) => void
  bases: Base[]
  materials: Materials
  dismissed: string[]
  onDismiss: (id: string) => void
  onRefresh: () => Promise<void>
}

const empty = (base: string): Omit<Alert, 'id'> => ({ ticker: '', base, op: 'gt', amount: 0 })

export function AlertsMenu({ alerts, setAlerts, bases, materials, dismissed, onDismiss, onRefresh }: Props) {
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState(empty(bases[0]?.planetId ?? ''))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const baseName = (id: string) => bases.find((b) => b.planetId === id)?.planetName ?? id
  const triggered = alerts.filter((a) => isTriggered(a, bases) && !dismissed.includes(a.id))
  const remove = (id: string) => setAlerts(alerts.filter((x) => x.id !== id))

  const submit = () => {
    const ticker = resolveMaterial(form.ticker, materials)
    if (!ticker) return setError('Unknown material')
    if (!form.base) return setError('Choose a base')
    if (!Number.isFinite(form.amount)) return setError('Invalid amount')
    const a = { ...form, ticker }
    setAlerts(editing ? alerts.map((x) => (x.id === editing ? { ...a, id: editing } : x)) : [...alerts, { ...a, id: crypto.randomUUID() }])
    setEditing(null)
    setForm(empty(form.base))
    setError('')
  }

  return (
    <div className="menu-body">
      <h3 className="with-action">
        <span>Active alerts ({triggered.length})</span>
        <button
         
          disabled={busy}
          title="Refresh alerts: pull the latest data from FIO and check all alerts again"
          onClick={async () => { setBusy(true); try { await onRefresh() } finally { setBusy(false) } }}
        >
          <Icon name="refresh" /> {busy ? 'Refreshing…' : 'Refresh'}
        </button>
      </h3>
      {triggered.length === 0 && <p className="muted tight">Nothing to report.</p>}
      {triggered.map((a) => (
        <div key={a.id} className="row alert-hit">
          <span>
            <MaterialTag ticker={a.ticker} materials={materials} /> on {baseName(a.base)}: <strong>{currentAmount(a, bases)}</strong> ({OP_LABEL[a.op]} {a.amount})
          </span>
          <button title="Close" onClick={() => onDismiss(a.id)}><Icon name="close" /></button>
        </div>
      ))}

      <h3>Alert rules</h3>
      {alerts.length === 0 && <p className="muted tight">No rules yet.</p>}
      {alerts.map((a) => (
        <div key={a.id} className="row">
          <span>
            <MaterialTag ticker={a.ticker} materials={materials} /> on {baseName(a.base)} {OP_LABEL[a.op]} {a.amount}
          </span>
          <span className="actions">
            <button title="Edit" onClick={() => { setEditing(a.id); setForm({ ticker: a.ticker, base: a.base, op: a.op, amount: a.amount }) }}><Icon name="edit" /></button>
            <button className="danger" title="Remove" onClick={() => remove(a.id)}><Icon name="trash" /></button>
          </span>
        </div>
      ))}

      <h3>{editing ? 'Edit alert' : 'Add alert'}</h3>
      <div className="form">
        <div className="pair">
          <div className="field">Base
            <Select value={form.base} onChange={(v) => setForm({ ...form, base: v })} options={bases.map((b) => ({ value: b.planetId, label: b.planetName }))} />
          </div>
          <div className="field">Material
            <MaterialPicker value={form.ticker} onChange={(v) => setForm({ ...form, ticker: v })} materials={materials} />
          </div>
        </div>
        <div className="pair">
          <div className="field">Condition
            <Select value={form.op} onChange={(v) => setForm({ ...form, op: v })} options={(Object.keys(OP_LABEL) as AlertOp[]).map((o) => ({ value: o, label: OP_LABEL[o] }))} />
          </div>
          <div className="field">Amount
            <NumberInput value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} />
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="actions">
          <button className="primary" onClick={submit}><Icon name={editing ? 'edit' : 'plus'} /> {editing ? 'Save' : 'Add'}</button>
          {editing && <button onClick={() => { setEditing(null); setForm(empty(form.base)) }}>Cancel</button>}
        </div>
      </div>
    </div>
  )
}
