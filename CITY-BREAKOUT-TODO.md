# City Breakout: working list (READ FIRST if you are an AI picking this up)

Rules from the owner: break work into small sections, **push each one as soon as it works**, add anything new you break down to this list, and tick it when finished. Missions never "fail": arrest or knockout sends the player back to County.

Live: https://ureoelh-console.vercel.app/city.html
Files: `public/city.html`, `city3d.js` (world/controls), `city-life.js` (residents/weather), `city-story.js` (shops/phone/missions), `city-cars.js` (vehicles/police/chop), `city-combat.js` (fighting/weapons/barks), `game-start.js` (shared start screen).
Check: `node tests/smoke.cjs`, then `node tools/make-offline-manifest.js`. Bump `?v=` when a file changes.
(`city-breakout.js` is the old 2D prototype, reachable with `play.html?game=citybreakout&legacy=1`.)

## ACTIVE OWNER REVIEW — 2026-12-29 16:40 EST (planning only, not gameplay changes)

**Read [MAVERICK-CITY-DESIGN-AUDIT.md](MAVERICK-CITY-DESIGN-AUDIT.md) before touching City.** It contains the full GTA-series comparison, screenshot/code audit, feature gap matrix, story direction, original 10-mission outline and acceptance criteria. Reopen the following even if earlier work is marked [x]. Earlier checks are historical implementations/tests, not proof that current physical Android results are correct. Owner explicitly requested discussion and planning for this round; do not implement until the owner authorizes the next build.

### P0 — critical fixes (finish before expansion)
- [ ] MC-P0-01: Pistol/SMG/other game props visibly follow the actual hand; use stable grip/pose attachments, not arbitrary bounding-box offsets; fix two-hand pose, idle/walk, holster/switch, 1P/3P, indoor/seat cases. Capture all six props in real screenshots.
  - 2026-12-29 (branch city-p0-fixes): Grip anchors done for all six third-person props (GLB and procedural hero screenshots). Still open: two-hand pose, holster/switch, first person, seated.
- [ ] MC-P0-02: One responsive HUD renderer for main/side/contact/random objectives, no duplicate center/right card. Police wanted/search ring must occupy a reserved region; preserve radar, health, timer, dialogue and controls. Test small landscape, portrait and safe areas.
  - 2026-12-29 (branch city-p0-fixes): Duplicate side card and arrival banner removed, police ring given its own spot. Still open: portrait/safe-area check on a phone.
- [x] MC-P0-03: Reproduce police dispatched-but-not-arriving. Inspect wait/empty-route retries, timeouts, jurisdiction and wanted-state expiry. Show unit/ETA/travel status/arrival and actual contact; no teleport or fake arrival.
  - 2026-12-29 (branch city-p0-fixes): Mutual aid, stuck-unit release, search waits for units, on-foot approach, unit distance on HUD (tests/city-dispatch-reach-browser.cjs).
- [ ] MC-P0-04: Vehicle context names correct fictional model/class/color/seat and occupancy. Switching vehicles updates state and HUD immediately; dispatch retains the observed suspect vehicle separately from player selection.
  - 2026-12-29 (branch city-p0-fixes): Vehicle description toast (model, colour, driver). Still open: class/seat detail, separate suspect vehicle.
- [ ] MC-P0-05: Motorcycle ejection recovery retains the rider-bike ID, injury, usable bike and goal. NPC gets up, attempts right/re-mount/continue, or seeks assistance/leaves/confronts based on condition. Never abandon all bikes by default or duplicate riders.
  - 2026-12-29 (branch city-p0-fixes): Riders get up, right the bike, inspect, ride off; hurt riders leave. Still open: injury persistence, help/confront variations.
- [ ] MC-P0-06: Car collision, blocking, grabbing/taking vehicle, photography and nearby incidents trigger actual context-appropriate occupant/civilian responses; same shared events for NPC-NPC and player-NPC. Variations: horn, wait/reroute, stop/inspect, objection, conversation, assistance, report, proportionate confrontation. Persistent memory and correct target, not constant hostility.
  - 2026-12-29 (branch city-p0-fixes): Blocked driver honks then steps out; collision reactions. Still open: photography (no photo feature yet), persistent memory.
