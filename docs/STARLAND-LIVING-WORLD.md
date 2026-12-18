# Ureoelh Console — Starland Wuxia Living World Expansion

**Implementation branch:** `wuxia-mind`  
**Status:** Development branch; not merged into `main`.  
**Purpose:** Connect exploration, survival, wildlife, faction warfare, settlement control, and mainland lore into one persistent simulation.

## 1. Architecture and safety

The game remains a browser-based Three.js experience. New systems are modular browser scripts loaded before `murim.js`:

- `murim-fauna.js` — farm animals, wildlife, wild beasts, AI, capture, harvest, Qi Stones, and market sales.
- `murim-survival.js` — hunger, cooking, meal distribution, and food stocks.
- `murim-mainland.js` — mainland factions, diplomatic relations, discoveries, and lore.
- `murim-camp.js` — shared camp records, tents, guards, flags, morale, camp founding, and faction orders.\n- `murim-command.js` — hold-to-open interaction modes, power-scaled Qi subjugation, automatic faction defense, cult prostration poses, aura suppression, and aura clashes.

Genesis remains responsible for NPC behavior and combat. The new modules provide hooks that Genesis calls or consumes. The expansion is additive and does not replace the existing save, cultivation, quest, combat, or world systems.

## 2. Player movement and exploration

The joystick now preserves analog magnitude rather than normalizing every input to full speed.

- Light input walks.
- Mid-range input runs.
- Full input sprints and periodically triggers a short automatic dash burst.
- The character leans forward while sprinting and leans into lateral movement.
- The dash button remains available for manual bursts.
- Swimming is driven by directional input, has its own movement pace and swim animation, and no longer forces a return after four seconds.
- The swim boundary is extended to reach two outer islands.

### Outer islands

- **Whispering Fang Isle** — remote wild-beast habitat.
- **Jade Spirit Isle** — remote wild-beast habitat.

Both islands have raised terrain, shoreline collision/height handling, trees, a small structure, and fauna spawns. The world boundary is extended so the player can swim between the main island and the outer islands.

## 3. Wildlife, livestock, and beast progression

The fauna registry contains farm animals, ordinary wildlife, predators, and rare spirit beasts.

| Category | Species |
|---|---|
| Farm / settlement | Chicken, pig, goat, ox, horse |
| Wild | Deer, wild boar, wolf |
| Wild beasts | Spirit tiger, ironhide bear, jade spirit fox |

Each animal stores health, maximum health, speed, realm, stamina, species, habitat, and behavior state. Farm animals spawn near settlement pens and coops. Wild animals wander, return to their home range, flee from threats, and hunt prey. Wolves hunt smaller wildlife; tigers and bears can hunt prey and attack the player; boars can charge; prey animals flee.

### Capture and harvest

- Farm animals can be calmed and caught.
- Ordinary wild animals become catchable after their stamina is depleted.
- Wild beasts must be subdued before capture.
- Captured animals are added to the player's animal roster.
- Defeated animals yield meat and hide.
- Beast Qi Stones are rolled by beast realm.

### Qi Stone grades

| Beast realm | Qi Stone grade | Drop behavior |
|---|---|---|
| First Rate and below (realm index 0–2) | Low | Common relative to higher grades |
| First Rate through three realms above (3–5) | Mid | Less common |
| Higher realms (6+) | High | Extremely rare |

The high-grade drop chance is deliberately very low. Grade is based on the beast's realm, not the player's realm.

## 4. World economy

Animal goods can be sold for silver. Market sales also add meat to the nearest settlement's food stock and adjust its food price according to supply. The current market values are stored with the fauna save data:

- Meat
- Hide
- Low-grade Qi Stones
- Mid-grade Qi Stones
- High-grade Qi Stones

The fauna inventory, captured-animal roster, market values, and resources are saved with the game state.

## 5. Hunger, cooking, and meal delivery

The survival system tracks player hunger, cooked meals, cooking queues, settlement food, and player-camp food.

### Cooking cycle

1. **Prepping** — ingredients are consumed and the bonfire starts.
2. **Almost Done** — the meal is cooking.
3. **Done** — cooked meals are added to the ready-meal stock.

A stew requires one wood plus either two meat or two herbs and produces three meals.

### Serving priority

Meals are delivered to higher ranks first, then to other disciples and local residents. Serving reduces NPC hunger and can restore a small amount of health and disciple loyalty. Remaining meals are stored at a player-owned camp when one exists, otherwise in the home settlement's food stock.

