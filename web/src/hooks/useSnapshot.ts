import { useCallback, useEffect, useState } from 'react'
import { loadSnapshot, syncNow } from '../api'
import type { ProfileEntry } from '../profiles'
import type { Snapshot } from '../types'

const SYNC_EVERY_MS = 10 * 60 * 1000

// The profile's FIO snapshot: the cached one first, then pulled on mount, on a timer and on demand.
export function useSnapshot(profile: ProfileEntry) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(() => loadSnapshot(localStorage, profile.id))
  const [error, setError] = useState('')

  const sync = useCallback(async () => {
    try {
      setSnapshot(await syncNow(profile))
      setError('')
    } catch (e) {
      setError((e as Error).message)
    }
  }, [profile])

  useEffect(() => {
    void sync()
    const timer = setInterval(() => void sync(), SYNC_EVERY_MS)
    return () => clearInterval(timer)
  }, [sync])

  return { snapshot, error, sync }
}
