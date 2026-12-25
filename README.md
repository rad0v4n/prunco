# Prunco

Local Prosperous Universe tool: Go backend (FIO proxy/cache) + React frontend, served at http://localhost:8080 and reachable from other devices on the network (the startup log prints the LAN URL; use `-addr 127.0.0.1:8080` to restrict it to this machine). The connection is plain HTTP and browser storage is per device, so use profile export/import to copy settings to another device.

## Run
```
make run         # builds web/ into the Go binary, then starts it
```
Flags: `-addr`, `-data` (default `data/store.json`), `-fio`, `-poll` (default 10m).
Dev: `go run .` plus `cd web && npm run dev` (Vite proxies `/api`).

## Usage
Open **Profile**, enter your FIO username and API key (stored in the browser only; the backend keeps it in memory to poll FIO every 10 minutes). Click the "FIO: … ago" indicator to pull immediately.

- **Bases** menu: per base, toggle Map/top bar, Left panel, and Lease (manual); Map and Panel have toggle-all buttons.
- **View** menu: show/hide the left (bases) and right (contracts) panels. The left panel lists own bases and leases with workforce and production burn days (red <=3, yellow <=7), a `!` when production slots are not all active, the materials the running orders will yield (e.g. `+452 GRN`), and when the running orders finish (red if before midnight). Both panels float over the map and can be hidden with their own button.
- **Profile** menu: switch between, add and delete profiles. A profile is a username, FIO key and all its settings (base toggles, view, contracts, alerts); existing data becomes the first profile.
- Browser (localStorage): profiles, base toggles, contracts, alert rules.
- Backend (`data/store.json`): material weights/volumes (fetched once), universe cache, per-base production history (used to show the last-made material for idle bases).
- Map: initial zoom fits all visible systems (bases and contract destinations). Top-down X/Z projection. Zoom in fully on a system to get the "Show planets" toggle.
- Alerts count in `Alerts (x)` is the number of rules currently true; Reset re-pulls FIO and re-evaluates.
