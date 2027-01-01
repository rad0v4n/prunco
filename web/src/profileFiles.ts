import { DEFAULT_SUPPLIES } from './supplies'
import { DEFAULT_VIEW } from './bases'
import { loadHistory } from './api'
import type { ProfileSettings } from './hooks/useProfileSettings'
import { buildBundle, parseBundle } from './profileIO'
import { scopedKey, type ProfileEntry } from './profiles'
import type { Profile } from './types'

// Downloads the profile's settings as a JSON file; the FIO key only goes in when asked.
export function exportProfile(profile: ProfileEntry, s: ProfileSettings, includeKey: boolean) {
  const bundle = buildBundle(profile, s.enabled, s.contracts, s.alerts, includeKey, {
    basesPanel: s.panelFlags, basesLease: s.leaseFlags, view: s.view, supplies: s.supplySettings, history: loadHistory(localStorage, profile.id),
  })
  const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `prun-profile${profile.user ? `-${profile.user}` : ''}.json`
  a.click()
  URL.revokeObjectURL(url)
}

// Applies an exported file to the profile and returns the credentials to save (the existing key is kept when the file has none).
export function importProfile(text: string, profile: ProfileEntry, s: ProfileSettings): Profile {
  const b = parseBundle(text)
  s.setEnabled(b.basesEnabled)
  s.setPanelFlags(b.basesPanel ?? {})
  s.setLeaseFlags(b.basesLease ?? {})
  s.setView(b.view ?? DEFAULT_VIEW)
  s.setSupplySettings(b.supplies ?? DEFAULT_SUPPLIES)
  if (b.history) localStorage.setItem(scopedKey(profile.id, 'history'), JSON.stringify(b.history))
  s.setContracts(b.contracts)
  s.setAlerts(b.alerts)
  return { user: b.profile.user, key: b.profile.key ?? profile.key }
}
