# Ember Sky Courier — Island Mail Run

[![competition](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/wizzy-bounty/best-flight-game-20261126-0057/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/wizzy-bounty/best-flight-game-20261126-0057/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

A complete flight game for the browser: fly the dusk mail run over the Ember island chain. Take off from Ember Cay Strip 36, thread six glowing rings between named islands, drop the mail sack over Buoy K-7, and bring the courier plane home to a gentle landing — before the fuel or the hull gives out.

## How to play

- **W / S** — throttle up / down (keys 1–4 set throttle stops)
- **Arrow keys or mouse** — pitch and bank · **A / D** bank · **Q / E** rudder
- **X** — drop the mail sack · **C** — chase / cockpit camera · **R** — restart

The HUD carries a compass tape with an objective marker, airspeed and altitude tapes, an artificial horizon, throttle/fuel/hull bars, a live chart, a mission checklist and a radio log. Stalling, hard arrivals and an empty tank all have consequences; smooth flying and centred rings pay more.

## Layout

- `game/` — the playable game as static files (open `game/index.html` in a desktop browser; no network needed)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `screenshots/` — renders of the game taken by its maker
