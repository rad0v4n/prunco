import { DEFAULT_VIEW, type Flags, type ViewState } from '../bases'
import { MAIN_CURRENCY } from '../currency'
import { scopedKey } from '../profiles'
import { DEFAULT_SUPPLIES, type Mode, type SupplySettings, type Tool } from '../supplies'
import type { Alert, Contract } from '../types'
import { useLocalStorage } from '../useLocalStorage'

// Every setting that belongs to one profile, persisted in the browser under that profile's keys.
export function useProfileSettings(id: string) {
  const [enabled, setEnabled] = useLocalStorage<Flags>(scopedKey(id, 'basesEnabled'), {})
  const [panelFlags, setPanelFlags] = useLocalStorage<Flags>(scopedKey(id, 'basesPanel'), {})
  const [leaseFlags, setLeaseFlags] = useLocalStorage<Flags>(scopedKey(id, 'basesLease'), {})
  const [view, setView] = useLocalStorage<ViewState>(scopedKey(id, 'view'), DEFAULT_VIEW)
  const [contracts, setContracts] = useLocalStorage<Contract[]>(scopedKey(id, 'contracts'), [])
  const [alerts, setAlerts] = useLocalStorage<Alert[]>(scopedKey(id, 'alerts'), [])
  const [mode, setMode] = useLocalStorage<Mode>(scopedKey(id, 'mode'), 'overview')
  const [tool, setTool] = useLocalStorage<Tool>(scopedKey(id, 'tool'), 'supplies')
  const [supplySettings, setSupplySettings] = useLocalStorage<SupplySettings>(scopedKey(id, 'supplies'), DEFAULT_SUPPLIES)
  const [currency, setCurrency] = useLocalStorage<string>(scopedKey(id, 'currency'), MAIN_CURRENCY)
  return {
    enabled, setEnabled, panelFlags, setPanelFlags, leaseFlags, setLeaseFlags, view, setView,
    contracts, setContracts, alerts, setAlerts, mode, setMode, tool, setTool,
    supplySettings, setSupplySettings, currency, setCurrency,
  }
}

export type ProfileSettings = ReturnType<typeof useProfileSettings>
