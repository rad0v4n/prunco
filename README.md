<p align="center"><img src="web/public/prunco.png" alt="Prunco logo" width="96" /></p>

# Prunco

A companion app for [Prosperous Universe](https://prosperousuniverse.com/). It reads your data from the community [FIO](https://fio.fnar.net/) API and shows your bases, supplies, production, contracts and alerts on a map of the universe.

Live at **https://rad0v4n.github.io/prunco/**. It is a static page: everything runs in your browser, which talks to FIO directly and keeps your key, profiles and settings in its own storage. No server sees them.

> [!NOTE]
> This project was made with AI and has not been fully reviewed. Compare its numbers with the game.

![Prunco showing the universe map, bases panel, contracts panel and top bar](docs/screenshot.png)

![Supplies tool with workforce and production needs per base](docs/supplies.png)

## Features

- **Universe map** based on the [Taiyi universe map](https://universemap.taiyibureau.de/). Systems without your bases are greyed out; systems with bases show what they produce. Green arrows link a base's output to the base that uses it, blue arrows link a contract's start to its destination. Zoom in on a system to see its planets.
- **Top bar** with your balance (click to switch currency) and the stock of what your bases produce. Hover a material for incoming amounts. Click materials to show only those on the map (arrows and labels); click them off again to show everything.
- **Bases panel** with burn times, finish times and incoming materials. Leases are listed separately.
- **Contracts panel** with recurring buy (red) and sell (green) contracts, split into **Active** and **Done**.
- **Alerts** such as "tell me when I have 2000 or more GRN on Promitor".
- **Supplies tool** (hammer button): what each base needs for a number of days and what it costs on the exchange of the chosen currency.
- **Profiles** for several FIO accounts, with export and import.

## Getting started

1. Sign in at [fio.fnar.net](https://fio.fnar.net/) and copy your **API key**. Treat it like a password: it is only sent to FIO and stored in your browser.
2. Open the site and enter your username and key in the welcome form.
3. Use **Bases** to choose what shows on the map and which bases are leases, then add **Contracts** and **Alerts**.

## Using the app

| Button | What it does |
| --- | --- |
| eye / hammer | switch between overview and tools |
| **Contracts** | add, edit and remove contracts |
| **Bases** | choose where each base is shown (map, panel, lease) |
| **View** | show or hide the side panels |
| **Alerts (x)** | manage alerts; `x` is how many are currently true |
| **FIO: … ago** | last pull; click to pull now |
| **Profile** | switch profiles, edit credentials, export or import |

**Contracts** have buy/sell, amount, material, price per unit, a schedule in days, an optional delay (a 7-day contract with delay 1 starts tomorrow), an optional "contract with", and an optional start and destination. Click the check on a card to mark it done for the current period; it returns to Active when the next period starts.

**Supplies** shows one card per base with workforce and production needs. Prices are the cheapest ask on the exchange of the chosen currency (ICA: Hortus, NCC: Moria, CIS: Benten, AIC: Antares). `~` marks a market average, and `+` on a total means some materials have no price. Click a material to leave it out of the totals, and use **Copy** for a plain-text table.

**Alerts** compare the stock in a base with an amount (equal to, lower than, higher than). Closing a notification hides it until you refresh alerts or reload.

## Where data lives

- **In this repo:** material names, weights, volumes and the universe, in `web/public/data/`, refreshed weekly by a GitHub Action.
- **In your browser:** profiles, keys, settings, contracts, alerts, base history and the last FIO snapshot. Use export and import to move them between devices.
- **Live from FIO:** bases, production, storage, workforce, balances and exchange prices, pulled on load, every 10 minutes and on click.

## Known limitations

- Some FIO fields (workforce use, order completion, production slots) were written from memory of the API and never checked against a real account.
- Burn and finish times only consider running orders, not the queue, and do not subtract what a base produces.
- Base history starts empty in a new browser; export your profile to keep it.

## Development

Needs [Node.js](https://nodejs.org/) 24 or newer.

```
cd web
npm install
npm run dev       # http://localhost:5173/prunco/
npm test
npm run build
```

Full feature documentation is in [`docs/GUIDE.md`](docs/GUIDE.md).

Refresh the game data with `node scripts/build-static-data.mjs`. See [`DEVELOPMENT.txt`](DEVELOPMENT.txt) for the code layout and design notes.
