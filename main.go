package main

import (
	"context"
	"flag"
	"io/fs"
	"log"
	"net/http"
	"os"
	"os/signal"
	"time"

	"prunapp/internal/api"
	"prunapp/internal/fio"
	"prunapp/internal/poller"
	"prunapp/internal/store"
	"prunapp/web"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "listen address")
	dataFile := flag.String("data", "data/store.json", "backend data file")
	fioURL := flag.String("fio", fio.DefaultBaseURL, "FIO base URL")
	interval := flag.Duration("poll", 10*time.Minute, "FIO poll interval")
	flag.Parse()

	st, err := store.Open(*dataFile)
	if err != nil {
		log.Fatal(err)
	}
	client := fio.New(*fioURL)
	svc := poller.NewService(client, st)

	dist, err := fs.Sub(web.Dist, "dist")
	if err != nil {
		log.Fatal(err)
	}
	srv := &api.Server{FIO: client, Store: st, Poller: svc, Static: dist}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	go svc.Run(ctx, *interval)

	hs := &http.Server{Addr: *addr, Handler: srv.Handler(), ReadHeaderTimeout: 10 * time.Second}
	go func() {
		<-ctx.Done()
		hs.Shutdown(context.Background())
	}()
	log.Printf("listening on http://%s", *addr)
	if err := hs.ListenAndServe(); err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
