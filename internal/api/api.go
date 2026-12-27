// Package api exposes the HTTP API consumed by the frontend.
package api

import (
	"context"
	"encoding/json"
	"errors"
	"io/fs"
	"log"
	"net/http"
	"sort"
	"strings"
	"sync"
	"time"

	"prunco/internal/fio"
	"prunco/internal/poller"
	"prunco/internal/store"
)

type Server struct {
	FIO    *fio.Client
	Store  *store.Store
	Poller *poller.Service
	Static fs.FS // built frontend, may be empty
	uniMu  sync.Mutex
	matMu  sync.Mutex

	priceMu  sync.Mutex
	prices   []fio.ExchangePrice
	pricesAt time.Time
}

const pricesTTL = 5 * time.Minute

// Price is what a material costs on an exchange; Ask is the cheapest seller, Avg the fallback when nobody sells.
type Price struct {
	Ask *float64 `json:"ask,omitempty"`
	Avg *float64 `json:"avg,omitempty"`
}

// PricesFor picks the entries of one exchange, keyed by material ticker.
func PricesFor(all []fio.ExchangePrice, cx string) map[string]Price {
	out := map[string]Price{}
	for _, p := range all {
		if p.ExchangeCode == cx {
			out[p.MaterialTicker] = Price{Ask: p.Ask, Avg: p.PriceAverage}
		}
	}
	return out
}

// exchangePrices serves the exchange table from memory for a few minutes, since it is large and every user shares it.
func (s *Server) exchangePrices(w http.ResponseWriter, r *http.Request) {
	cx := strings.ToUpper(r.URL.Query().Get("cx"))
	if cx == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "cx required"})
		return
	}
	s.priceMu.Lock()
	defer s.priceMu.Unlock()
	if s.prices == nil || time.Since(s.pricesAt) > pricesTTL {
		all, err := s.FIO.ExchangePrices(r.Context())
		if err != nil {
			if s.prices == nil {
				writeErr(w, err)
				return
			}
			log.Printf("prices refresh: %v", err) // keep serving the older table
		} else {
			s.prices, s.pricesAt = all, time.Now()
		}
	}
	writeJSON(w, http.StatusOK, PricesFor(s.prices, cx))
}

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/universe", s.universe)
	mux.HandleFunc("GET /api/materials", s.materials)
	mux.HandleFunc("GET /api/prices", s.exchangePrices)
	mux.HandleFunc("POST /api/sync", s.sync)
	mux.HandleFunc("GET /api/snapshot", s.snapshot)
	if s.Static != nil {
		mux.Handle("/", spa(s.Static))
	}
	return mux
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Printf("encode: %v", err)
	}
}

func writeErr(w http.ResponseWriter, err error) {
	code := http.StatusBadGateway
	if errors.Is(err, fio.ErrUnauthorized) {
		code = http.StatusUnauthorized
	}
	writeJSON(w, code, map[string]string{"error": err.Error()})
}

// spa serves static files, falling back to index.html.
func spa(fsys fs.FS) http.Handler {
	files := http.FileServer(http.FS(fsys))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := strings.TrimPrefix(r.URL.Path, "/")
		if p != "" {
			if _, err := fs.Stat(fsys, p); err != nil {
				r.URL.Path = "/"
			}
		}
		files.ServeHTTP(w, r)
	})
}

func (s *Server) universe(w http.ResponseWriter, r *http.Request) {
	s.uniMu.Lock()
	defer s.uniMu.Unlock()
	var u *store.Universe
	s.Store.View(func(d *store.Data) { u = d.Universe })
	if u == nil || u.Version < store.UniverseVersion {
		fresh, err := s.loadUniverse(r.Context())
		switch {
		case err == nil:
			u = fresh
			if err := s.Store.Update(func(d *store.Data) { d.Universe = u }); err != nil {
				log.Printf("store: %v", err)
			}
		case u == nil:
			writeErr(w, err)
			return
		default:
			log.Printf("universe refresh: %v", err) // keep serving the older cache
		}
	}
	writeJSON(w, http.StatusOK, u)
}

