package api

import (
	"testing"

	"prunco/internal/fio"
	"prunco/internal/store"
)

func TestAddExchanges(t *testing.T) {
	u := &store.Universe{Systems: []store.System{{NaturalID: "OT-580"}, {NaturalID: "AW-006"}}}
	AddExchanges(u, []fio.Station{{SystemNaturalID: "OT-580", ComexCode: "NC1"}})
	if u.Systems[0].CX != "NC1" || u.Systems[1].CX != "" || u.Version != store.UniverseVersion {
		t.Fatalf("got %+v", u)
	}
}

func TestPricesFor(t *testing.T) {
	ask, avg := 12.5, 10.0
	got := PricesFor([]fio.ExchangePrice{
		{MaterialTicker: "H2O", ExchangeCode: "IC1", Ask: &ask, PriceAverage: &avg},
		{MaterialTicker: "H2O", ExchangeCode: "NC1"},
		{MaterialTicker: "RAT", ExchangeCode: "IC1", PriceAverage: &avg},
	}, "IC1")
	if len(got) != 2 || *got["H2O"].Ask != 12.5 || got["RAT"].Ask != nil || *got["RAT"].Avg != 10 {
		t.Fatalf("got %+v", got)
	}
}