- [ ] MC-P0-07: Canonical buildings/interiors: door, collision, light, room geometry, counter/store type, identifiable clerk, proper map/exit and camera. Fix black empty-looking interior and unreachable interactions. Re-test exterior/room restoration.
- [ ] MC-P0-08: Reopen all five existing story missions for quality. Current marker/state-predicate and confirmation-panel structures don't satisfy an interactive authored story. Keep checkpoints and saved progress; write and test original scenes.
  - 2026-12-29 (branch city-p0-fixes): Mission 1 rebuilt as The Keys Still Fit (played through with real buttons, survives reload). Missions 2-5 still open.
- [ ] MC-P0-09: Unified start/pause/map/phone/journal/inventory/shop/result UI. Consistent styles, back/close and safe touch controls; only contextual buttons; no competing modals. Actual loading phases/progress/retry, model readiness; no fake timer.
- [ ] Add scenario debug view for dispatch, vehicle associations, rider recovery, GOAP goals, event IDs and mission states; owner can copy compact defect snapshot. Keep offscreen simulation and render budgets bounded.
- [ ] Validate blackouts/stalled world, leaving interiors, Save/Continue, controls during menus/scenes, and existing save slot isolation on mobile; maintain rollback and no uninstall requirement. Physical Android still unverified.

### P1 — real story and interactive missions
- [ ] Author dedicated stable cast profiles: Mael, Tay, Mama, Tasha, Dre, Kiko, Lou, Miss Dee, Big Ru, Nia, Simone, Pope. No random resident impersonating a story contact.
- [ ] One mission state graph with authored scene timeline, actors, blocking, props, playable actions, dialogue, camera, subtitles, choice/outcome and event triggers; no proximity-only rewards.
- [ ] **The Keys Still Fit**: actual County release, belongings pickup, contact pickup/ride or walk, travel conversation, apartment reunion with original family scene, safehouse actions, next contact, save and payoff.
- [ ] **Friday Money**: actual work/objects/shift or favors and earned-in-mission pay, consequences for rent/family trust. No preexisting-money skip.
- [ ] **One Missing Box**: interact with actual mechanic/shop staff, locate and physically deliver the correct package, branching relationship outcome.
- [ ] Author remaining proposed missions (Last Seat at the Table, Wrong Turn, Two Promises, After Closing, The Night Route, Paper Trail, Home or Elsewhere) only after the opening three are fun and stable. Different verbs, contacts, twists, aftermath.
- [ ] Real scenes include actor movement/gesture/entrance, conversation during travel, cutscene-to-control transition, subtitles and optional safe skip. No captions with only an orbit camera pretending to be a cinematic.
- [ ] Defined checkpoint per stage; restore actors/objects/vehicle/choices and mission pointer after arrest/hospital/reload. Existing no-generic-fail design retained; ensure reward applied once, clean cancel/replay.
- [ ] Journal: categorized chapters, side/contact/random/activities, locked/unlocked/completed, contact portrait, title, description, stage list, track, reward, outcomes and replay. One tracked objective; main and side states independent.
- [ ] Phone: modern coherent app UI, real contacts and incoming offers, dialogue history, mission/map/ride apps sharing state, physical pickup/ride/debrief, saved notification inbox.
- [ ] Distinct side jobs: actual pickup/carry/deliver, escort, repair, service shifts, social/neighbor favors, recurring activity loops. Not 17 identical go-to-marker/confirm panels.
- [ ] Companion/family relationship changes influence future calls, dialogue, availability and story branch. Use existing resident registry/events; no fake duplication.
- [ ] Completion screen and next unlock give actual results, earned virtual rewards and consequences; replay isolated from normal save. Add original or properly licensed audio/ambience only.

