import { Onboarding } from './components/Onboarding'
import { Workspace } from './components/Workspace'
import { ACTIVE_KEY, ensureProfiles, newProfile, PROFILES_KEY, removeProfileData, type ProfileEntry } from './profiles'
import { useLocalStorage } from './useLocalStorage'

ensureProfiles(localStorage)

export const hasCredentials = (p: ProfileEntry) => p.user.trim() !== '' && p.key.trim() !== ''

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

  if (!hasCredentials(active)) {
    return <Onboarding onSave={(p) => update({ ...active, ...p })} onCancel={profiles.length > 1 ? () => remove(active.id) : undefined} />
  }
  return <Workspace key={active.id} profile={active} profiles={profiles} onSwitch={setActiveId} onAdd={add} onRemove={remove} onUpdate={update} />
}
