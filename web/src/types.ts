export interface Planet { id: string; name: string }
export interface System {
  sid: string
  name: string
  id: string
  type: string
  x: number
  y: number
  z: number
  connections: string[]
  planets: Planet[]
  cx?: string
}
export interface Universe { systems: System[] }
export interface Material { ticker: string; name: string; category: string; weight: number; volume: number }
export type Materials = Record<string, Material>

export interface Burn { days: number; ticker: string }
export interface Incoming { amount: number; finishesAt?: number; cycleMs?: number }
export interface Lines { total: number; running: number }
export interface Base {
  siteId: string
  planetId: string
  planetName: string
  system: string
  outputs: string[]
  inputs: string[]
  making: boolean
  produced: string[]
  storage: Record<string, number>
  lines: Lines
  incoming?: Record<string, Incoming>
  finishesAt?: number
  finishesCycleMs?: number
  workforceBurn?: Burn
  productionBurn?: Burn
  workforceRates?: Record<string, number> // units consumed per day
  productionRates?: Record<string, number>
}
export interface Price { ask?: number; avg?: number }
export interface Snapshot { user: string; lastPull: string; bases: Base[]; ica?: number; currencies?: Record<string, number> }

export interface Profile { user: string; key: string }

export interface Contract {
  id: string
  side: 'buy' | 'sell'
  amount: number
  ticker: string
  price: number
  every: number // schedule, days
  delay: number // days before the schedule starts
  startDate: string // yyyy-mm-dd the contract was created
  who?: string // who the contract is with
  doneFor?: number // start day of the schedule period that was checked off
  from?: string // system or planet natural id
  to?: string
}

export type AlertOp = 'eq' | 'lt' | 'gt'
export interface Alert { id: string; ticker: string; base: string; op: AlertOp; amount: number }
