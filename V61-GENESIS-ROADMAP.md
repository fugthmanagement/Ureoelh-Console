# V61 unified roadmap and implementation audit

Single release; no separate V62–70 promises. Shared tools live in public/genesis-tools.js; Starland adapter in genesis-expansion.js; console sandbox in genesis-console.html. Existing V60 bird/relief system remains authoritative; shared message tool is available but not yet wired to birds.

| Area | V61 implementation | Remaining work |
|---|---|---|
| Population | 56 locals and 12 monsters added once per save; persistent entity registry; 75-unit render visibility; 750 target metadata | full 750 active population, spatial indexing, offscreen simulation, births/migration |
| Monsters | seven species labels, existing pack behavior | distinct abilities, mimic disguise, reproduction, nest expansion, bosses |
| Cultivation | four stages, eight meridian counters, insight, body tempering, stamina | real Qi suppression perception, dantian injury, spiritual senses, dual paths, bottlenecks |
| Martial arts | NPC practice and authored manual records; existing player styles | teach/merge NPC manuals, inheritance rights, full technique system |
| Genesis | 13 reusable tools, entity traits, factions, contracts, ledger, message delivery, console sandbox | other game adapters, permissions, social decisions, persistent sandbox |
| Combat | stamina cost, existing parry, corpse and animation fixes | directional hitboxes, collision, posture damage, aerial combat, acupoints, durability, surrender, skeletal animation |
| Factions | shared membership and leader registry, emergency contracts, existing cult belief | succession, doctrine enforcement, clan bloodlines, diplomatic wars, tournaments |
| Economy | 13 shop categories, six usable transactions, stock/price, production | remaining shop services, crafting, banking, caravan interception |
| World | landmark names and existing island | 2–3 km map, caves, tombs, swimming, mounts, mainland travel, construction |
| Visuals | distance visibility and existing V59 architecture | textured assets, skeletal rigs, water, weather, music, UI redesign |
| Persistence | existing five slots, new state serialized | cloud sync, difficulty, offline world progression, long-run/mobile tests |

Other requested mechanics not complete: marriage, children, lifespan deaths, rivalries/revenge, prisoners, negotiations, rumors, bounties, disguises, forging, poison, formations, reconstruction. No claim of full implementation. Existing saves migrate additively; new peak stage changes advancement cadence. No real-world AI service needed.
