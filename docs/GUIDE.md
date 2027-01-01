# Prunco guide

The full documentation of every feature. For a quick overview see the [README](../README.md).

## What it does

- **Universe map** in the centre, based on the [Taiyi universe map](https://universemap.taiyibureau.de/). It starts zoomed in on the systems that matter to you and can be zoomed out to show the whole universe.
  - Systems where you have no base (and that are not a contract destination) are greyed out.
  - Systems with an enabled base are labelled with what the bases there currently produce (for example `GRN`). If FIO says a base is idle, the material it made last is used.
  - Green arrows point from a base whose output is an input of another base. Blue arrows point from a contract's start location to its destination. Systems that are only a contract destination are drawn blue.
  - Systems with a commodity exchange (CX) are drawn as rounded squares instead of circles.
  - Zooming in and hovering close to a system switches it to its planets: labels and arrows then move to the individual planets.
- **Top bar** with your ICA balance and the current stock of every material your enabled bases produce. Hover a material to see the amount now, what the running orders will add, and the amount after they finish. While you hover it, the map only keeps that material's arrows lit. Click a material to show only it on the map (arrows and output labels); the rest are greyed out. Click more materials to add them, and when you switch off the last one every material is shown again. The balance is followed by a divider. Hover it to see all your currencies, and click it to switch the shown currency between ICA (the default) and the others you hold. The bar also shows when FIO data was last pulled (click it to pull again).
- **Bases panel** (left) with one row per base: days of workforce supplies left, days of production inputs left, when the running orders finish, and the materials they will yield (for example `+452 GRN`). Burn values are red at 3 days or less and yellow at 7 days or less. A red tint and a `!` mean not all production slots are in use. Leases are listed separately from your own bases.
- **Contracts panel** (right) with all your recurring buy and sell contracts: price, total, weight, volume and when the next one is due. Buy contracts have a red edge and sell contracts a green edge, sorted by next due date. The panel is split into **Active** and **Done**; use the check button on a card to mark it done for the current period.
- **Alerts**, for example "tell me when I have 2000 or more GRN on Promitor".
- **Tools mode** with a **Supplies** tool: for every base, the materials needed for a number of days and what they cost on the exchange of the chosen currency. See [Tools mode](#tools-mode).
- **Profiles**, so you can switch between several FIO accounts, each with its own settings.
- Materials are coloured by their category (for example GRN and CAF are green).

## Getting your FIO credentials

1. Sign in at [fio.fnar.net](https://fio.fnar.net/) with your game account.
2. Create or copy your **API key** from the FIO settings page.
3. Note your Prosperous Universe **username**.

The key gives read access to your game data, so treat it like a password. It is sent only to `https://rest.fnar.net` (FIO) over HTTPS and stored in your browser.

## Use it

Open **https://rad0v4n.github.io/prunco/**. Nothing needs to be installed.

### First use

1. On first visit the app shows only a welcome form. Enter your username and API key and press **Save**. (Later, change them under **Profile**.)
2. Wait a few seconds. The indicator at the top right changes from `FIO: never` to `FIO: just now`, and your bases appear on the map and in the left panel.
3. Open **Bases** to choose which bases show on the map, in the left panel and which are leases.
4. Open **Contracts** and **Alerts** to add your own.

## Using the app

### Overview and tools

The boxed button at the far left of the header switches mode. An eye means **overview** (the map, side panels and the buttons below); a hammer means **tools**. Tools mode replaces the map, panels and top bar materials with the tool selected in the header. The profile menu and the FIO indicator stay available in both modes.

### Header buttons

| Button | What it does |
| --- | --- |
| **Contracts** | add, edit and remove contracts |
| **Bases** | choose where each base is shown |
| **View** | show or hide the left and right panels |
| **Alerts (x)** | manage alerts; `x` is the number of alerts that are currently true |
| **FIO: … ago** | when data was last pulled; click to pull now |
| **Profile** | switch profiles, edit username and API key, export or import settings |

Menus close when you click outside them or press Esc. Each side panel also has its own hide button, and a small button in the corner of the map brings it back.

### Tools mode

**Supplies** is the only tool for now and opens by default. It fills the whole screen with:

- A compact settings bar with icons: days of **workforce** supplies, days of **production** supplies, a **Leases** toggle (also list the bases you marked as leases in the Bases menu) and the currency. Hover an icon for its meaning.
- The workforce and production icons are also toggles: click one to hide that part from every card, from the totals and from the copied text.
- One card per base, in the sections **Own bases** and **Leases**, separated by a divider. Each card has a **Workforce** part on top and a **Production** part below. Every material lists the amount needed over the chosen days (rounded up), the price per unit and the cost; each part and the card header show the cost.
- Click a material row to switch it off: it is greyed out and left out of every total and of the copied text. Click again to count it. This is remembered per profile.
- A **Copy** button at the bottom of each card copies the base's table as aligned plain text.

Prices are the cheapest sell offer (ask) on the exchange of the chosen currency. Click the currency button in the settings bar to switch between ICA (Hortus, IC1, the default), NCC (Moria, NC1), CIS (Benten, CI1) and AIC (Antares, AI1); the choice is remembered per profile. A price starting with `~` is the market average because nobody is selling that material. A `+` after a total means some materials have no price, so the real cost is higher. "Own bases" and "Leases" each show their combined cost next to the heading. Consumption comes from the orders running now, so a base with idle slots needs more than shown. Stock already in the base is not subtracted.

### Contracts

A contract has: buy or sell, amount, material (must be a valid material), price per unit, a schedule in days, an optional delay, an optional **contract with** (who it is for) and an optional start location and destination.

- The contract renews automatically every N days (the schedule).
- The delay says when the schedule starts. A contract every 7 days with a delay of 1 is first due tomorrow and then every 7 days. The delay may be negative.
- Saving a contract starts its schedule from today.
- **Done:** click the check button on a contract in the right panel to mark it as done for the current period. For a contract every 7 days that you finished on day 6, it moves to the **Done** list, dimmed and showing when the next one is due, and comes back to **Active** when the next period starts. Click the check again to undo. Editing a contract clears the mark.
- With a start location and destination set, a blue arrow is drawn on the map between them.
- Weight and volume are looked up once per material and then cached.

### Bases menu

Every base has three checkboxes:

- **Map**: show the base on the map and include its output in the top bar. Bases switched off are greyed out as if you did not own them.
- **Panel**: list the base in the left panel.
- **Lease**: mark the base as a lease. This is a manual flag, because FIO does not tell leases apart. Leases get their own section in the left panel.

The **Map** and **Panel** buttons above the columns switch all bases on or off at once. New bases start with Map and Panel on and Lease off. Your choices are remembered.

### Alerts

An alert is: material, base name, a comparison (equal to, lower than, higher than) and an amount, checked against the stock in that base. Use **Refresh alerts** at the bottom of the menu to pull from FIO again and re-check. You can add, edit and remove alerts there.

Triggered alerts also appear as red notifications at the top centre of the map. Close one with its × button: it disappears from the notifications, the **Alerts (x)** count and the active list in the menu, but the alert rule stays. Closed alerts come back after **Refresh alerts** or a page reload if they are still true.

### Profiles

A profile is a username, an API key and all the settings that belong to it: base toggles, view settings, contracts and alerts. The Profile menu lists your profiles; click one to switch, use **New profile** to add one, or the bin icon to delete one.

You can export the current profile to a file and import it on another device. The API key is only included in the file if you tick the checkbox.

## Where data lives

- **In this repository (static, shared):** material names, categories, weight and volume, and the universe (systems, planets, exchanges) in `web/public/data/`. A scheduled GitHub Action refreshes these files from FIO every week and redeploys the site. Material colours are in `web/src/colors.ts`.
- **In your browser (localStorage, private to you):** profiles, API keys, base toggles, contracts, alerts, view and supplies settings, what each base has made so far, and the last FIO snapshot. This is per browser and per device; use export and import to move settings. Clearing site data deletes them.
- **Fetched live from FIO:** your bases, production, storage, workforce, balances and commodity exchange prices. The site pulls when it opens, every 10 minutes while open, and when you click the FIO indicator.

## Known limitations

- Workforce and production fields from FIO (supply use per day, order completion times, recurring orders, number of production slots) were written from memory of the FIO API and not verified against a real account. If burn times, finish times or slot counts look wrong, compare them with the game.
- Production burn adds up every running order separately, since a building's slots run in parallel. Queued orders are not counted.
- Burn times are gross: they divide your stock by consumption and do not subtract what the base produces.
- The ICA balance and currency list come from FIO's liquid assets data and should be compared with the game.
- Finish times only consider the orders that are running now, not the queue behind them.
- Base history (what each base has made so far) is kept in your browser, so it starts empty on a new browser or after clearing site data. Export your profile to keep it.
- The interface was not tested on every browser or screen size.
