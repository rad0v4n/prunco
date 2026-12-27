// Package poller turns FIO responses into per-user snapshots and keeps them fresh.
package poller

import (
	"regexp"
	"sort"
	"strings"
	"time"

	"prunco/internal/fio"
	"prunco/internal/store"
)

type Base struct {
	SiteID     string             `json:"siteId"`
	PlanetID   string             `json:"planetId"`
	PlanetName string             `json:"planetName"`
	System     string             `json:"system"`
	Outputs    []string           `json:"outputs"`  // active outputs, or the last-made one when idle
	Inputs     []string           `json:"inputs"`   // inputs consumed by the base's orders
	Making     bool               `json:"making"`   // false when FIO shows nothing running
	Produced   []string           `json:"produced"` // everything this base has made so far
	Storage    map[string]float64 `json:"storage"`

	Lines           Lines                `json:"lines"`
	Incoming        map[string]*Incoming `json:"incoming"` // materials the running orders will produce
	FinishesCycleMs *int64               `json:"finishesCycleMs,omitempty"`
	FinishesAt      *int64               `json:"finishesAt,omitempty"`     // epoch ms when the running orders are all done
	WorkforceBurn   *Burn                `json:"workforceBurn,omitempty"`  // days of workforce supplies left
	ProductionBurn  *Burn                `json:"productionBurn,omitempty"` // days of production inputs left
	// Consumption per day of each material, used to plan supply purchases.
	WorkforceRates  map[string]float64 `json:"workforceRates"`
	ProductionRates map[string]float64 `json:"productionRates"`
}

type Snapshot struct {
	User     string    `json:"user"`
	LastPull time.Time `json:"lastPull"`
	Bases    []Base    `json:"bases"`
	// ICA is the wallet balance; nil when FIO did not provide it.
	ICA *float64 `json:"ica,omitempty"`
	// Currencies holds the balance of every currency, with the same wallet-first rule as ICA.
	Currencies map[string]float64 `json:"currencies,omitempty"`
}

// CurrencyBalances sums the wallet entries per currency, using every entry when none is a wallet.
func CurrencyBalances(liquid []fio.Liquid) map[string]float64 {
	wallet, all := map[string]float64{}, map[string]float64{}
	for _, l := range liquid {
		all[l.Currency] += l.Amount
		if strings.HasPrefix(strings.ToUpper(l.Source), "WALLET") {
			wallet[l.Currency] += l.Amount
		}
	}
	if len(wallet) > 0 {
		return wallet
	}
	if len(all) == 0 {
		return nil
	}
	return all
}

// ICABalance sums the ICA wallet entries, falling back to every ICA entry when none is a wallet.
func ICABalance(liquid []fio.Liquid) *float64 {
	var wallet, all float64
	var haveWallet, haveAny bool
	for _, l := range liquid {
		if l.Currency != "ICA" {
			continue
		}
		haveAny = true
		all += l.Amount
		if strings.HasPrefix(strings.ToUpper(l.Source), "WALLET") {
			haveWallet = true
			wallet += l.Amount
		}
	}
	switch {
	case haveWallet:
		return &wallet
	case haveAny:
		return &all
	}
	return nil
}

var planetSuffix = regexp.MustCompile(`[a-z]+$`)

// SystemOf derives the system natural id from a planet natural id (VH-331a -> VH-331).
func SystemOf(planetNaturalID string) string {
	return planetSuffix.ReplaceAllString(planetNaturalID, "")
}

func sortedKeys[V any](m map[string]V) []string {
	out := make([]string, 0, len(m))
	for k := range m {
		out = append(out, k)
	}
	sort.Strings(out)
	return out
}

// BuildSnapshot combines FIO data with the user's history (wf may be nil when unavailable), mutating hist with newly seen materials.
func BuildSnapshot(user string, now time.Time, sites []fio.Site, prod []fio.ProductionLine, stor []fio.StorageBlock, wf []fio.PlanetWorkforce, hist map[string]*store.BaseHistory) Snapshot {
	snap := Snapshot{User: user, LastPull: now, Bases: []Base{}}
	for _, site := range sites {
		id := site.PlanetIdentifier
		h := hist[id]
		if h == nil {
			h = &store.BaseHistory{}
			hist[id] = h
		}
		if h.Outputs == nil {
			h.Outputs = map[string]time.Time{}
		}
		if h.Inputs == nil {
			h.Inputs = map[string]time.Time{}
		}

		active := map[string]bool{}
		inputs := map[string]bool{}
		var siteLines []fio.ProductionLine
		for _, line := range prod {
			if line.SiteID != site.SiteID && !(line.SiteID == "" && line.PlanetNaturalID == id) {
				continue
			}
			siteLines = append(siteLines, line)
			for _, o := range line.Orders {
				for _, in := range o.Inputs {
					inputs[in.MaterialTicker] = true
				}
				if o.StartedEpochMs == nil || o.IsHalted {
					continue
				}
				for _, out := range o.Outputs {
					active[out.MaterialTicker] = true
				}
			}
		}

		for t := range active {
			h.Outputs[t] = now
		}
		for t := range inputs {
			h.Inputs[t] = now
		}
		if len(active) > 0 && !active[h.LastOutput] {
			h.LastOutput = sortedKeys(active)[0]
		}

		outs := sortedKeys(active)
		if len(outs) == 0 && h.LastOutput != "" {
			outs = []string{h.LastOutput}
		}

		storage := map[string]float64{}
		for _, blk := range stor {
			if blk.Type != "STORE" || blk.AddressableID != site.SiteID {
				continue
			}
			for _, it := range blk.StorageItems {
				storage[it.MaterialTicker] += it.MaterialAmount
			}
		}

		lines, finish, finishCycle, prodRates, incoming := lineStats(siteLines, now.UnixMilli())
		wfRates := workforceRates(wf, site.SiteID, id)
		snap.Bases = append(snap.Bases, Base{
			SiteID:     site.SiteID,
			PlanetID:   id,
			PlanetName: site.PlanetName,
			System:     SystemOf(id),
			Outputs:    outs,
			Inputs:     sortedKeys(inputs),
			Making:     len(active) > 0,
			Produced:   sortedKeys(h.Outputs),
			Storage:    storage,

			Lines:           lines,
			FinishesAt:      finish,
			FinishesCycleMs: finishCycle,
			Incoming:        incoming,
			WorkforceBurn:   burnDays(wfRates, storage),
			ProductionBurn:  burnDays(prodRates, storage),
			WorkforceRates:  wfRates,
			ProductionRates: prodRates,
		})
	}
	sort.Slice(snap.Bases, func(i, j int) bool { return snap.Bases[i].PlanetName < snap.Bases[j].PlanetName })
	return snap
}
