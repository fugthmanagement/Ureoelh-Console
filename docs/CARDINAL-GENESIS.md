# Cardinal / Genesis · console subsystem contract

## Separation of responsibilities
Cardinal is world coordination: portable habitat blueprint data, mission state and companion command intent. Genesis handles the simulated actor's perception, memory, planning, learning and action result. The game adapter owns the local 3D engine, collision/navigation, animations, inputs, and save-specific implementation. A subsystem only reports success from observed outcomes in the simulation; connection status does not imply full feature parity.

Existing source evidence includes the generic tool registry (`genesis-tools.js`), shared GOAP (`goap.js`), City population brain and Cardinal event director, QI Cube GOAP and Starland faction GOAP/Q-learning and actor simulation. These use discrete state, rules and tabular numerical preferences; they are not a trained neural network, and no such network is claimed.

## Admin access
Open Settings → Administration, or the Admin tab in the full local/web console. The tab appears only if the Firebase account's refreshed ID token carries the exact boolean custom claim `admin: true`. The app never grants it based on email, account profile fields, query strings, local preferences, or any signup action. The app rechecks on auth changes, focus and periodically, and clears the panel on denial or sign-out. Guest mode and network/Auth failure do not grant admin access.

**Owner setup:** the Firebase project must already have an admin claim for the intended owner's exact verified UID. If absent, the authorized project owner uses the trusted Firebase Admin SDK from their controlled environment and verifies the Auth UID first. Preserve unrelated existing custom claims; do not send passwords/service account keys or set roles in the browser. Sign out/in after the claim is set. No claim was provisioned by this code change.

The web launcher is a static client; hiding a tab is not a secure database boundary. To avoid introducing one, this release makes no additional Firestore reads or writes, exposes no private data, and performs no privileged mutation. Existing player-owner Firestore access rules stay unchanged. Any future server-side admin command or centralized aggregate collection needs server-verified claims and separately audited Firebase rules, validation, and opt-in/retention policies; never rely on this client UI as enforcement.

Android Settings currently offers **Open full local web console**. The same tab can be accessed there while the account service has network access. Native launcher visibility/auth mirroring and real signed-in physical-device validation remain follow-up work.

## Diagnostics contract v1
Classic script `public/cardinal-diagnostics.js` exposes `globalThis.UreoelhDiagnostics.publish(gameId, systemId, summary)`. Call from the active game's real adapter. The four initial game IDs are `citybreakout`, `qicube`, `murim` and `fps` (`vectorstrike` alias). Systems are `genesis`, `goap`, `qlearning`, `neural`, `habitat`, `mission`, `companion`.

Only a fixed numeric counter/boolean whitelist and bounded Q-value aggregate stats are accepted. No player or NPC identifiers, arbitrary labels, health/economy/save data, messages, coordinates, account emails or access tokens are accepted by the aggregate API. One latest snapshot per game/system is kept in local storage or transient memory, at most 28 slots, throttled to one write per 900 ms. Older-than-15-second observations are marked last-observed; snapshots expire after 24 hours. No cloud upload, no authorization judgment, no raw events, and no claims about other users. Stored data is untrusted and revalidated when read. `summarizeQ(tables)` returns state count, value count, and min/max/mean derived from finite numbers only. Game adapters may report zero only when genuinely measured; an absent report has a distinct label.

### Fictional NPC brain sample
`publishBrains('citybreakout', rows)` is a **separate** tightly scoped local observation API. It accepts only the pre-existing synthetic City resident integer IDs (0–399), actual GOAP/Q-learning engine from the resident planner, a fixed simulated-goal enum (unrecognized goals become unclassified), and finite aggregate Q statistics. Numeric IDs here are not users/accounts. At most 32 unique resident observations (including up to eight Q-learning choices when present) are stored in one latest slot; no raw Q tables, names, coordinates, relationships or save records. The same throttle/expiration applies. Other games are explicitly not wired for individual brain inspection. The front-lobe view uses a simulation analogy, not a biological or neural model.

The UI lists the real console catalog and actual registered Genesis sandbox tool IDs, plus local observed game summaries. The displayed registry is not proof of a game connection. Legacy public `dev.html` and `genesis-console.html` are developer/isolated simulation surfaces, not privileged administration. Neural telemetry intentionally shows not connected until a real neural runtime exists.

## Testing
The unit contract test covers aliases, key whitelist, numeric bounds, aggregate values, stale and malformed stored data. Browser tests check guest/denied direct routing, mocked trusted admin access, access removal, no hidden content when denied, and real observation display. In-game adapters are instrumented where the game runs an actual planner or actor system. Physical-phone and real owner-claim tests remain open until an authorized device and actual Firebase admin identity are available.
