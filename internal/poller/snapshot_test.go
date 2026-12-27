package poller

import (
	"reflect"
	"testing"
	"time"

	"prunco/internal/fio"
	"prunco/internal/store"
)

func ms(v int64) *int64 { return &v }

func TestBuildSnapshotFallsBackToLastMade(t *testing.T) {
	sites := []fio.Site{{SiteID: "s1", PlanetIdentifier: "VH-331a", PlanetName: "Promitor"}}
	stor := []fio.StorageBlock{
		{AddressableID: "s1", Type: "STORE", StorageItems: []fio.StorageItem{{MaterialTicker: "GRN", MaterialAmount: 2000}}},
		{AddressableID: "s1", Type: "WAREHOUSE_STORE", StorageItems: []fio.StorageItem{{MaterialTicker: "GRN", MaterialAmount: 5}}},
	}
	hist := map[string]*store.BaseHistory{}
	now := time.Now()

	prod := []fio.ProductionLine{{SiteID: "s1", Orders: []fio.ProductionOrder{{
		Inputs:  []fio.MaterialAmount{{MaterialTicker: "H2O"}},
		Outputs: []fio.MaterialAmount{{MaterialTicker: "GRN"}}, StartedEpochMs: ms(1),
	}}}}
	s := BuildSnapshot("u", now, sites, prod, stor, nil, hist)
	b := s.Bases[0]
	if !b.Making || !reflect.DeepEqual(b.Outputs, []string{"GRN"}) || !reflect.DeepEqual(b.Inputs, []string{"H2O"}) {
		t.Fatalf("active: %+v", b)
	}
	if b.System != "VH-331" || b.Storage["GRN"] != 2000 {
		t.Fatalf("system/storage: %+v", b)
	}

	s = BuildSnapshot("u", now, sites, nil, stor, nil, hist)
	b = s.Bases[0]
	if b.Making || !reflect.DeepEqual(b.Outputs, []string{"GRN"}) || !reflect.DeepEqual(b.Produced, []string{"GRN"}) {
		t.Fatalf("idle fallback: %+v", b)
	}
}

func TestICABalance(t *testing.T) {
	if ICABalance([]fio.Liquid{{Source: "WALLET.IC1", Currency: "AIC", Amount: 5}}) != nil {
		t.Fatal("expected nil without ICA entries")
	}
	got := ICABalance([]fio.Liquid{
		{Source: "WALLET.IC1", Currency: "ICA", Amount: 100},
		{Source: "WALLET.NC1", Currency: "NCC", Amount: 7},
		{Source: "OTHER", Currency: "ICA", Amount: 50},
	})
	if got == nil || *got != 100 {
		t.Fatalf("got %v, want 100", got)
	}
}

func TestProductionBurnSlotsRunInParallel(t *testing.T) {
	const day = 24 * 60 * 60 * 1000
	started, done := int64(1), int64(day)
	o := func() fio.ProductionOrder {
		return fio.ProductionOrder{Inputs: []fio.MaterialAmount{{MaterialTicker: "H2O", MaterialAmount: 10}}, StartedEpochMs: &started, CompletionEpochMs: &done, DurationMs: day, Recurring: true}
	}
	lines := []fio.ProductionLine{{Capacity: 4, Orders: []fio.ProductionOrder{o(), o(), o(), o()}}}
	b := lineBurnOf(lines, map[string]float64{"H2O": 80}, 0)
	if b == nil || b.Ticker != "H2O" || b.Days != 2 {
		t.Fatalf("want H2O 2 days (4 parallel orders at 10/day), got %+v", b)
	}
}