### Hunger effects

- NPC hunger reduces combat damage and movement speed at high hunger levels.
- Genesis settlement food stocks continue to feed residents.
- Camp guards consume camp food stocks over time.
- Player hunger gradually increases while active; severe hunger drains Qi and health.
- Eating a cooked meal restores hunger and a small amount of health.

## 6. Camps, tents, flags, and morale

`MurimCamp` creates a shared persistent layer over war camps, conquest camps, lord camps, and player-founded forward camps.

### Tent layout

- Standard camps use tent capacities of 1, 2, and 5.
- Every camp has a commander tent and support/supply tents.
- Lord camps use a commander tent sized for 5–15 occupants, plus guard and supply tents.
- Tent layouts grow as camp population increases.
- Each camp stores a persistent tent health/destroyed state.

### Guards and patrols

- Guards are assigned around the commander tent.
- Guard posts are positioned around the camp and patrolled by Genesis AI.
- Player-owned camps assign available faction members as guards. Members can be assigned to a specific camp, and a territory leader can be appointed for that area.
- Camp food can feed guards and restore hunger over time.

### Flags and siege

- War and lord camp flags have health.
- The player can attack enemy flags until destroyed, then interact to plant a faction flag.
- Player-founded camps can be established from the Sect tab for 8 wood and 50 silver.
- Enemy raiders can assault player-owned flags. When the flag falls, the camp can change hands.
- Occupied enemy camps expose their complete stores: silver, wood, herbs, stones, pills, and weapons. The player can claim all loot in one action.
- The player can burn a camp using 5 wood; its flag and tents are removed and its map claim is cleared.
- Destroying a commander tent sharply reduces morale. Low-morale hostile camps can rout.

### Territory map

Captured camps paint a tile area using the player's aura/faction color. Burned camps clear their map claim. The map shows the current ownership of all registered player-controlled camps.

## 7. Captured leaders and faction warfare

Mind control of a faction captain or leader can bind the commander without automatically recruiting the entire faction.

A controlled leader can issue:

- **Attack** — send loyal troops against an island settlement or rival mainland faction.
- **Conquer** — send the faction to take the target and mark the target as subjugated after the force arrives.

Troop obedience depends on two values:

1. Their relationship with the target faction.
2. Their loyalty to their own leader.

Very hostile target relations make troops obey automatically. Neutral relations produce mixed obedience. Friendly relations make troops hesitate; highly loyal troops may still follow the leader's command. Refusing troops are recorded in the order history.

Genesis AI moves the leader and obedient troops toward the selected target, engages defenders, and records arrival. Orders can target island settlements or another known mainland faction. Mainland faction conquest updates the faction dossier and transfers its registered camps; the source faction's inter-faction relationship and each troop's loyalty to its leader influence obedience.

## 8. Mainland faction roster and lore

The mainland dossier contains three known powers and a sealed record:

- **The New Empire** — a rising imperial dynasty seeking to consolidate the Central Plains and peninsula.
- **Dark Mother Remnants** — exiled remnants of the Dark Heavenly Mother movement, entrenched in peninsula ruins.
- **Imperial–Murim Alliance** — a pragmatic treaty between imperial officers and recognized Murim schools.
- **Uncatalogued Clans · ###** — sealed and unknown records that can be revealed through scouting.

Faction records include leadership, home region, current stance, lore, and diplomatic relations with island settlements. Mainland factions also have inter-faction relationships used when calculating troop obedience.

## 9. Audio and zones

The existing zone-audio system remains responsible for ambient region sounds and intensity changes. Whispering Fang Isle has a wind, birds and shoreline-water soundscape; Jade Spirit Isle has a quieter water ambience with soft chime tones. Nearby hostile beasts can raise the combat soundtrack intensity as well as hostile NPCs. The living-world expansion does not bundle or claim rights to commercial music. Roaming ambience and combat intensity remain separate from the user's external music choices.

## 10. UI additions

New panels are available from the in-game menu:

- **Animals** — nearby species, health, speed, realm, behavior, Qi Stones, captured roster, harvested goods, and market sale.
- **Survival** — player hunger, cooked meals, cooking state, village food, camp food, cooking, serving, and eating.
- **Camp** — registered camps, flag health, morale, tent capacities, controlled commanders, and faction orders.
- **Mainland** — known factions, sealed records, leadership, lore, and diplomatic relations.
- **Sect** — found a forward camp and replant flags at captured outposts.

