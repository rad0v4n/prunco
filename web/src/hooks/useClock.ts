import { useEffect, useState } from 'react'

// Current time in ms, refreshed every 30 seconds so relative times stay current.
export function useClock() {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])
  return now
}
