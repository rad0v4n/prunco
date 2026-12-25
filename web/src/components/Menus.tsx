import { useRef, useState } from 'react'
import type { Base, Materials, Profile } from '../types'
import { Icon } from './Icon'
import { MaterialTag } from './MaterialTag'

export function BasesMenu(props: {
  bases: Base[]
  enabled: Record<string, boolean>
  setEnabled: (e: Record<string, boolean>) => void
  materials: Materials
}) {
  const { bases, enabled, setEnabled, materials } = props
  if (bases.length === 0) return <div className="menu-body muted">No bases yet. Set your FIO profile first.</div>
  return (
    <div className="menu-body">
      {bases.map((b) => (
        <label key={b.planetId} className="row check">
          <span>
            <input
              type="checkbox"
              checked={enabled[b.planetId] !== false}
              onChange={(e) => setEnabled({ ...enabled, [b.planetId]: e.target.checked })}
            />{' '}
            {b.planetName} <span className="muted">({b.planetId})</span>
          </span>
          <span>
            {b.outputs.map((t) => <MaterialTag key={t} ticker={t} materials={materials} />)}
            {!b.making && b.outputs.length > 0 && <span className="muted" title="idle, last made"> idle</span>}
          </span>
        </label>
      ))}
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
