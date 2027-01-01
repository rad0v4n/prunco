import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getMaterials, getUniverse, loadHistory, loadSnapshot, syncNow } from './api'
import { OP_LABEL, currentAmount, isTriggered, outputTotals } from './alerts'
import { AlertsMenu } from './components/AlertsMenu'
import { ContractsMenu, ContractsPanel } from './components/Contracts'
import { BasesPanel } from './components/BasesPanel'
import { BasesMenu, ProfileMenu, ViewMenu } from './components/Menus'
import { HoverTip } from './components/HoverTip'
import { Icon } from './components/Icon'
import { SuppliesView } from './components/SuppliesView'
import { DEFAULT_SUPPLIES, type Mode, type SupplySettings, type Tool } from './supplies'
import { MaterialTag } from './components/MaterialTag'
import { UniverseMap } from './components/UniverseMap'
import { buildBundle, parseBundle } from './profileIO'
import { ACTIVE_KEY, ensureProfiles, newProfile, PROFILES_KEY, removeProfileData, scopedKey, type ProfileEntry } from './profiles'
import { DEFAULT_VIEW, flagOn, isLease, type Flags, type ViewState } from './bases'
import { MAIN_CURRENCY, balanceOf, currencyList, nextCurrency } from './currency'
import { buildLocations } from './locations'
import type { Alert, Contract, Materials, Profile, Snapshot, Universe } from './types'
import { useLocalStorage } from './useLocalStorage'

const SYNC_EVERY_MS = 10 * 60 * 1000

type MenuName = 'contracts' | 'bases' | 'view' | 'alerts' | 'profile'

