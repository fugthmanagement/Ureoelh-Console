# City Breakout — Game Design & Build Roadmap

## Product direction
City Breakout is an original UREOELH open-city life/crime-drama simulation. The player is released from prison with little cash, an old phone, and an apartment they need to reach. The first chapter is an open-world tutorial disguised as a story mission: the player can go straight home or spend time rebuilding their life first. The game records what they do and uses those choices to shape later story opportunities.

It should feel like a living neon city, not a sequence of disconnected minigames. The city remains explorable between missions.

## First chapter: Fresh Out
1. **Release:** establish the character, release center, old phone, small starting balance, and apartment destination.
2. **Open-world freedom:** keep the first mission active, but do not lock the player to a route. They can walk around, talk to residents, find the phone shop, visit stores, play neighborhood games, and take work.
3. **First contacts:** residents have names, moods, routines, and different responses. A conversation can create a contact, reveal work, or introduce a future opportunity. A new smartphone is required to save new numbers; the old phone remains limited.
4. **Build a little money:** day work, dice, cards, and other optional activities give the player a way to afford a phone, clothes, food, and transport later.
5. **Risk and reputation:** a contact may offer a fictional, abstract high-risk opportunity. Resolve it as a choice with money, reputation, and heat consequences; do not turn it into real-world criminal instructions.
6. **Home:** the apartment is a destination, not a forced cutscene. Entering it saves the chapter and starts the next story phase.
7. **Branch setup:** the next mission director reads the player's money, contacts, clothes, phone status, reputation, heat, and earlier choices.

## Core systems

### City and navigation
- Continuous city map with readable districts, roads, sidewalks, landmarks, shops, safe interiors, and a minimap.
- Player movement, building collision, interaction radius, and clear destination markers.
- Neighborhood identities: downtown neon strip, residential blocks, shopping corridor, community court, transit/industrial district, and later waterfront/nightlife areas.
- Interiors should be seamless or short; do not make every store a separate game.

### People and social simulation
- Named NPCs with appearance, schedule, mood, home area, current activity, relationship state, and contact status.
- NPCs notice weather: umbrella carriers open umbrellas in rain; others shield their heads. In strong sun, people shade their eyes or seek cover.
- Conversation choices should be contextual. Contacts can message, call, offer work, introduce other characters, and become allies or rivals.
- NPC schedules should continue while the player is elsewhere; do not freeze the whole city when a menu or conversation opens.

### Phone and personal life
- Start with an old, limited phone.
- Buy a smartphone and prepaid service from a phone store.
- Later phone features: contacts, calls, text threads, map pins, mission offers, photos, ride requests, and settings.
- Clothing, food, apartment upgrades, personal storage, and a wardrobe.

### Money and optional activities
- Dice and cards are fictional-currency minigames with entry cost, readable rules, and visible outcomes.
- Day jobs and small legal tasks provide predictable starter income.
- Additional activities: basketball, delivery work, car wash, street races, music venue, courier tasks, pool, arcade, and neighborhood favors.
- Prices, payouts, and rewards must be balanced so the player has multiple ways to afford the first phone.

### Story and mission simulation
- Record decisions as structured flags rather than inferring them from dialogue text.
- First-chapter state: cash, phone, contacts, clothes, reputation, heat, homeReached, jobsCompleted, gamesPlayed, and importantChoices.
- Mission director chooses from authored mission templates using those flags. Use authored story beats and controlled variation; do not let a random generator invent incoherent objectives.
- Later branches can emphasize social connections, legitimate work, street opportunities, rivalries, debt, family, and neighborhood reputation.

### Weather, lighting, and ambience
- Day/night cycle with neon signs, lit windows, streetlights, vehicle lights, and wet-road reflections.
- First rain event around five minutes into the opening chapter (tunable to ten minutes). Rain should be visible, audible, and affect NPC behavior.
- Clear, sunny, overcast, rain, and later fog/storm weather states. Sunlight should affect lighting and NPC shade behavior.
- Weather is a world system, not only a screen overlay. NPC umbrellas, sheltered locations, puddles, footstep sounds, and traffic behavior should respond to it.

## Build order and release gates

### Phase 1 — Playable first-chapter prototype (current foundation)
- Separate catalog entry and engine, without modifying Vector Strike or the other RPG.
- Walkable neon city, camera, map, residents, interaction prompts, shops, money, first home objective, local save, phone purchase, clothes, day work, dice/cards, and a first weather cycle.
- Keyboard, gamepad, and mobile joystick/action support.
- Gate: launch from library; move in every direction; interact with every visible activity; no walking through buildings; save/reload; complete the apartment objective.

### Phase 2 — City quality and NPC life
- Replace placeholder block geometry with authored district tiles and layered building facades.
- Add sidewalks, crossings, traffic lights, storefront interiors, street furniture, parks, alleys, and landmarks.
- NPC schedules, conversations, relationship changes, umbrellas, shade gestures, shelter-seeking, and non-freezing background simulation.
- Gate: 10-minute city soak test with rain transition, no stuck NPCs, no dead controls, and stable frame rate on mobile.

### Phase 3 — Phone, economy, and social layer
- Full phone UI, contacts, messages, calls, mission notifications, store inventory, wardrobe, apartment, and activity progression.
- More skill-based minigames and balanced ways to earn starter money.
- Gate: a new player can earn enough for a phone and clothes without a grind or forced activity.

### Phase 4 — Mission director and branching story
- Chapter 2 mission set with multiple authored branches.
- Persist decisions, relationships, money, heat, and reputation across missions.
- Add consequences and mission replay/debug tools.
- Gate: replaying the opening with different choices produces meaningfully different next-mission offers.

### Phase 5 — Driving, interiors, audio, and polish
- Enterable vehicles, traffic AI, driving physics, parking, garages, transit, interiors, voice barks, radio, music, ambient audio, and accessibility options.
- Gate: mobile performance, controller support, save integrity, and full regression pass.

## Current prototype scope
The first pushed build is a 2D top-down vertical slice, not a finished 3D GTA-scale game. It establishes the separate game entry, world loop, opening objective, basic residents and shops, phone/clothing purchases, simple earning activities, local save, neon/night lighting, and a rain transition with NPC/player weather reactions. The next highest-value work is improving the city art and NPC behavior before expanding the mission count.

## Test checklist
- [ ] Game appears in the UREOELH library as City Breakout.
- [ ] Standalone launch loads the correct engine and title.
- [ ] Keyboard, touch joystick, action button, and gamepad movement work.
- [ ] Player cannot pass through building footprints.
- [ ] Nearby residents and each shop can be interacted with.
- [ ] Old phone cannot save contacts; purchased smartphone can.
- [ ] Cash changes correctly for purchases, work, dice, and cards.
- [ ] Apartment objective completes and local save survives reload.
- [ ] Rain begins at the configured elapsed time.
- [ ] NPCs with umbrellas use them; others shield themselves; player reacts appropriately.
- [ ] Night lighting and neon storefronts remain readable.
- [ ] No regressions in existing console games.
