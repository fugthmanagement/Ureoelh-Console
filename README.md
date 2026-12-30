# Ureoelh Console

**Read LORE.md before changing Starland.**

**Any AI or dev: read OWNER-TODO.md first and patch in every unchecked item.**
Original browser gaming platform. GitHub Pages hosting, no build step. Games run locally on the device, not via cloud video streaming.
## Run
Serve public/ using a local HTTP server, e.g. python -m http.server 8080 --directory public.
## Deploy
GitHub Pages: main branch, / (root). Root index forwards to public/. Firebase is backend only. Add fugthmanagement.github.io to Firebase Authentication authorized domains. Publish firestore.rules in Firebase Console; no hosting deployment required. Cloud scores are client-reported; do not use for prizes.
## Maverick City / City Breakout
**Current build:** an original stylized mobile-first open-city prototype with 17 neighborhoods, businesses/franchises, persistent residents and traffic, a fictional law/dispatch system, five initial story goals and side activities. It is not yet a finished cinematic campaign. Reported grip, overlapping HUD, dispatch arrival, occupant recovery, NPC reactivity and mission-depth issues are reopened in the latest owner review.

**Design target:** follow Mael as he returns to a changed city, reconnects with family, builds relationships, earns a living, and participates in original authored storylines within a reactive city. Main and side stories, phone, travel, homes, businesses, people and activities use the same persistent simulation. Prioritize a real San Andreas-style homecoming and GTA IV/V/VI-inspired narrative cohesion rather than copying content or expanding before the foundation works. Maintain mobile/offline capability.

- [Full GTA series comparison, feature gap and story specification](MAVERICK-CITY-DESIGN-AUDIT.md)
- [Active owner to-do and release acceptance checklist](CITY-BREAKOUT-TODO.md)

## Extend
Add game metadata to catalog in public/games.js and an engine factory to engines. A factory returns update(dt), draw(), and optional press(key), click(x,y); host handles input, pause, restart, scores, and cleanup. All games use 800x450 logical canvas coordinates.
## Scope
27 unique original game titles in the web and Android libraries, plus Little Explorers activities. Includes standalone 3D Maverick City, Vector Strike, Starland Wuxia, QI Cube Starland, four sports games, and local arcade/simulation/RPG titles. Playable games run locally; account sync is optional. No commercial ROMs or cloud video streaming.


## For the next AI
Active work is listed in [CITY-BREAKOUT-TODO.md](CITY-BREAKOUT-TODO.md) (and QICUBE-ROADMAP.md). Read it first, add what you break down, tick what you finish, and push after each section.

## Cross-game development

- [Console-level owner checklist](CONSOLE-TODO.md)
- [Cardinal / Genesis shared architecture and admin diagnostics](docs/CARDINAL-GENESIS.md)