function ago(iso?: string, now = Date.now()) {
  if (!iso) return 'never'
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000))
  return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ${m % 60}m ago`
}

ensureProfiles(localStorage)

export default function App() {
  const [profiles, setProfiles] = useLocalStorage<ProfileEntry[]>(PROFILES_KEY, [])
  const [activeId, setActiveId] = useLocalStorage<string>(ACTIVE_KEY, '')
  const active = profiles.find((p) => p.id === activeId) ?? profiles[0]

  const add = () => {
    const p = newProfile()
    setProfiles([...profiles, p])
    setActiveId(p.id)
  }
  const remove = (id: string) => {
    if (profiles.length < 2) return
    const rest = profiles.filter((p) => p.id !== id)
    removeProfileData(localStorage, id)
    setProfiles(rest)
    if (id === active.id) setActiveId(rest[0].id)
  }
  const update = (p: ProfileEntry) => setProfiles(profiles.map((x) => (x.id === p.id ? p : x)))

  // Remounting per profile reloads every per-profile setting from its own storage keys.
  return <Workspace key={active.id} profile={active} profiles={profiles} onSwitch={setActiveId} onAdd={add} onRemove={remove} onUpdate={update} />
}

interface WorkspaceProps {
  profile: ProfileEntry
  profiles: ProfileEntry[]
  onSwitch: (id: string) => void
  onAdd: () => void
  onRemove: (id: string) => void
  onUpdate: (p: ProfileEntry) => void
}

function Workspace({ profile, profiles, onSwitch, onAdd, onRemove, onUpdate }: WorkspaceProps) {
  const id = profile.id
  const setProfile = (p: Profile) => onUpdate({ ...profile, ...p })
  const [enabled, setEnabled] = useLocalStorage<Record<string, boolean>>(scopedKey(id, 'basesEnabled'), {})
  const [panelFlags, setPanelFlags] = useLocalStorage<Flags>(scopedKey(id, 'basesPanel'), {})
  const [leaseFlags, setLeaseFlags] = useLocalStorage<Flags>(scopedKey(id, 'basesLease'), {})
  const [view, setView] = useLocalStorage<ViewState>(scopedKey(id, 'view'), DEFAULT_VIEW)
  const [contracts, setContracts] = useLocalStorage<Contract[]>(scopedKey(id, 'contracts'), [])
  const [alerts, setAlerts] = useLocalStorage<Alert[]>(scopedKey(id, 'alerts'), [])

  const [mode, setMode] = useLocalStorage<Mode>(scopedKey(id, 'mode'), 'overview')
  const [tool, setTool] = useLocalStorage<Tool>(scopedKey(id, 'tool'), 'supplies')
  const [supplySettings, setSupplySettings] = useLocalStorage<SupplySettings>(scopedKey(id, 'supplies'), DEFAULT_SUPPLIES)
  const [currency, setCurrency] = useLocalStorage<string>(scopedKey(id, 'currency'), MAIN_CURRENCY)
  const [universe, setUniverse] = useState<Universe | null>(null)
  const [materials, setMaterials] = useState<Materials>({})
  const [snapshot, setSnapshot] = useState<Snapshot | null>(() => loadSnapshot(localStorage, id))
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

  // FIO is pulled straight from the browser while the page is open.
  useEffect(() => {
    if (!hasProfile) return
    const timer = setInterval(() => void sync(), SYNC_EVERY_MS)
    return () => clearInterval(timer)
  }, [sync, hasProfile])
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
  const currencies = useMemo(() => currencyList(snapshot), [snapshot])
  const shownCurrency = currencies.includes(currency) ? currency : MAIN_CURRENCY
  const balance = snapshot ? balanceOf(snapshot, shownCurrency) : undefined
  const totals = useMemo(() => outputTotals(activeBases), [activeBases])
  const [dismissed, setDismissed] = useState<string[]>([])
  const hits = alerts.filter((a) => isTriggered(a, allBases) && !dismissed.includes(a.id))
  const triggered = hits.length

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
    const bundle = buildBundle(profile, enabled, contracts, alerts, includeKey, { basesPanel: panelFlags, basesLease: leaseFlags, view, supplies: supplySettings, history: loadHistory(localStorage, id) })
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
    setSupplySettings(b.supplies ?? DEFAULT_SUPPLIES)
    if (b.history) localStorage.setItem(scopedKey(id, 'history'), JSON.stringify(b.history))
    setContracts(b.contracts)
    setAlerts(b.alerts)
    setProfile({ user: b.profile.user, key: b.profile.key ?? profile.key })
  }

  const overview = mode === 'overview'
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
          <button
            className="btn-mode"
            title={overview ? 'Overview (click for tools)' : 'Tools (click for overview)'}
            onClick={() => { setOpen(null); setMode(overview ? 'tools' : 'overview') }}
          >
            <Icon name={overview ? 'eye' : 'hammer'} size={18} />
          </button>
          {overview ? (
            <>
              {btn('contracts', 'Contracts')}
              {btn('bases', 'Bases')}
              {btn('view', 'View')}
              {btn('alerts', `Alerts (${triggered})`, triggered > 0 ? 'alert-on' : '')}
            </>
          ) : (
            <button className={`btn-tool ${tool === 'supplies' ? 'active' : ''}`} onClick={() => setTool('supplies')}>
              <Icon name="supplies" /> Supplies
            </button>
          )}
        </div>
        <div className="totals">
          {balance !== undefined && (
            <HoverTip
              className="ica"
              tip={Object.entries(snapshot?.currencies ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([c, v]) => (
                <Fragment key={c}><span>{c}</span><b>{Math.round(v).toLocaleString()}</b></Fragment>
              ))}
            >
              <button
                className="currency" title={currencies.length > 1 ? 'Switch currency' : undefined}
                onClick={() => setCurrency(nextCurrency(currencies, shownCurrency))}
              >
                <Icon name="coin" size={16} /> {balance.toLocaleString(undefined, { maximumFractionDigits: 0 })} {shownCurrency}
              </button>
            </HoverTip>
          )}
          {overview && balance !== undefined && totals.length > 0 && <span className="splitter" />}
          {overview && totals.map((t) => (
            <HoverTip
              key={t.ticker}
              tip={<>
                <span>Now</span><b>{t.amount.toLocaleString()}</b>
                <span>Incoming</span><b className="plus">+{Math.round(t.incoming).toLocaleString()}</b>
                <span>After orders</span><b>{Math.round(t.amount + t.incoming).toLocaleString()}</b>
              </>}
            >
              <MaterialTag ticker={t.ticker} materials={materials} /> {t.amount.toLocaleString()}
            </HoverTip>
          ))}
        </div>
        <div className="right">
          <button className="btn-pulse" title="Pull from FIO now" onClick={() => void sync()} disabled={!hasProfile}>
            <Icon name="refresh" /> FIO: {ago(snapshot?.lastPull, tick)}
          </button>
          {btn('profile', profile.user || 'Profile')}
        </div>
        {open && (overview || open === 'profile') && (
          <div className={`menu menu-${open}`}>
            {open === 'contracts' && <ContractsMenu contracts={contracts} setContracts={setContracts} materials={materials} locs={locs} />}
            {open === 'bases' && <BasesMenu
                bases={allBases} enabled={enabled} setEnabled={setEnabled} panel={panelFlags} setPanel={setPanelFlags}
                lease={leaseFlags} setLease={setLeaseFlags} materials={materials}
              />}
            {open === 'view' && <ViewMenu view={view} setView={setView} />}
            {open === 'alerts' && (
              <AlertsMenu
                alerts={alerts} setAlerts={setAlerts} bases={allBases} materials={materials} dismissed={dismissed}
                onDismiss={(aid) => setDismissed((d) => [...d, aid])}
                onRefresh={async () => { setDismissed([]); await sync() }}
              />
            )}
            {open === 'profile' && (
              <ProfileMenu
                key={profile.user + profile.key}
                profile={profile}
                profiles={profiles}
                onSwitch={(pid) => { onSwitch(pid); setOpen(null) }}
                onAdd={() => { onAdd(); setOpen(null) }}
                onRemove={onRemove}
                onSave={(p) => { setProfile(p); setOpen(null) }}
                onExport={exportProfile}
                onImport={importProfile}
              />
            )}
          </div>
        )}
      </header>
      {error && <div className="banner">{error}</div>}
      {overview ? (
      <main>
          {view.left ? (
            <BasesPanel bases={ownedPanel} leases={leasedPanel} materials={materials} now={tick} onHide={() => setView({ ...view, left: false })} />
          ) : (
            <button className="rail rail-left" title="Show bases panel" onClick={() => setView({ ...view, left: true })}>»</button>
          )}
          <div className="center">
            <div className="toasts">
              {hits.map((a) => (
                <div key={a.id} className="toast">
                  <span>
                    <MaterialTag ticker={a.ticker} materials={materials} /> on {allBases.find((b) => b.planetId === a.base)?.planetName ?? a.base}:{' '}
                    <strong>{currentAmount(a, allBases)}</strong> ({OP_LABEL[a.op]} {a.amount})
                  </span>
                  <button title="Close" onClick={() => setDismissed((d) => [...d, a.id])}><Icon name="close" /></button>
                </div>
              ))}
            </div>
            {universe ? (
              <UniverseMap universe={universe} bases={activeBases} contracts={contracts} materials={materials} />
            ) : (
              <div className="muted pad">Loading universe…</div>
            )}
          </div>
          {view.right ? (
            <ContractsPanel contracts={contracts} setContracts={setContracts} materials={materials} onHide={() => setView({ ...view, right: false })} />
          ) : (
            <button className="rail rail-right" title="Show contracts panel" onClick={() => setView({ ...view, right: true })}>«</button>
          )}
        </main>
      ) : (
        <main className="tools">
          {tool === 'supplies' && (
            <SuppliesView
              bases={allBases} leaseFlags={leaseFlags} materials={materials}
              settings={supplySettings} setSettings={setSupplySettings} tick={tick}
            />
          )}
        </main>
      )}
    </div>
  )
}