### P2 — integrate depth (after P0/P1)
- [ ] Unified GOAP event response and movement ownership: needs, work/home, social memory, injury, interruption/recovery, shop and ride; named residents remain consistent between street/interior/mission.
- [ ] Expand actual transport: taxis and rides, public transit, routes and stops, vehicle parking/ownership/repair/storage, NPC use.
- [ ] District identity: landmarks, distinct materials, lights, fixtures, local schedules, business interiors and story contacts; different local traffic/ambience, not repeated grid art.
- [ ] Business/family economics: accessible legal work, branch operation/staff/inventory/sales, homes/rent/upgrades, fictional money ledger, prices and local market coordinated with story; isolate debug cheats from progression.
- [ ] Clothes preview/grooming, food/rest, gym/stamina/style progression, stores and jobs with gameplay consequences, sports/race/nightlife/other activities and personal relationships; not extra UI-only tabs.
- [ ] Court/medical/service responders, injury, recovery and character-specific outcomes; police records and cases tied to the same incident, NPC response fairness, no stale search circles.
- [ ] Inventory/pockets/backpack/trunk/item ID and actual transfer, shopping cart/receipt and door/counter interaction; clear item/equipment states, no duplicate ownership.
- [ ] Device performance: 10+ minute organic test with dense traffic/roster, night/interior/missions; record frame timings, input and memory on actual handset. Prefer stable low preset/readable lighting over adding polygons. Offline tests and native save safety before replacement APK.

### P3 — future only
- [ ] Expand towns/regions, airport/boats, richer multi-floor venues, other characters and optional multiplayer *after* the single-player vertical slice works.
- [ ] Procedural contracts and optional co-op use the same event/mission architecture and do not replace authored story.
- [ ] Before any release: real-entry-point mobile tests (not just flags), old-save+new-slot checks, screenshots, targeted regression tests, safe merge/main and correct production alias. Do not announce unverified physical APK upgrades.

## Historical implementation record (earlier checks)

## Done
- [x] 3D city, prison-release mission, start screen with account
- [x] Residents, traffic, rain + umbrellas, sun shading, day/night
- [x] Shops, phone, dice, cards, day job, lick, chapter director

## Now
- [x] Island map with ocean, chunk loading, solid ground, camera never clips
- [x] San Andreas style look, radar and mobile controls
- [x] Walk-in buildings
- [x] Steal and drive cars and motorcycles, NPC riders
- [x] Chop shop (price depends on heat), police, wanted stars, busted -> County
- [ ] REOPENED (MC-P0-01/05/06): Punching/weapons/NPC reaction implementation exists, but mobile grip and response defects remain.

## Later
- [ ] Jump, swim, boats
- [ ] Better character models and animations
- [ ] Multi-stop missions from choices, crew, apartment upgrades
- [ ] Shared start screen on every other game

## Polish round (in priority order, push each)
- [x] 1. Fair arrests + wanted circle, cars don't overlap, free camera (look up/down, pinch zoom)
- [x] 2. Mug/rob people and every shop, ATM, bank on phone
- [x] 3. NPC goals and schedules, dialogue, lick offers, crew, street dice crews
- [x] 4. Real dice and card mini games
- [x] 5. Visible save slot, full map with unlocks, release/hospital/arrest cutscenes

## Living-city queue (from the owner's design review, push each)
- [x] A. Mission menu: main story, side, contact, random, activities, completed
- [x] B. Police traffic stops (patrol, violation, lights, pull over or run, warning/ticket/arrest), traffic yields
- [x] C. Tactical police squads (flank, take cover, one officer advances while others hold)
- [x] D. Apartment moves into the projects (stairs, lot, dumpsters, court, neighbors) with bed, couch, TV, kitchen, wardrobe, storage, mission board
- [x] E. Named districts shown on screen and map, with different police response and residents
- [ ] REOPENED (MC-P0-08): Five mission definitions exist; authored interactive narrative, scene choreography and consequences remain incomplete.
(The review was cut off mid-way through police tactics; ask the owner for the rest.)

