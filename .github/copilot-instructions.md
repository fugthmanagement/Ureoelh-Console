# Copilot instructions — Ureoelh Console

## Product and deployment
- This repository is **Ureoelh Console**, an original browser-game platform. It is a static web app hosted from GitHub Pages; root `index.html` redirects to `public/`. Firebase is optional backend/cloud-save functionality. Games run locally in the browser. Do not introduce cloud video streaming, commercial ROMs, or online matchmaking unless explicitly requested.
- There is no required bundler/build step in the documented setup. The README recommends serving `public/` with `python -m http.server 8080 --directory public`. Do not invent npm scripts or assume a package manager; inspect files first.
- Main host files: `public/index.html`, `public/app.js`, `public/games.js`, `public/play.html`, `public/play.js`, `public/advanced-games.js`. The catalog and core game factories live in `games.js`; `play.js` owns the 800×450 canvas host, local profile/save data, input, pause/restart and scores; `advanced-games.js` extends selected factories. Preserve the host contract: factories return `update(dt)`, `draw()`, and optional input handlers; the host owns lifecycle, input routing, pause, restart, scoring and cleanup.

## Vector Strike III — primary active game
- The game the owner calls the Counter-Strike game is named **Vector Strike III** in the repository. It is a separate Three.js first-person squad-shooter at `public/vector3d.html`; its main engine is `public/vector3d.js`. Do not confuse it with the classic 2D FPS catalog entry in `public/games.js`.
- Keep changes inside the 3D game unless the task explicitly targets the classic FPS. The HTML entry point loads the Three.js ES module plus presentation, lobby, live-ops and HUD scripts. The main engine owns world creation, player/bots, weapons, movement, collision, modes, match state, loot, vehicles, Zombie Survival, simulation update and rendering.
- Supporting modules:
  - `public/vector-arena.js`: custom maps, map helpers, perks, scorestreaks and arena support.
  - `public/vector-ai.js`: bot roles, shared intel, cover scoring and pathfinding.
  - `public/vector-guns.js`, `public/vector-fx.js`: weapon builders/definitions, handling, hit feedback and effects.
  - `public/vector-environment.js`: biome dressing, puddles, surface interactions, footsteps and ambient effects. Keep visual/audio-only unless combat collision changes are explicitly approved.
  - `public/vector3d-lobby.js`: lobby, loadouts and presets.
  - `public/vector3d-presentation.js`: presentation, visual HUD and tactical-map UI.
  - `public/vector3d-hud.js`: mobile scorestreak dock, map access and touch layout.
  - `public/vector-liveops.js`: local timed drops, login rewards and Battle Royale field merchant.
  - Styles: `public/vector3d.css`, `public/vector3d-layout.css`, `public/vector3d-lobby.css`, `public/vector-ui.css`.
- Modes exposed in the lobby: Frontline, Search & Destroy, Capture Territory, Battle Royale and Zombie Survival. Current custom map IDs include Nuketown, Crash, Green Valley, Pinewood, Iron District, Coastal Port and Neon District. Preserve saved map IDs.
- Zombie Survival currently has five rounds, two escalating waves per round, roughly 100–150 infected in the first wave with counts increasing by 50 per wave, a 28-active-infected cap, slow melee infected, kill coins, randomized infected loot, five self-revive coins per round, teammate revive and an intermission shop for weapons/ammo/medical/armor/revive coins. Infected spawn in randomized 4–8 groups and rise from below ground before pursuit. Preserve the queue/cap architecture; do not create hundreds of live Three.js actors simultaneously.
- Release baseline when written: engine URL `vector3d.js?v=46`; service-worker cache `ureoelh-v150`. Always re-read `main`; these versions may advance.

## Stability rules
1. Never rewrite the whole game to fix one symptom. Reproduce/trace first, identify the owning module, then make the smallest safe patch.
2. Preserve working features, map IDs, saves, localStorage keys, player progress, touch controls and classic fallback. Avoid unrelated renames or formatting churn.
3. Keep simulation state separate from presentation. HUD/CSS changes must not pause/freeze simulation; gameplay changes must not silently alter unrelated UI.
4. Inspect the full lifecycle: lobby → briefing → air/drop (Battle Royale) → match → pause/shop/intermission → result → restart. Distinguish intentional pauses from stale hidden overlays. Do not remove pause functionality to hide a pause bug.
5. For movement/collision, test both axes, corners, walls, map bounds, blocked spawns, terrain, vehicles, jumping, landing and respawn. Never solve collision by teleporting through walls or disabling collision.
6. Bound active bots/zombies, pathfinding work, particles, audio nodes and per-frame loops. Remove dead actors and dispose transient geometry/materials. Never add unbounded spawn retries.
7. Mobile is first-class: test landscape/portrait, multi-touch (move + aim + fire + equipment), pointer capture/cancel, touch fallback, safe areas and overlapping controls. Desktop mouse tests do not prove Android touch works.
8. Keep offline caching coherent. When an asset URL changes, update HTML/import references and service-worker precache entries as applicable; bump `CACHE` in `public/sw.js`; update affected test assertions. Do not bump unrelated assets.
9. Do not swallow runtime errors. Capture useful diagnostics (stage, mode, map, pause state/reason, player position/velocity, last update time and stack) without breaking rendering. Source parsing alone is not proof of a gameplay fix.
10. Never overwrite another contributor's work. Fetch latest `main`, inspect overlapping commits, reconcile safely and never force-push.

## Tests and delivery
- Inspect `README.md` and `tests/` before choosing validation. Node CommonJS regression scripts include `tests/smoke.cjs` and Vector Strike checks such as `tests/vectorstrike-hud.cjs`, `tests/vectorstrike-revive.cjs` and `tests/vector-environment.cjs`. Run applicable scripts and the full smoke suite when practical; add a regression check for every fix.
- Syntax checks are not gameplay tests. For gameplay changes, provide a reproducible browser/device test plan and say clearly when real-device validation was unavailable.
- Work in small, independently reviewable patches. Commit and push each completed patch on a feature branch and open a focused PR. Split large features into milestones/PRs. After every five patches, run cross-feature regression and compatibility checks.
- Never force-push or overwrite `main`. Never merge a PR or claim production deployment unless the owner explicitly authorizes it and the result is verified. Report commit/PR links, tests run, tests not run and remaining risks.
- Prefer targeted diffs. Do not add dependencies or a build pipeline unless necessary and approved. Never claim a test passed if it was not executed.
