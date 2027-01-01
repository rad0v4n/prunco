import type { Materials, Universe } from './types'

export { getPrices } from './fio/prices'
export { loadHistory, loadSnapshot, syncNow } from './fio/sync'

// Static game data is committed to the repo under public/data and refreshed by a scheduled GitHub Action.
async function staticData<T>(name: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`)
  if (!res.ok) throw new Error(`Could not load ${name} data (HTTP ${res.status})`)
  return (await res.json()) as T
}

export const getUniverse = () => staticData<Universe>('universe')
export const getMaterials = () => staticData<Materials>('materials')