## GOAP / feel round (pushed; only checked for load errors, NOT play-tested)
- [x] Umbrella on weapon wheel, police stop ramming you, missions inside the phone
- [x] goap.js shared planner; city-goap.js: police take statements and arrest NPCs, homeless, hood upkeep, gang drive-bys, street fights, more traffic
- [x] Hands up (wheel page 2) and surrender, ragdoll, hurt stagger, aim assist, held items in first person
- [x] Story missions: meet contact, choice, lose police, deliver, checkpoint; two officers at stops; traffic officer
- [ ] Play-test all of the above on a phone and tune
- [ ] Move existing cop/civilian behaviour onto goap.js ("everything GOAP")
- [ ] Mission replay, richer journal (rewards, location, unlock needs), better intro cinematic
- [ ] Traffic officer actually stopping cars; fuller Euphoria-style physics; Vector Strike shooting port

## CARDINAL round (owner's design review; pushed, only load-checked)
- [x] Shared GPS (city-nav.js): street routes on minimap, map, ground; tap map; smartphone only
- [x] city-cardinal.js: 700-resident registry, event bus, district GOAP, finite police, family grudges, ticket/court date/warrant, records panel
- [x] Police search the last seen spot, need line of sight
- [ ] Residents with homes/schedules/wallets tied to the registry; NPC deaths that persist
- [ ] Police threat priority (gangs shoot police, officers switch target); dispatch with travel time
- [ ] Traffic yields around stops; full two-officer inspection; booking/hearing/jail time
- [ ] Phone as stealable inventory item; pockets/backpack/trunk; shared economy
- [ ] State map redesign: airport, county, entertainment district, highways, streamed chunks
- [ ] Expand 5 missions with cinematics and ratings; journal rewards/unlocks

## Mobile gameplay and city interaction patch (2026-12-29)
- [x] Separate attack, contextual interaction, and side-job pickup touch targets; hide controls in passenger/automatic driving modes.
- [x] Taxi free cruise, live latest-waypoint routing, player vehicle auto-drive and manual return.
- [ ] REOPENED (MC-P0-03): Persistent patrol/dispatch implementation exists, but owner reports units don't arrive.
- [x] Side-job contact physically appears at a walkable pickup point and can be collected on foot or from a stopped car.
- [ ] REOPENED (MC-P0-01/06): Six props and driver incidents exist; hand contact and occupant behavior require real verification.
- [ ] Verify on physical Android: touch feel across devices, long route reliability, sight alignment and full session performance.

## Connected living world (2026-12-29)
- [x] Connected eastern city extension, existing GLB buildings, street fixtures, distinct shop interiors and courtrooms A–C.
- [x] 150 persistent identity profiles (100 civilian, 50 police), household and district ties, memory and schedules, GOAP with selective learning, Cardinal event integration.
- [x] Adaptive traffic signals and crossing, shared road routing, collisions and driver-specific incident/citation reporting.
- [x] Scheduled grocery cart shoppers, named casino players, separate game interactions, real dog mesh.
- [ ] REOPENED (MC-P0-02/09): On-foot controls exist; mission/wanted HUD overlay collisions and menu visual consistency require repair.
- [x] Pause-embedded map, local save slots, mission checkpoints and explicit mission start, radio/menu audio arbitration.
- [ ] Physical Android performance and full day-cycle beta; multi-floor courthouse, full 3D table gameplay, any cat asset not present in pack.

## Polish existing systems (2026-12-29)
- [x] Additional connected western neighborhoods; actual mesh distant LOD, LED street fixtures and searchable address book.
- [x] Permanent 220-person roster, sidewalk route and schedule improvements; preserve IDs 0–149.
- [x] Swept signal entry and intersection reservations; traffic/police incident to report, assignment, travel, resolution and owner-specific court case.
- [x] Unified radial equipment/backpack/wallet pages; multi-account fictional balances and event-driven local company share prices.
- [x] In-world 3D five-card draw tables with named opponents, textured cards/chips, and single settlement.
- [ ] Physical Android device performance and sustained citywide traffic stress testing.

- [x] Active Cardinal mission and search state survive save/Continue; independent dispatch timer survives Fast Clock saves, with clean-slot isolation.


