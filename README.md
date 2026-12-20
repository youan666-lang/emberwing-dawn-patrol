# emberwing-dawn-patrol

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/youan666-lang/emberwing-dawn-patrol/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/youan666-lang/emberwing-dawn-patrol/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Emberwing Dawn Patrol.** A dawn flight game in the browser: thread seven golden rings over a river valley — past the pine shoulder, the high saddle and the lighthouse turn — then bring the Emberwing home and land her on the runway before the fuel or the hull gives out. Chase and cockpit cameras, a lit instrument panel (altitude, airspeed, heading, vertical speed, fuel, hull, throttle), stall behaviour, banked turns, synthesized engine and chime audio, and no network requests: every file is in `game/`.

## Play it

Serve the folder with any static server and open `game/index.html`:

```sh
node serve.ts        # then open http://localhost:8080/game/
```

Controls: **W/S** or **↑/↓** pitch · **A/D** or **←/→** bank · **Shift/Ctrl** throttle · hold the **mouse** to steer · **C** cockpit view · **P** pause · **R** restart. Land slow, level and gentle on the runway; scrape the valley floor and the hull pays for it.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored `buildDossier`.

## Layout

- `game/src/world.js` — terrain, river, ring course, airfield
- `game/src/flight.js` — throttle, pitch, banked turns, stall, fuel, hull
- `game/src/render.js` — projected chase/cockpit view, the aircraft, instruments
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized engine, chimes and thuds
- `game/src/main.js` — patrol flow, scoring, screenshot poses

---

<sub>Entered on [make.fun](https://make.fun/?ref=75k23xv8&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
