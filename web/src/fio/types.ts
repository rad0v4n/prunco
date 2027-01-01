// Shapes of the FIO REST API (https://doc.fnar.net) responses that Prunco reads.

export interface SystemStar {
  SystemId: string
  Name: string
  NaturalId: string
  Type: string
  PositionX: number
  PositionY: number
  PositionZ: number
  Connections?: { ConnectingId: string }[]
}

export interface FioMaterial {
  Ticker: string
  Name: string
  CategoryName: string
  Weight: number
  Volume: number
}

export interface PlanetListItem { PlanetNaturalId: string; PlanetName: string }

export interface Site { SiteId: string; PlanetId?: string; PlanetIdentifier: string; PlanetName: string }

export interface MaterialAmount { MaterialTicker: string; MaterialAmount: number }

export interface ProductionOrder {
  Inputs?: MaterialAmount[] | null
  Outputs?: MaterialAmount[] | null
  StartedEpochMs?: number | null
  CompletionEpochMs?: number | null
  DurationMs?: number | null
  IsHalted?: boolean
  Recurring?: boolean
}

export interface ProductionLine {
  SiteId?: string
  PlanetNaturalId?: string
  Type?: string
  Capacity?: number
  Orders?: ProductionOrder[] | null
}

export interface StorageBlock {
  AddressableId: string
  Type: string
  StorageItems?: MaterialAmount[] | null
}

// One liquid asset entry, e.g. Source "WALLET.IC1" holding Currency "ICA".
export interface Liquid { Source: string; Currency: string; Amount: number }

export interface WorkforceNeed { MaterialTicker: string; UnitsPerInterval: number } // per day for the whole population
export interface WorkforceLevel { WorkforceTypeName?: string; WorkforceNeeds?: WorkforceNeed[] | null }
export interface PlanetWorkforce { SiteId?: string; PlanetNaturalId?: string; Workforces?: WorkforceLevel[] | null }

// A commodity exchange station; ComexCode is the exchange, e.g. "NC1".
export interface Station { Name: string; SystemNaturalId: string; ComexCode: string }

export interface ExchangePrice {
  MaterialTicker: string
  ExchangeCode: string
  Ask?: number | null
  Bid?: number | null
  PriceAverage?: number | null
}