## Visual and police response polish (2026-12-29)
- [x] Standalone opaque start menu using pause-menu design; New, Continue, Load, Settings, account, and formatted save data; portrait and landscape.
- [x] Four actual in-game staged loading screenshots with the existing character, police, vehicle and dog meshes.
- [x] Removed orphan procedural skyline/tower geometry, corrected road overlaps and crosswalk z-fighting; real fitted building shells with reachable doorways.
- [x] Verified owner-addressed camera notices, lawful stops, player and NPC registration, persistent inbox, county handoff, pursuit, surrender, and arrest variants in the actual browser game.
- [ ] Physical Android device playtest (not available in browser test environment).


## Robust mission and NPC beta (2026-12-29)
- [x] All five main story missions, seventeen side/contact missions and three authored city favors completed using real buttons/actions, with controlled travel and clock setup.
- [x] Repeat delivery, friend contract, scouting, actual activity routes, concurrent checkpoint ownership and mid-heist Continue.
- [x] Natural and controlled resident interactions, police separation/resolution, persistent peer IDs and actual peer poker/dice/roulette rounds; no unauthorized player crime attribution.
- [x] Actual vehicle yielding, detours around persistent parked obstacles, route continuity and registered-car save; peaceful Talk, old-phone journal, canonical ammo clerk.
- [x] Fictional casino player rounds: dice, roulette, pool, poker; isolated controls, exits, saved stakes and correct payouts.
- [x] Stable route preview while paused and during automated driving; graphics preferences respected after Continue.
- [ ] All procedural random variants/alternative heist branches and physical Android performance remain to be exhaustively tested.

## Expanded living city and playability (2026-12-29)
- [x] Tripled exterior world area; preserved original mission geography, appended ten named neighborhoods with searchable doors and multiple beach/park landmarks.
- [x] 400 persistent residents with old IDs preserved; local GOAP routes, personal space, incident responses, local work and purchases; extra traffic can use pooled ambient drivers rather than exhaust permanent residents.
- [x] 0–100 traffic-density setting and heavy-traffic button, saved between sessions; traffic lights, local vehicle density, police districts, water-depth and motorbike ejection.
- [x] Cabby / No Step phone apps, saved destinations shared with the map, passenger and companion journey handling.
- [x] Business-specific generic interiors, real inventory purchases and neighborhood check-ins; canonical shops have matching furnishings and staffed counters; in-world manual-aim practice range and revised gear wheel.
- [x] Browser campaign and NPC ecosystem regressions; screenshot inspections of expanded streets, shops, beach, swimming, range and portrait/landscape gear.
- [ ] Physical Android performance on multiple devices, full long-running city simulation, all alternative mission paths, higher-detail custom character art and a full rigid-body solver remain future testing/work.


## Distributed business/franchise pass (32.9)
- [x] Distributed store branches and independent shops through the enlarged neighborhoods instead of concentrating the main businesses downtown.
- [x] Stable resident owner/operator IDs and branch-specific services/finances.
- [x] Whole-city business finder with category and district filters, owner/name/address search, grouped map markers, and navigation to selected businesses.
- [ ] Physical Android playtest of all new branch kinds and map performance.

## P0 fix pass notes (branch city-p0-fixes)
- [ ] Three browser tests already fail on main: city-rides-services, city-population (walkable routes), city-polish.
- [ ] Physical Android check of this pass (not run).

### Follow-up review
- MC-P0-01: camera-mounted first-person prop and visible hand alignment use the same authored grip origin; holsters and real-phone appearance still require validation.
- MC-P0-04: nearby ride/drive action includes vehicle model text without changing the action's semantic identifier.
- MC-P0-05/06: recovery now distinguishes an actual player-driven stolen bike from a passenger/owned-vehicle state; drivers stay in street registries during a temporary exit; photograph targets use line-of-sight and varied reaction/recovery with repeated objections.
- MC-P0-07/08/09 remain open. The new opening is one authored sequence, not a completed five-mission campaign.
