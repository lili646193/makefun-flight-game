# makefun-flight-game

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/lili646193/makefun-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/lili646193/makefun-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Ridgewing: Golden Circuit** — a browser flight game in a glass-cockpit chase camera. Thread sixteen glowing golden rings down a snow-capped mountain valley, over a turquoise coast and onto a runway landing gate before the clock runs out. Roll, pitch, burn the afterburner and bank through each ring for combo points and extra seconds; finish by lining up the RL-07 seaplane inside the landing gate on the coast strip. Everything is drawn procedurally on a single HTML canvas (terrain, sea, sky, runway, rings, aircraft, instruments) with synthesized WebAudio engine and chimes, and it runs fully offline from static files.

## Look and feel

The renderer is hand-built on Canvas 2D with no libraries: a chase camera over a camera-centred multi-resolution terrain clipmap that runs to the horizon and melts into distance fog, with an outer ring of distant ridge silhouettes, painter-sorted facets with distance fog and snow rim light, a sea plane with a sun-glitter column and animated surf lines, and a sky of layered cloud sprites, drifting wisps, corona rings, volumetric sun shafts and lens-flare ghosts. Four time-of-day palettes run from dawn over the snowline to daylight valley, dusk on the coast and a starlit moonlit landing. The scene follows the real viewport aspect ratio with cover scaling, so portrait, square and ultrawide screens have no letterbox bars while aircraft, rings and HUD stay crisp. Air motes drift past the camera, afterburner embers trail from both nozzles, ring passes fire a golden shockwave and halo, and runway edge lights pool on the asphalt at night. A glass-instrument HUD (airspeed, attitude ball, altimeter, VSI, compass, afterburner bar, route radar, heading tape) sits under a soft cinematic vignette, and results show a gold flare and confetti on a clean landing or red hazard cracks on a ridge impact.

## Run it

```sh
node serve.ts
```

Then open <http://localhost:8080> in a desktop browser (or serve the `game/` folder with any static file server, e.g. `python3 -m http.server 8080 --directory game`).

**Controls** — `A`/`D` or `←`/`→` bank, `W`/`S` or `↑`/`↓` pitch, `Space` (hold) afterburner, `Shift` brake, `Enter`/`Space` start or retry, `P`/`Esc` pause, `R` restart. A mouse or touch drag also steers as a virtual stick. Each ring passed adds to the combo multiplier and the countdown; the final green landing gate banks the remaining seconds as bonus points.

**Hand-in** — `main.ts` copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the kit's vendored `buildDossier`:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots under `screenshots/` are real captures of the game running at `?shot=title|rings|coast|night&seed=17`, listed in `shots.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=n7hz17bd&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
