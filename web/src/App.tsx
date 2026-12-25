import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getMaterials, getSnapshot, getUniverse, syncNow } from './api'
import { isTriggered, outputTotals } from './alerts'
import { AlertsMenu } from './components/AlertsMenu'
import { ContractsMenu, ContractsPanel } from './components/Contracts'
import { BasesPanel } from './components/BasesPanel'
import { BasesMenu, ProfileMenu, ViewMenu } from './components/Menus'
import { Icon } from './components/Icon'
import { MaterialTag } from './components/MaterialTag'
import { UniverseMap } from './components/UniverseMap'
import { buildBundle, parseBundle } from './profileIO'
import { DEFAULT_VIEW, flagOn, isLease, type Flags, type ViewState } from './bases'
import { buildLocations } from './locations'
import type { Alert, Contract, Materials, Profile, Snapshot, Universe } from './types'
import { useLocalStorage } from './useLocalStorage'

type MenuName = 'contracts' | 'bases' | 'view' | 'alerts' | 'profile'

function ago(iso?: string, now = Date.now()) {
  if (!iso) return 'never'
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000))
  return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ${m % 60}m ago`
}

export default function App() {
  const [profile, setProfile] = useLocalStorage<Profile>('prun.profile', { user: '', key: '' })
  const [enabled, setEnabled] = useLocalStorage<Record<string, boolean>>('prun.basesEnabled', {})
  const [panelFlags, setPanelFlags] = useLocalStorage<Flags>('prun.basesPanel', {})
  const [leaseFlags, setLeaseFlags] = useLocalStorage<Flags>('prun.basesLease', {})
  const [view, setView] = useLocalStorage<ViewState>('prun.view', DEFAULT_VIEW)
  const [contracts, setContracts] = useLocalStorage<Contract[]>('prun.contracts', [])
  const [alerts, setAlerts] = useLocalStorage<Alert[]>('prun.alerts', [])

  const [universe, setUniverse] = useState<Universe | null>(null)
  const [materials, setMaterials] = useState<Materials>({})
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [open, setOpen] = useState<MenuName | null>(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(Date.now())

  useEffect(() => {
    getUniverse().then(setUniverse).catch((e) => setError(String(e.message)))
    getMaterials().then(setMaterials).catch((e) => setError(String(e.message)))
  }, [])

  const hasProfile = !!profile.user && !!profile.key
  const sync = useCallback(async () => {
    if (!hasProfile) return
    try {
      setSnapshot(await syncNow(profile))
      setError('')
    } catch (e) {
      setError((e as Error).message)
    }
  }, [profile, hasProfile])

  useEffect(() => { void sync() }, [sync])

  // The backend polls FIO itself; the frontend just reads its cache.
  useEffect(() => {
    if (!hasProfile) return
    const id = setInterval(() => getSnapshot(profile).then(setSnapshot).catch(() => {}), 30_000)
    return () => clearInterval(id)
  }, [profile, hasProfile])
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  const allBases = snapshot?.bases ?? []
  const activeBases = useMemo(() => allBases.filter((b) => enabled[b.planetId] !== false), [allBases, enabled])
  const locs = useMemo(() => buildLocations(universe), [universe])
  const panelBases = useMemo(() => allBases.filter((b) => flagOn(panelFlags, b.planetId)), [allBases, panelFlags])
  const ownedPanel = panelBases.filter((b) => !isLease(leaseFlags, b.planetId))
  const leasedPanel = panelBases.filter((b) => isLease(leaseFlags, b.planetId))
  const totals = useMemo(() => outputTotals(activeBases), [activeBases])
  const triggered = alerts.filter((a) => isTriggered(a, allBases)).length

  const headerRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setOpen(null)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    document.addEventListener('mousedown', onDown, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const exportProfile = (includeKey: boolean) => {
    const bundle = buildBundle(profile, enabled, contracts, alerts, includeKey, { basesPanel: panelFlags, basesLease: leaseFlags, view })
    const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `prun-profile${profile.user ? `-${profile.user}` : ''}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  const importProfile = (text: string) => {
    const b = parseBundle(text)
    setEnabled(b.basesEnabled)
    setPanelFlags(b.basesPanel ?? {})
    setLeaseFlags(b.basesLease ?? {})
    setView(b.view ?? DEFAULT_VIEW)
    setContracts(b.contracts)
    setAlerts(b.alerts)
    setProfile({ user: b.profile.user, key: b.profile.key ?? profile.key })
  }

  const toggle = (m: MenuName) => setOpen(open === m ? null : m)
  const btn = (m: MenuName, label: string, extra = '') => (
    <button className={`btn-${m} ${open === m ? 'active' : ''} ${extra}`} onClick={() => toggle(m)}>
      <Icon name={m} /> {label}
    </button>
  )

  return (
    <div className="app">
      <header ref={headerRef}>
        <div className="left">
          {btn('contracts', 'Contracts')}
          {btn('bases', 'Bases')}
          {btn('view', 'View')}
          {btn('alerts', `Alerts (${triggered})`, triggered > 0 ? 'alert-on' : '')}
        </div>
        <div className="totals">
          {snapshot?.ica !== undefined && (
            <span className="total-item ica" title="ICA balance">
              <Icon name="coin" size={16} /> {snapshot.ica.toLocaleString(undefined, { maximumFractionDigits: 0 })} ICA
            </span>
          )}
          {totals.map((t) => (
            <span key={t.ticker} className="total-item">
              <MaterialTag ticker={t.ticker} materials={materials} /> {t.amount.toLocaleString()}
            </span>
          ))}
        </div>
        <div className="right">
          <button className="btn-pulse" title="Pull from FIO now" onClick={() => void sync()} disabled={!hasProfile}>
            <Icon name="refresh" /> FIO: {ago(snapshot?.lastPull, tick)}
          </button>
          {btn('profile', profile.user)}
        </div>
        {open && (
          <div className={`menu menu-${open}`}>
            {open === 'contracts' && <ContractsMenu contracts={contracts} setContracts={setContracts} materials={materials} locs={locs} />}
            {open === 'bases' && <BasesMenu
                bases={allBases} enabled={enabled} setEnabled={setEnabled} panel={panelFlags} setPanel={setPanelFlags}
                lease={leaseFlags} setLease={setLeaseFlags} materials={materials}
              />}
            {open === 'view' && <ViewMenu view={view} setView={setView} />}
            {open === 'alerts' && (
              <AlertsMenu alerts={alerts} setAlerts={setAlerts} bases={allBases} materials={materials} onRefresh={sync} />
            )}
            {open === 'profile' && (
              <ProfileMenu
                key={profile.user + profile.key}
                profile={profile}
                onSave={(p) => { setProfile(p); setOpen(null) }}
                onExport={exportProfile}
                onImport={importProfile}
              />
            )}
          </div>
        )}
      </header>
      {error && <div className="banner">{error}</div>}
      <main>
        {view.left ? (
          <BasesPanel bases={ownedPanel} leases={leasedPanel} now={tick} onHide={() => setView({ ...view, left: false })} />
        ) : (
          <button className="rail rail-left" title="Show bases panel" onClick={() => setView({ ...view, left: true })}>»</button>
        )}
        <div className="center">
          {universe ? (
            <UniverseMap universe={universe} bases={activeBases} contracts={contracts} materials={materials} />
          ) : (
            <div className="muted pad">Loading universe…</div>
          )}
        </div>
        {view.right ? (
          <ContractsPanel contracts={contracts} materials={materials} onHide={() => setView({ ...view, right: false })} />
        ) : (
          <button className="rail rail-right" title="Show contracts panel" onClick={() => setView({ ...view, right: true })}>«</button>
        )}
      </main>
    </div>
  )
}
