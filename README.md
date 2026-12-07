# Ureoelh Console
Original browser gaming platform. Static Firebase Hosting, no build step. Games run locally on the device, not via cloud video streaming.
## Run
Serve public/ using a local HTTP server, e.g. python -m http.server 8080 --directory public.
## Deploy
Install Firebase CLI, sign in, then run firebase deploy --project ureoelh-console --only hosting,firestore:rules,database.
Review existing production rules first; this project is intended for a new, dedicated Firebase project. Email/password must be enabled. Add any custom hosting domain to Auth authorized domains. Firebase public web config is not an administrator credential; restrict API usage appropriately and never add service account keys to GitHub.
Cloud sync stores private per-user game records and favorites; all scores are client-reported and not suitable for competitive leaderboards or prizes. Guests can play locally. Realtime Database defaults to deny all until a multiplayer server is developed.
## Extend
Add game metadata to catalog in public/games.js and an engine factory to engines. A factory returns update(dt), draw(), and optional press(key), click(x,y); host handles input, pause, restart, scores, and cleanup. All games use 800x450 logical canvas coordinates. 
## Scope
Nine original single-player arcade games; FPS is lightweight first-person raycast target practice, RPG is a compact dungeon quest. No commercial ROMs, cloud streaming, online matchmaking, purchases or AAA assets. 
