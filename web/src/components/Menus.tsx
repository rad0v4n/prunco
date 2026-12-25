import { useRef, useState } from 'react'
import { flagOn, isLease, toggleAll, type Flags, type ViewState } from '../bases'
import type { Base, Materials, Profile } from '../types'
import { Icon } from './Icon'
import { MaterialTag } from './MaterialTag'

export function BasesMenu(props: {
  bases: Base[]
  enabled: Flags
  setEnabled: (e: Flags) => void
  panel: Flags
  setPanel: (e: Flags) => void
  lease: Flags
  setLease: (e: Flags) => void
  materials: Materials
}) {
  const { bases, enabled, setEnabled, panel, setPanel, lease, setLease, materials } = props
  if (bases.length === 0) return <div className="menu-body muted">No bases yet. Set your FIO profile first.</div>
  return (
    <div className="menu-body">
      <div className="bases-grid bases-head">
        <span />
        <button title="Toggle all bases on the map and in the top bar" onClick={() => setEnabled(toggleAll(bases, enabled))}>Map</button>
        <button title="Toggle all bases in the left panel" onClick={() => setPanel(toggleAll(bases, panel))}>Panel</button>
        <span className="col-label" title="Mark the base as a lease">Lease</span>
      </div>
      {bases.map((b) => (
        <div key={b.planetId} className="bases-grid">
          <span className="base-name">
            <span>{b.planetName} <span className="muted">({b.planetId})</span></span>
            <span className="base-tags">
              {b.outputs.map((t) => <MaterialTag key={t} ticker={t} materials={materials} />)}
              {!b.making && b.outputs.length > 0 && <span className="muted" title="idle, last made"> idle</span>}
            </span>
          </span>
          <input type="checkbox" title="Show on map and in top bar" checked={flagOn(enabled, b.planetId)}
            onChange={(e) => setEnabled({ ...enabled, [b.planetId]: e.target.checked })} />
          <input type="checkbox" title="Show in left panel" checked={flagOn(panel, b.planetId)}
            onChange={(e) => setPanel({ ...panel, [b.planetId]: e.target.checked })} />
          <input type="checkbox" title="This base is a lease" checked={isLease(lease, b.planetId)}
            onChange={(e) => setLease({ ...lease, [b.planetId]: e.target.checked })} />
        </div>
      ))}
    </div>
  )
}

export function ViewMenu({ view, setView }: { view: ViewState; setView: (v: ViewState) => void }) {
  return (
    <div className="menu-body">
      <label className="row check">
        <span>Left panel (bases)</span>
        <input type="checkbox" checked={view.left} onChange={(e) => setView({ ...view, left: e.target.checked })} />
      </label>
      <label className="row check">
        <span>Right panel (contracts)</span>
        <input type="checkbox" checked={view.right} onChange={(e) => setView({ ...view, right: e.target.checked })} />
      </label>
    </div>
  )
}

export function ProfileMenu({ profile, onSave, onExport, onImport }: {
  profile: Profile
  onSave: (p: Profile) => void
  onExport: (includeKey: boolean) => void
  onImport: (text: string) => void
}) {
  const [p, setP] = useState(profile)
  const [includeKey, setIncludeKey] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const pick = async (f?: File) => {
    if (!f) return
    try {
      onImport(await f.text())
      setMsg({ ok: true, text: 'Profile imported' })
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    }
    if (fileRef.current) fileRef.current.value = ''
  }
  return (
    <div className="menu-body form">
      <label>Username<input value={p.user} onChange={(e) => setP({ ...p, user: e.target.value })} /></label>
      <label>FIO API key<input type="password" value={p.key} onChange={(e) => setP({ ...p, key: e.target.value })} /></label>
      <p className="muted">Stored only in this browser.</p>
      <div className="actions"><button className="primary" onClick={() => onSave({ user: p.user.trim(), key: p.key.trim() })}>Save</button></div>
      <hr />
      <p className="muted">Export or import everything you created: toggled bases, contracts and alerts.</p>
      <label className="row check">
        <span><input type="checkbox" checked={includeKey} onChange={(e) => setIncludeKey(e.target.checked)} /> Include FIO key in file</span>
      </label>
      <div className="actions">
        <button onClick={() => onExport(includeKey)}><Icon name="export" /> Export</button>
        <button onClick={() => fileRef.current?.click()}><Icon name="import" /> Import</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void pick(e.target.files?.[0])} />
      </div>
      {msg && <p className={msg.ok ? 'ok' : 'error'}>{msg.text}</p>}
    </div>
  )
}
