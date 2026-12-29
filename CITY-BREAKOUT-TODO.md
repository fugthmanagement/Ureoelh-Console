# City Breakout: working list (READ FIRST if you are an AI picking this up)

Rules from the owner: break work into small sections, **push each one as soon as it works**, add anything new you break down to this list, and tick it when finished. Missions never "fail": arrest or knockout sends the player back to County.

Live: https://ureoelh-console.vercel.app/city.html
Files: `public/city.html`, `city3d.js` (world/controls), `city-life.js` (residents/weather), `city-story.js` (shops/phone/missions), `city-cars.js` (vehicles/police/chop), `city-combat.js` (fighting/weapons/barks), `game-start.js` (shared start screen).
Check: `node tests/smoke.cjs`, then `node tools/make-offline-manifest.js`. Bump `?v=` when a file changes.
(`city-breakout.js` is the old 2D prototype, reachable with `play.html?game=citybreakout&legacy=1`.)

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
- [x] Punching, weapons, ammo shop, NPCs talk and fight back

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
- [x] F. Five missions each with dialogue, objectives, completion screen, rewards and later consequences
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
- [x] Persistent patrol cruisers, event-based game incident dispatch, resident reports, and nearby peacekeeping.
- [x] Side-job contact physically appears at a walkable pickup point and can be collected on foot or from a stopped car.
- [x] Existing six console weapon props used in 1P/3P; seated drivers react to virtual hits.
- [ ] Verify on physical Android: touch feel across devices, long route reliability, sight alignment and full session performance.

## Connected living world (2026-12-29)
- [x] Connected eastern city extension, existing GLB buildings, street fixtures, distinct shop interiors and courtrooms A–C.
- [x] 150 persistent identity profiles (100 civilian, 50 police), household and district ties, memory and schedules, GOAP with selective learning, Cardinal event integration.
- [x] Adaptive traffic signals and crossing, shared road routing, collisions and driver-specific incident/citation reporting.
- [x] Scheduled grocery cart shoppers, named casino players, separate game interactions, real dog mesh.
- [x] Minimal on-foot HUD, weapon wheel in top HUD, tap target and isolated contextual actions, sprint at full stick.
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
