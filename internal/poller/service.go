package poller

import (
	"context"
	"log"
	"strings"
	"sync"
	"time"

	"prunco/internal/fio"
	"prunco/internal/store"
)

type creds struct{ user, key string }

// Service pulls FIO data for registered users on demand and on a timer.
type Service struct {
	FIO   *fio.Client
	Store *store.Store

	mu    sync.Mutex
	creds map[string]creds
	snaps map[string]Snapshot
}

func NewService(c *fio.Client, s *store.Store) *Service {
	return &Service{FIO: c, Store: s, creds: map[string]creds{}, snaps: map[string]Snapshot{}}
}

func norm(user string) string { return strings.ToLower(strings.TrimSpace(user)) }

// Sync registers credentials (kept in memory only) and pulls immediately.
func (s *Service) Sync(ctx context.Context, user, key string) (Snapshot, error) {
	s.mu.Lock()
	s.creds[norm(user)] = creds{user: strings.TrimSpace(user), key: strings.TrimSpace(key)}
	s.mu.Unlock()
	return s.pull(ctx, norm(user))
}

func (s *Service) Snapshot(user string) (Snapshot, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	sn, ok := s.snaps[norm(user)]
	return sn, ok
}

func (s *Service) pull(ctx context.Context, nu string) (Snapshot, error) {
	s.mu.Lock()
	c, ok := s.creds[nu]
	s.mu.Unlock()
	if !ok {
		return Snapshot{}, fio.ErrUnauthorized
	}
	sites, err := s.FIO.Sites(ctx, c.user, c.key)
	if err != nil {
		return Snapshot{}, err
	}
	prod, err := s.FIO.Production(ctx, c.user, c.key)
	if err != nil {
		return Snapshot{}, err
	}
	stor, err := s.FIO.Storage(ctx, c.user, c.key)
	if err != nil {
		return Snapshot{}, err
	}

	// The balance is optional: a failure here must not break the rest of the sync.
	liquid, lerr := s.FIO.Liquid(ctx, c.user, c.key)
	if lerr != nil {
		log.Printf("liquid %s: %v", nu, lerr)
	}

	// Optional as well: without workforce data the burn time is simply not shown.
	wf, werr := s.FIO.Workforce(ctx, c.user, c.key)
	if werr != nil {
		log.Printf("workforce %s: %v", nu, werr)
	}

	var snap Snapshot
	now := time.Now().UTC()
	err = s.Store.Update(func(d *store.Data) {
		if d.History[nu] == nil {
			d.History[nu] = map[string]*store.BaseHistory{}
		}
		snap = BuildSnapshot(c.user, now, sites, prod, stor, wf, d.History[nu])
		snap.ICA = ICABalance(liquid)
		snap.Currencies = CurrencyBalances(liquid)
		d.LastPull[nu] = now
	})
	if err != nil {
		log.Printf("store: %v", err)
	}
	s.mu.Lock()
	s.snaps[nu] = snap
	s.mu.Unlock()
	return snap, nil
}

// Run polls all registered users every interval until ctx ends.
func (s *Service) Run(ctx context.Context, interval time.Duration) {
	t := time.NewTicker(interval)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			s.mu.Lock()
			users := make([]string, 0, len(s.creds))
			for u := range s.creds {
				users = append(users, u)
			}
			s.mu.Unlock()
			for _, u := range users {
				if _, err := s.pull(ctx, u); err != nil {
					log.Printf("poll %s: %v", u, err)
				}
			}
		}
	}
}
