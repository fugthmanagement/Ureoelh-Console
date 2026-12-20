# Starland Wuxia — Patch 26 Alpha Tester Guide

## Build identity
- Patch: 26
- Starland Wuxia engine version: 69
- Test branch: `starland-tester-readiness`
- Intended stage: closed alpha / systems integration
- Save before testing destructive actions. Use a separate save slot for combat, village occupation and Void Beam tests.

## Test flows

### 1. Village banner conquest
1. Create or load a faction and carry at least 3 wood.
2. Travel to one of the five village banner sites: Ash Village, Reed Village, Jade Village, North Watch Village or East Harbor Village.
3. Attack the village banner until its health reaches zero.
4. Interact with the destroyed banner.
5. Plant the faction banner. Confirm 3 wood is deducted and the village owner/control updates.
6. Confirm the village is labelled as a village and the leader is called Village Chief, not City Lord.

Expected: village flag health persists in the save; an owned faction banner is not damaged by the player's own attacks.

### 2. Faction resource gathering
1. Recruit a living disciple.
2. Open Faction → Gathering (not Infernal Cult).
3. Assign Wood, Silver, Herbs, Stone, or Faction Needs (Auto).
4. Watch the disciple travel to a matching node, collect cargo, return and deliver it.
5. Recall the disciple and confirm the task ends.

Expected: gathering state is stored under faction gathering, not Infernal Cult. Existing saves migrate legacy gathering assignments.

### 3. NPC conversation and reputation
1. Talk to a villager, merchant, guard and hostile cultivator.
2. Ask each about the island, factions, cultivation, reputation, danger, family and trade.
3. Give a gift, share teachings, rescue an NPC, and invite one to join voluntarily.
4. Reopen the NPC panel and inspect personal relationship, reputation, faction relation and remembered events.
5. Observe two nearby NPCs and check whether they remember meeting each other.

Expected: answers vary by topic, role, faction, current goal and relationship. Relationship/reputation should change after the corresponding actions.

### 4. Meditation and progression
1. Recruit at least six nearby disciples.
2. Begin player cultivation.
3. Observe nearby disciples taking turns meditating; roughly half should meditate at a time.
4. Wait for a rotation and confirm a different group takes the next turn.
5. Train a high-realm disciple and verify they can progress beyond Absolute Master.

Expected: disciples in combat, gathering, or injured states are not pulled into meditation.

### 5. Dark Mother Gift Art / Void Beam
1. Equip Dark Mother Gift Art and open Infernal Cult.
2. Select a living NPC in range and fire Void Beam.
3. Enter the Domain Plane and inspect the prisoner/undead count.
4. Allow the prisoner to fight the Domain defenders.
5. If all defenders fall, verify the escape attempt schedule, 10% success roll, 30-second retry after failure, and 10-second warning plus map coordinates after success.

Expected: a successful escape returns the NPC to the living world at the announced location. This is currently a simulated prison encounter, not a fully explorable 3D level.

### 6. Autoplay
1. Open Autoplay and test Balanced mode with an active contract.
2. Confirm it approaches the contract target or nearest nearby hostile and attacks in range.
3. Switch to Cultivation Focus and begin cultivating.
4. Confirm cultivation remains the priority between mission/nearby-threat runs.
5. Disable autoplay and verify manual control returns.

### 7. Flight, water and camera
1. Fly vertically and verify the camera tracks the character body, not the ground.
2. Fly over water and confirm the swim-boundary teleport does not trigger while flying.
3. Test swimming and water-walking separately at several cultivation realms.

### 8. Audio and world activity
1. Tap Sound On to unlock the soundtrack.
2. Move between village, forest, coast and wilderness.
3. Trigger combat and confirm music/ambience transitions.
4. Observe the larger arrival boats and crew silhouettes.

## Known incomplete systems
- Full navmesh/A* pathfinding and robust wall/obstacle replanning.
- Independent NPC-founded factions with diplomacy, recruitment, and sustained mainland wars.
- Ship destruction, crew swimming and drowning combat.
- Fully procedural mission generation for both player and NPC factions.
- Fully explorable 3D Domain prison.

## Bug report template
- Build / patch:
- Save slot (do not attach private account credentials):
- Steps to reproduce:
- Expected result:
- Actual result:
- Screenshot or short clip:
- Does it reproduce after reloading the save?
