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
- [ ] 3. NPC goals and schedules, dialogue, lick offers, crew, street dice crews
- [ ] 4. Real dice and card mini games
- [ ] 5. Visible save slot, full map with unlocks, release/hospital/arrest cutscenes
