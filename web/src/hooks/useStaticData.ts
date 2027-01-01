import { useEffect, useState } from 'react'
import { getMaterials, getUniverse } from '../api'
import type { Materials, Universe } from '../types'

// Loads the game data that ships with the site (materials and the universe).
export function useStaticData() {
  const [universe, setUniverse] = useState<Universe | null>(null)
  const [materials, setMaterials] = useState<Materials>({})
  const [error, setError] = useState('')
  useEffect(() => {
    const fail = (e: Error) => setError(e.message)
    getUniverse().then(setUniverse).catch(fail)
    getMaterials().then(setMaterials).catch(fail)
  }, [])
  return { universe, materials, error }
}
