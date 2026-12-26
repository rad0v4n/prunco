// Package store persists backend-side data (material cache, universe cache, production history) in a JSON file.
package store

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"sync"
	"time"
)

type Material struct {
	Ticker   string  `json:"ticker"`
	Name     string  `json:"name"`
	Category string  `json:"category"`
	Weight   float64 `json:"weight"`
	Volume   float64 `json:"volume"`
}

type Planet struct {
	NaturalID string `json:"id"`
	Name      string `json:"name"`
}

type System struct {
	ID          string   `json:"sid"`
	Name        string   `json:"name"`
	NaturalID   string   `json:"id"`
	Type        string   `json:"type"`
	X           float64  `json:"x"`
	Y           float64  `json:"y"`
	Z           float64  `json:"z"`
	Connections []string `json:"connections"`
	Planets     []Planet `json:"planets"`
	CX          string   `json:"cx,omitempty"` // commodity exchange code when the system has one
}

// UniverseVersion is bumped when the cached universe gains data, so old caches get rebuilt.
const UniverseVersion = 2

type Universe struct {
	Version int      `json:"version,omitempty"`
	Systems []System `json:"systems"`
}

// BaseHistory records what a base has produced/consumed so far.
type BaseHistory struct {
	Outputs    map[string]time.Time `json:"outputs"`    // ticker -> last seen
	Inputs     map[string]time.Time `json:"inputs"`     // ticker -> last seen
	LastOutput string               `json:"lastOutput"` // most recently seen output ticker
}

type Data struct {
	Materials map[string]Material                `json:"materials"`
	Universe  *Universe                          `json:"universe,omitempty"`
	History   map[string]map[string]*BaseHistory `json:"history"` // user -> planet natural id -> history
	LastPull  map[string]time.Time               `json:"lastPull"`
}

type Store struct {
	mu   sync.Mutex
	path string
	data Data
}

func Open(path string) (*Store, error) {
	s := &Store{path: path}
	b, err := os.ReadFile(path)
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return nil, err
	}
	if err == nil {
		if err := json.Unmarshal(b, &s.data); err != nil {
			return nil, err
		}
	}
	s.normalize()
	return s, nil
}

func (s *Store) normalize() {
	if s.data.Materials == nil {
		s.data.Materials = map[string]Material{}
	}
	if s.data.History == nil {
		s.data.History = map[string]map[string]*BaseHistory{}
	}
	if s.data.LastPull == nil {
		s.data.LastPull = map[string]time.Time{}
	}
}

// Update runs fn under the lock and saves atomically afterwards.
func (s *Store) Update(fn func(d *Data)) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	fn(&s.data)
	return s.save()
}

// View runs fn under the lock without saving.
func (s *Store) View(fn func(d *Data)) {
	s.mu.Lock()
	defer s.mu.Unlock()
	fn(&s.data)
}

func (s *Store) save() error {
	b, err := json.Marshal(&s.data)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(s.path), 0o755); err != nil {
		return err
	}
	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, b, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, s.path)
}