func TestBurnAndLines(t *testing.T) {
	const day = 24 * 60 * 60 * 1000
	sites := []fio.Site{{SiteID: "s1", PlanetIdentifier: "VH-331a", PlanetName: "Promitor"}}
	stor := []fio.StorageBlock{{AddressableID: "s1", Type: "STORE", StorageItems: []fio.StorageItem{
		{MaterialTicker: "RAT", MaterialAmount: 30}, {MaterialTicker: "DW", MaterialAmount: 100}, {MaterialTicker: "H2O", MaterialAmount: 60},
	}}}
	wf := []fio.PlanetWorkforce{{SiteID: "s1", Workforces: []fio.WorkforceLevel{
		{WorkforceNeeds: []fio.WorkforceNeed{{MaterialTicker: "RAT", UnitsPerInterval: 10}, {MaterialTicker: "DW", UnitsPerInterval: 5}}},
		{WorkforceNeeds: []fio.WorkforceNeed{{MaterialTicker: "RAT", UnitsPerInterval: 5}}},
	}}}
	started, c1, c2 := int64(1), int64(5*day), int64(9*day)
	prod := []fio.ProductionLine{
		{SiteID: "s1", Capacity: 3, Orders: []fio.ProductionOrder{
			{Inputs: []fio.MaterialAmount{{MaterialTicker: "H2O", MaterialAmount: 20}}, Outputs: []fio.MaterialAmount{{MaterialTicker: "GRN", MaterialAmount: 452}}, StartedEpochMs: &started, CompletionEpochMs: &c1, DurationMs: day},
			// queued: neither consumes nor moves finishesAt until it starts
			{Inputs: []fio.MaterialAmount{{MaterialTicker: "H2O", MaterialAmount: 20}}, CompletionEpochMs: &c2, DurationMs: day},
		}},
		{SiteID: "s1", Orders: []fio.ProductionOrder{{StartedEpochMs: &started, IsHalted: true, CompletionEpochMs: &c2, DurationMs: day}}},
	}
	b := BuildSnapshot("u", time.Now(), sites, prod, stor, wf, map[string]*store.BaseHistory{}).Bases[0]
	if b.Lines.Total != 3 || b.Lines.Running != 1 {
		t.Fatalf("lines: %+v", b.Lines)
	}
	if b.Incoming["GRN"] == nil || b.Incoming["GRN"].Amount != 452 || b.Incoming["GRN"].FinishesAt == nil || *b.Incoming["GRN"].FinishesAt != c1 {
		t.Fatalf("incoming: %+v", b.Incoming)
	}
	if b.FinishesAt == nil || *b.FinishesAt != c1 {
		t.Fatalf("finish: %v", b.FinishesAt)
	}
	if b.WorkforceBurn == nil || b.WorkforceBurn.Ticker != "RAT" || b.WorkforceBurn.Days != 2 {
		t.Fatalf("workforce burn: %+v", b.WorkforceBurn)
	}
	// 40 H2O per 2-day cycle = 20/day, 60 in stock
	if b.ProductionBurn == nil || b.ProductionBurn.Ticker != "H2O" || b.ProductionBurn.Days != 3 {
		t.Fatalf("production burn: %+v", b.ProductionBurn)
	}

	b = BuildSnapshot("u", time.Now(), sites, nil, stor, nil, map[string]*store.BaseHistory{}).Bases[0]
	if b.WorkforceBurn != nil || b.ProductionBurn != nil || b.FinishesAt != nil || b.Lines.Total != 0 {
		t.Fatalf("expected no burn data: %+v", b)
	}
}

func TestCurrencyBalances(t *testing.T) {
	got := CurrencyBalances([]fio.Liquid{
		{Source: "WALLET.IC1", Currency: "ICA", Amount: 100},
		{Source: "WALLET.AI1", Currency: "AIC", Amount: 7},
		{Source: "OTHER", Currency: "NCC", Amount: 50},
	})
	if len(got) != 2 || got["ICA"] != 100 || got["AIC"] != 7 {
		t.Fatalf("got %v", got)
	}
	if CurrencyBalances(nil) != nil {
		t.Fatal("expected nil")
	}
}

func TestRecurringCompletionRollsForward(t *testing.T) {
	past, d := int64(1000), int64(300)
	o := fio.ProductionOrder{CompletionEpochMs: &past, DurationMs: d, Recurring: true}
	if at, _ := completion(o, 1700); at != 1900 {
		t.Fatalf("got %d", at)
	}
	o.Recurring = false
	if at, _ := completion(o, 1700); at != 1000 {
		t.Fatalf("non-recurring must stay: %d", at)
	}
}

func lineBurnOf(lines []fio.ProductionLine, storage map[string]float64, now int64) *Burn {
	_, _, _, rates, _ := lineStats(lines, now)
	return burnDays(rates, storage)
}
