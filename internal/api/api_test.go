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