func (s *Server) loadUniverse(ctx context.Context) (*store.Universe, error) {
	stars, err := s.FIO.SystemStars(ctx)
	if err != nil {
		return nil, err
	}
	planets, err := s.FIO.AllPlanets(ctx)
	if err != nil {
		return nil, err
	}
	u := BuildUniverse(stars, planets)
	// Stations only add the CX marker, so a failure here must not block the map.
	if stations, err := s.FIO.Stations(ctx); err != nil {
		log.Printf("stations: %v", err)
		u.Version = 0
	} else {
		AddExchanges(u, stations)
	}
	return u, nil
}

// AddExchanges marks the systems that contain a commodity exchange.
func AddExchanges(u *store.Universe, stations []fio.Station) {
	cx := map[string]string{}
	for _, st := range stations {
		cx[st.SystemNaturalID] = st.ComexCode
	}
	for i := range u.Systems {
		u.Systems[i].CX = cx[u.Systems[i].NaturalID]
	}
	u.Version = store.UniverseVersion
}

// BuildUniverse maps FIO systems and planets to the frontend model.
func BuildUniverse(stars []fio.SystemStar, planets []fio.PlanetListItem) *store.Universe {
	byID := map[string]string{}
	for _, st := range stars {
		byID[st.SystemID] = st.NaturalID
	}
	idx := map[string]int{}
	u := &store.Universe{Systems: make([]store.System, 0, len(stars))}
	for _, st := range stars {
		conns := []string{}
		for _, c := range st.Connections {
			if n, ok := byID[c.ConnectingID]; ok {
				conns = append(conns, n)
			}
		}
		idx[st.NaturalID] = len(u.Systems)
		u.Systems = append(u.Systems, store.System{
			ID: st.SystemID, Name: st.Name, NaturalID: st.NaturalID, Type: st.Type,
			X: st.PositionX, Y: st.PositionY, Z: st.PositionZ, Connections: conns, Planets: []store.Planet{},
		})
	}
	for _, p := range planets {
		if i, ok := idx[poller.SystemOf(p.PlanetNaturalID)]; ok {
			u.Systems[i].Planets = append(u.Systems[i].Planets, store.Planet{NaturalID: p.PlanetNaturalID, Name: p.PlanetName})
		}
	}
	for i := range u.Systems {
		ps := u.Systems[i].Planets
		sort.Slice(ps, func(a, b int) bool { return ps[a].NaturalID < ps[b].NaturalID })
	}
	return u
}

// materials returns the cached material table, fetching it from FIO only once.
func (s *Server) materials(w http.ResponseWriter, r *http.Request) {
	s.matMu.Lock()
	defer s.matMu.Unlock()
	var m map[string]store.Material
	s.Store.View(func(d *store.Data) { m = d.Materials })
	if len(m) == 0 {
		list, err := s.FIO.Materials(r.Context())
		if err != nil {
			writeErr(w, err)
			return
		}
		m = map[string]store.Material{}
		for _, x := range list {
			m[x.Ticker] = store.Material{Ticker: x.Ticker, Name: x.Name, Category: x.CategoryName, Weight: x.Weight, Volume: x.Volume}
		}
		if err := s.Store.Update(func(d *store.Data) { d.Materials = m }); err != nil {
			log.Printf("store: %v", err)
		}
	}
	writeJSON(w, http.StatusOK, m)
}

func (s *Server) sync(w http.ResponseWriter, r *http.Request) {
	user, key := r.Header.Get("X-FIO-User"), r.Header.Get("X-FIO-Key")
	if user == "" || key == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "username and FIO key required"})
		return
	}
	snap, err := s.Poller.Sync(r.Context(), user, key)
	if err != nil {
		writeErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, snap)
}

func (s *Server) snapshot(w http.ResponseWriter, r *http.Request) {
	snap, ok := s.Poller.Snapshot(r.Header.Get("X-FIO-User"))
	if !ok {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "no data yet; sync first"})
		return
	}
	writeJSON(w, http.StatusOK, snap)
}