## 11. Validation and deployment

The branch uses two layers of validation:

1. `node tests/smoke.cjs` — module, economy, capture, cooking, camp, faction-order, and regression tests. Captured enemy stores must survive flag planting and remain claimable exactly once.
2. `node tests/starland-browser.cjs` — headless Chromium mobile-layout test that loads the game, opens the new panels, moves the joystick, checks that the animation-frame counter continues advancing after input, verifies the player's world position changes while the joystick is held, and fails on uncaught browser page errors.

### Runtime diagnostics and performance

Genesis now has an Overview and Diagnostics sub-tab. Diagnostics records JavaScript exceptions, rejected promises, visibility changes, intentional menu pauses/resumes, long render-frame gaps, slow simulation steps, simulation exceptions, joystick engagement/release, and sustained joystick input without player movement. The full report includes the current world/player state and can be copied from the in-game panel. Diagnostic events are kept in the active save with a bounded history.

The heavy world/AI simulation now advances on a 10 Hz accumulator while player movement and visual rendering remain frame-driven. This reduces repeated NPC, fauna, settlement, and faction scans on every animation frame. Full joystick deflection now enters continuous sprint after a short ramp rather than relying only on a brief dash burst. Coarse-pointer devices disable costly antialiasing, cap device pixel ratio at 1.2, and reduce far-tree draw distance; slow render frames are recorded as warnings and severe frame gaps as errors. Enemy flag damage is accepted throughout the camp perimeter and recorded in the game log.

### Freeze investigation

The render loop schedules its next `requestAnimationFrame` before running simulation updates, so a single simulation exception should not permanently cancel future frames. The first CI regression was a captured-camp loot reset in `MurimCamp.plant`; that was fixed and the smoke suite subsequently passed. The next browser run then exposed a frame-cadence failure: joystick movement worked, but the test observed fewer than 60 animation frames in its 1.6-second interval. This led to moving NPC/fauna/settlement/faction simulation onto a 10 Hz accumulator while leaving player movement and rendering frame-driven. The browser test now checks actual position change, sprint engagement, animal seeding, Genesis diagnostics visibility, uncaught errors, and a lower playable frame-cadence floor. The exact cause of the user's phone-specific lockup is not yet proven; the new incident recorder will capture the next stall on-device.

The GitHub Actions workflow installs Playwright on Ubuntu 24.04, runs the Node smoke suite, then runs the headless browser test.

### Branch discipline

All work in this expansion is committed to `wuxia-mind`. `main` is not changed by this work. Merge approval should wait until both automated suites pass and the deployed branch is manually checked on a phone.

## 12. December 18 command, control and simulation hardening

- Holding the mobile Interact control opens a four-mode wheel: Normal interaction, Subjugate / recruit, Plant faction flag, and Control faction leader. The selected mode is remembered in the active save.
- Subjugation uses the player's cultivation/strength against the target's realm, health and willpower. Targets at least 18 power points below the player submit immediately. Stronger targets enter a moving Qi-seal timing trial with 1–100 attempts and a shrinking success window; a successful seal can force-recruit the NPC with low starting loyalty. Loyalty and belief continue to govern long-term retention.
- Faction members automatically engage nearby hostiles threatening their leader. Mind-bound captains can be controlled from their NPC panel and ordered to attack or conquer a settlement or known mainland faction; troop obedience continues to depend on leader loyalty and target relations.
- Cult disciples and strongly devoted followers use one of three individual prostration/bowing poses when close to the player. Aura pressure suppresses weaker nearby NPCs when the cultivation-stage gap is at least three stages; willpower and witnessed power determine resistance. Powerful hostile auras can clash with the player's aura, spending Qi and recording the clash.
- NPC, animal, and camp interaction panels no longer pause the simulation. The Living World panel is also non-pausing. Save/load and title transitions remain explicit pause states.
- NPC separation now uses a spatial grid rather than comparing every NPC against every other NPC. Separation runs twice per second rather than on every 10 Hz simulation tick. Procedural scenery placement now caps each random placement search at 64 tries and uses a deterministic outer-ring fallback instead of an unbounded `for(;;)` loop. Camp flag visuals, fauna mesh refresh, solid-body pushes, and NPC nameplates are throttled to appropriate update intervals while the camera/render loop remains frame-driven.
- The legacy Qi Stone migration now fills defaults without overwriting migrated inventory counts. Regression coverage includes old-save low/mid/high Qi Stone counts, hold-to-open mobile interaction, subjugation, member defense, cult poses, aura clashes, and simulation movement while menus are open.

