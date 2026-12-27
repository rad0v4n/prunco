package poller

import (
	"math"

	"prunco/internal/fio"
)

const msPerDay = 24 * 60 * 60 * 1000.0

// Burn is how many days a stock of one category of supplies lasts and which material runs out first.
type Burn struct {
	Days   float64 `json:"days"`
	Ticker string  `json:"ticker"`
}

// Incoming is what the running orders will add of one material and when the last of them completes.
type Incoming struct {
	Amount     float64 `json:"amount"`
	FinishesAt *int64  `json:"finishesAt,omitempty"`
	// CycleMs is set when the last order repeats; the UI rolls FinishesAt forward by it between pulls.
	CycleMs *int64 `json:"cycleMs,omitempty"`
}

// Lines summarises the order slots of one base: Running orders out of Total slots.
type Lines struct {
	Total   int `json:"total"`
	Running int `json:"running"`
}

// completion is when the running order next completes. FIO can report a recurring order's last
// completion, which is already past, so it is rolled forward by whole cycles to the next one.
func completion(o fio.ProductionOrder, now int64) (int64, bool) {
	if o.CompletionEpochMs == nil {
		return 0, false
	}
	at := *o.CompletionEpochMs
	if o.Recurring && o.DurationMs > 0 && at <= now {
		at += ((now-at)/o.DurationMs + 1) * o.DurationMs
	}
	return at, true
}

func cycleOf(o fio.ProductionOrder) *int64 {
	if !o.Recurring || o.DurationMs <= 0 {
		return nil
	}
	v := o.DurationMs
	return &v
}

func running(o fio.ProductionOrder) bool { return o.StartedEpochMs != nil && !o.IsHalted }

// burnDays returns the shortest time any consumed material lasts; nil when nothing is consumed.
func burnDays(perDay map[string]float64, storage map[string]float64) *Burn {
	var out *Burn
	for t, rate := range perDay {
		if rate <= 0 {
			continue
		}
		d := storage[t] / rate
		if out == nil || d < out.Days || (d == out.Days && t < out.Ticker) {
			out = &Burn{Days: d, Ticker: t}
		}
	}
	return out
}

// workforceRates is the workforce consumption per day of every material at one base.
func workforceRates(wf []fio.PlanetWorkforce, siteID, planetID string) map[string]float64 {
	perDay := map[string]float64{}
	for _, p := range wf {
		if p.SiteID != siteID && p.PlanetNaturalID != planetID {
			continue
		}
		for _, lvl := range p.Workforces {
			for _, n := range lvl.WorkforceNeeds {
				perDay[n.MaterialTicker] += n.UnitsPerInterval
			}
		}
	}
	return perDay
}

// lineStats looks only at orders that are running now (incoming is what they will produce); queued orders do not extend finishesAt.
// Order slots run in parallel, so production consumption adds up the running orders' own rates.
func lineStats(lines []fio.ProductionLine, now int64) (Lines, *int64, *int64, map[string]float64, map[string]*Incoming) {
	var stats Lines
	incoming := map[string]*Incoming{}
	var finish, finishCycle *int64
	perDay := map[string]float64{}
	for _, line := range lines {
		runningHere := 0
		for _, o := range line.Orders {
			if !running(o) {
				continue
			}
			runningHere++
			for _, out := range o.Outputs {
				in := incoming[out.MaterialTicker]
				if in == nil {
					in = &Incoming{}
					incoming[out.MaterialTicker] = in
				}
				in.Amount += out.MaterialAmount
				if at, ok := completion(o, now); ok && (in.FinishesAt == nil || at > *in.FinishesAt) {
					in.FinishesAt, in.CycleMs = &at, cycleOf(o)
				}
			}
			if at, ok := completion(o, now); ok && (finish == nil || at > *finish) {
				finish, finishCycle = &at, cycleOf(o)
			}
			// Slots run in parallel, so every running order consumes its own inputs once per its own duration.
			if o.DurationMs > 0 {
				for _, in := range o.Inputs {
					perDay[in.MaterialTicker] += in.MaterialAmount / float64(o.DurationMs) * msPerDay
				}
			}
		}
		stats.Running += runningHere
		stats.Total += max(line.Capacity, runningHere)
	}
	for t, r := range perDay {
		perDay[t] = math.Round(r*1e6) / 1e6
	}
	return stats, finish, finishCycle, perDay, incoming
}
