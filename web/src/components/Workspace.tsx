import { useMemo, useState } from 'react'
import { isTriggered, outputTotals } from '../alerts'
import { flagOn, isLease } from '../bases'
import { useClock } from '../hooks/useClock'
import { useProfileSettings } from '../hooks/useProfileSettings'
import { useSnapshot } from '../hooks/useSnapshot'
import { useStaticData } from '../hooks/useStaticData'
import { buildLocations } from '../locations'
import { exportProfile, importProfile } from '../profileFiles'
import type { ProfileEntry } from '../profiles'
import { ago } from '../time'
import { AlertsMenu } from './AlertsMenu'
import { BasesPanel } from './BasesPanel'
import { ContractsMenu, ContractsPanel } from './Contracts'
import { Header, type MenuName } from './Header'
import { BasesMenu, ProfileMenu, ViewMenu } from './Menus'
import { SuppliesView } from './SuppliesView'
import { Toasts } from './Toasts'
import { TopTotals } from './TopTotals'
import { UniverseMap } from './UniverseMap'

interface Props {
  profile: ProfileEntry
  profiles: ProfileEntry[]
  onSwitch: (id: string) => void
  onAdd: () => void
  onRemove: (id: string) => void
  onUpdate: (p: ProfileEntry) => void
}

// Everything shown for a profile that has credentials; remounted per profile so settings reload.
export function Workspace({ profile, profiles, onSwitch, onAdd, onRemove, onUpdate }: Props) {
  const s = useProfileSettings(profile.id)
  const { universe, materials, error: dataError } = useStaticData()
  const { snapshot, error: fioError, sync } = useSnapshot(profile)
  const now = useClock()
  const [open, setOpen] = useState<MenuName | null>(null)
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const [hovered, setHovered] = useState<string | null>(null)
  const [dismissed, setDismissed] = useState<string[]>([])

  const allBases = useMemo(() => snapshot?.bases ?? [], [snapshot])
  const activeBases = useMemo(() => allBases.filter((b) => s.enabled[b.planetId] !== false), [allBases, s.enabled])
  const locs = useMemo(() => buildLocations(universe), [universe])
  const panelBases = useMemo(() => allBases.filter((b) => flagOn(s.panelFlags, b.planetId)), [allBases, s.panelFlags])
  const totals = useMemo(() => outputTotals(activeBases), [activeBases])
  const hits = s.alerts.filter((a) => isTriggered(a, allBases) && !dismissed.includes(a.id))
  // Nothing picked means every material is shown; picking one hides the rest, and unpicking the last brings them all back.
  const pick = (ticker: string) => setPicked((p) => {
    const next = new Set(p)
    if (!next.delete(ticker)) next.add(ticker)
    return next
  })
  const focus = useMemo(() => (picked.size > 0 || hovered ? new Set([...picked, ...(hovered ? [hovered] : [])]) : null), [picked, hovered])
  const dismiss = (id: string) => setDismissed((d) => [...d, id])

  const overview = s.mode === 'overview'
  const error = fioError || dataError
  const closeAnd = (fn: () => void) => () => { fn(); setOpen(null) }

  const menus = {
    contracts: <ContractsMenu contracts={s.contracts} setContracts={s.setContracts} materials={materials} locs={locs} />,
    bases: (
      <BasesMenu
        bases={allBases} enabled={s.enabled} setEnabled={s.setEnabled} panel={s.panelFlags} setPanel={s.setPanelFlags}
        lease={s.leaseFlags} setLease={s.setLeaseFlags} materials={materials}
      />
    ),
    view: <ViewMenu view={s.view} setView={s.setView} />,
    alerts: (
      <AlertsMenu
        alerts={s.alerts} setAlerts={s.setAlerts} bases={allBases} materials={materials} dismissed={dismissed}
        onDismiss={dismiss} onRefresh={async () => { setDismissed([]); await sync() }}
      />
    ),
    profile: (
      <ProfileMenu
        key={profile.user + profile.key}
        profile={profile}
        profiles={profiles}
        onSwitch={(id) => { onSwitch(id); setOpen(null) }}
        onAdd={closeAnd(onAdd)}
        onRemove={onRemove}
        onSave={(p) => { onUpdate({ ...profile, ...p }); setOpen(null) }}
        onExport={(withKey) => exportProfile(profile, s, withKey)}
        onImport={(text) => onUpdate({ ...profile, ...importProfile(text, profile, s) })}
      />
    ),
  }

  return (
    <div className="app">
      <Header
        overview={overview}
        open={open}
        setOpen={setOpen}
        onToggleMode={() => { setOpen(null); s.setMode(overview ? 'tools' : 'overview') }}
        tool={s.tool}
        onTool={() => s.setTool('supplies')}
        alertCount={hits.length}
        profileName={profile.user}
        pulled={ago(snapshot?.lastPull, now)}
        onSync={() => void sync()}
        totals={<TopTotals snapshot={snapshot} currency={s.currency} setCurrency={s.setCurrency} totals={overview ? totals : null} materials={materials} picked={picked} onPick={pick} onHover={setHovered} />}
        menu={open && menus[open]}
      />
      {error && <div className="banner">{error}</div>}
      {overview ? (
        <main>
          {s.view.left ? (
            <BasesPanel
              bases={panelBases.filter((b) => !isLease(s.leaseFlags, b.planetId))}
              leases={panelBases.filter((b) => isLease(s.leaseFlags, b.planetId))}
              materials={materials} now={now} onHide={() => s.setView({ ...s.view, left: false })}
            />
          ) : (
            <button className="rail rail-left" title="Show bases panel" onClick={() => s.setView({ ...s.view, left: true })}>»</button>
          )}
          <div className="center">
            <Toasts hits={hits} bases={allBases} materials={materials} onDismiss={dismiss} />
            {universe ? (
              <UniverseMap universe={universe} bases={activeBases} contracts={s.contracts} materials={materials} focus={focus} />
            ) : (
              <div className="muted pad">Loading universe…</div>
            )}
          </div>
          {s.view.right ? (
            <ContractsPanel contracts={s.contracts} setContracts={s.setContracts} materials={materials} onHide={() => s.setView({ ...s.view, right: false })} />
          ) : (
            <button className="rail rail-right" title="Show contracts panel" onClick={() => s.setView({ ...s.view, right: true })}>«</button>
          )}
        </main>
      ) : (
        <main className="tools">
          {s.tool === 'supplies' && (
            <SuppliesView
              bases={allBases} leaseFlags={s.leaseFlags} materials={materials}
              settings={s.supplySettings} setSettings={s.setSupplySettings} tick={now}
            />
          )}
        </main>
      )}
    </div>
  )
}