### Freeze investigation update

The earlier menu pause path was broader than intended: opening an NPC, animal, or camp interaction panel set the same global pause flag used by save/load and story transitions. Those interaction panels now remain live and do not pause the world. A stale pause while the ordinary Living World panel is open is also eligible for watchdog recovery. The prior simulation tick performed an all-pairs NPC separation pass (quadratic in the number of NPCs) every 100 ms; this has been replaced with spatial buckets and a lower cadence. Repeated per-frame camp initialization and several visual/collision scans are throttled. JavaScript errors and slow/stalled updates remain visible in Genesis Diagnostics. This materially reduces known main-thread stalls, but no browser-side change can guarantee a device will never hang; the headless mobile run and real-device session are still required before claiming the freeze is eliminated.

## 13. Files added or extended

Added modules:
- `public/murim-fauna.js`
- `public/murim-survival.js`
- `public/murim-mainland.js`
- `public/murim-camp.js`

Extended integration:
- `public/murim.js`
- `public/murim-war.js`
- `public/murim-mind.js`
- `public/genesis-starland.js`
- `public/murim.html`
- `public/sw.js`

Tests and CI:
- `tests/smoke.cjs`
- `tests/starland-browser.cjs`
- `.github/workflows/checks.yml`


## December 18 mobile stability and navigation patch

- The Living World, save, NPC, camp, animal and nearby-character panels do not pause the simulation. Only title/intro/story states and the explicit Genesis pause control pause gameplay.
- Root cause of the reported frozen world: `murim.js` invoked `MurimCommand.tick()` but `murim.html` did not load `murim-command.js`. The resulting `ReferenceError` was swallowed by a single shared update catch, skipping every later world system on each tick. The command script is now loaded before `murim.js`.
- The world update now isolates Core, fauna, survival, Genesis, command/aura, war, society, settlement, conquest, camp and mission ticks. A failure in one system is recorded in Genesis Diagnostics without preventing the other systems from updating. Simulation failure count and last failing subsystem are included in the diagnostic export.
- Genesis Diagnostics reports tick count and age of the last simulation tick. The watchdog records stalls and recovers stale tick accumulators; it does not claim to prevent operating-system/browser suspension when a mobile tab is backgrounded.
- The hold-Interact wheel routes Normal interaction, Subjugate, Plant flag and Control. Qi subjugation scales attempts with power difference and allows automatic surrender for a sufficiently weaker target.
- Faction members defend the leader through Genesis combat targeting. Cult followers periodically perform one of three signature prostration poses. Aura pressure suppresses weaker wills, and high-realm aura users can clash with the player.
- The browser regression test opens an NPC interaction panel and asserts that world ticks continue behind it with zero subsystem failures.
- Martial arts is pinned as the first navigation tab. The tab list and content receive independent scroll areas on mobile so the feature cannot be pushed off-screen by a long tab row.
- Beast resources are named Low-, Mid-, and High-grade Qi Stones. Existing saves migrate legacy `*Keystone` inventory keys to `*QiStone` keys without losing quantities. Farm animals can be caught without a calming item; the capture radius and wild-animal stamina threshold are more forgiving.
- The new `murim-command.js` shown in a Codex screenshot was not present in the remote branch at the time of inspection. It is not treated as integrated or tested.


## 12. Console game version and patch tracker

The Ureoelh Console game-detail dialog reads `public/patches.json` for each game's release version, cache tag, last-updated timestamp, and newest-first patch notes. The active service worker answers a version handshake using its own `CACHE` value. When the live metadata advertises a higher cache tag than the active worker, the game page shows an **Update available — Tap to Refresh** action that requests a service-worker update, activates the new worker, and reloads the page. The metadata request uses `cache: 'no-store'` while online; `patches.json`, the console shell, and the versioned game-library assets are also included in the offline precache. **Every future release must update `public/patches.json`, the `CACHE` tag and relevant `?v=` asset URLs in `public/sw.js`, then verify the detail-page version badge and update flow in the headless browser test.**
