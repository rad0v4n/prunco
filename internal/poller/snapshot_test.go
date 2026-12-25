package poller

import (
	"reflect"
	"testing"
	"time"

	"prunapp/internal/fio"
	"prunapp/internal/store"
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
	s := BuildSnapshot("u", now, sites, prod, stor, hist)
	b := s.Bases[0]
	if !b.Making || !reflect.DeepEqual(b.Outputs, []string{"GRN"}) || !reflect.DeepEqual(b.Inputs, []string{"H2O"}) {
		t.Fatalf("active: %+v", b)
	}
	if b.System != "VH-331" || b.Storage["GRN"] != 2000 {
		t.Fatalf("system/storage: %+v", b)
	}

	s = BuildSnapshot("u", now, sites, nil, stor, hist)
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
