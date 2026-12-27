package fio

type SystemStar struct {
	SystemID    string `json:"SystemId"`
	Name        string
	NaturalID   string `json:"NaturalId"`
	Type        string
	PositionX   float64
	PositionY   float64
	PositionZ   float64
	Connections []struct {
		ConnectingID string `json:"ConnectingId"`
	}
}

type Material struct {
	Ticker       string
	Name         string
	CategoryName string
	Weight       float64
	Volume       float64
}

type PlanetListItem struct {
	PlanetNaturalID string `json:"PlanetNaturalId"`
	PlanetName      string
}

type Site struct {
	SiteID           string `json:"SiteId"`
	PlanetID         string `json:"PlanetId"`
	PlanetIdentifier string
	PlanetName       string
}

type MaterialAmount struct {
	MaterialTicker string
	MaterialAmount float64
}

type ProductionOrder struct {
	Inputs            []MaterialAmount
	Outputs           []MaterialAmount
	StartedEpochMs    *int64
	CompletionEpochMs *int64
	DurationMs        int64
	IsHalted          bool
	Recurring         bool
}

type ProductionLine struct {
	SiteID          string `json:"SiteId"`
	PlanetNaturalID string `json:"PlanetNaturalId"`
	Type            string
	Capacity        int
	Orders          []ProductionOrder
}

type StorageItem struct {
	MaterialTicker string
	MaterialAmount float64
}

type StorageBlock struct {
	AddressableID string `json:"AddressableId"`
	Type          string
	StorageItems  []StorageItem
}

// Liquid is one liquid asset entry, e.g. Source "WALLET.IC1" holding Currency "ICA".
type Liquid struct {
	Source   string  `json:"Source"`
	Currency string  `json:"Currency"`
	Amount   float64 `json:"Amount"`
}

type WorkforceNeed struct {
	MaterialTicker   string
	UnitsPerInterval float64 // consumed per day for the whole population
}

type WorkforceLevel struct {
	WorkforceTypeName string
	WorkforceNeeds    []WorkforceNeed
}

// PlanetWorkforce is one planet's entry of /workforce/{user}.
type PlanetWorkforce struct {
	SiteID          string `json:"SiteId"`
	PlanetNaturalID string `json:"PlanetNaturalId"`
	Workforces      []WorkforceLevel
}

// Station is a commodity exchange station; ComexCode is the exchange, e.g. "NC1".
type Station struct {
	Name            string
	SystemNaturalID string `json:"SystemNaturalId"`
	ComexCode       string
}

// ExchangePrice is one material's market summary on one commodity exchange.
type ExchangePrice struct {
	MaterialTicker string
	ExchangeCode   string
	Ask            *float64
	Bid            *float64
	PriceAverage   *float64
}
