# Ureoelh Android app

A native Android launcher with an offline game library and store, native descriptions and settings, and locally rendered game engines. The game engines remain HTML/JavaScript/WebView, not native ports; full web console remains optional.

## What it does

- **Whole site in one app.** The entire `public/` folder is bundled into the APK (`assets/site`). The first launch works with no network.
- **Offline (slider left).** The WebView is blocked from the network. Everything runs from the local copy.
- **Live / Offline switch.** Live enables online features; Check for updates explicitly starts a verified content sync. Offline blocks network access and runs the installed copy.
- **Update source switch.** Choose **GitHub raw** or **Vercel** independently of Live / Offline. The choice is remembered. GitHub raw is the default fallback; choose Vercel again when it is healthy.
- Sync compares the remote manifest against bundled hashes and verified stored blobs. It downloads only absent content, validates size/hash, then atomically activates the complete release. Interrupted downloads leave the previous release active.
- The last Live/Offline choice is remembered. Game launch, detail browsing, and startup do not force updates or redownload the catalog.

## App screens

- Native Store / Library / Search / Settings tabs; genre filters and actual bundled game artwork.
- Tapping a game opens its native detail page with game-specific version/date, description, actual patch notes, free ownership and favorite actions, and a separate Play button. Library, favorites and recently played persist in local preferences.
- Games open their existing local engines, with native settings for orientation, immersive fullscreen and keeping the screen awake. Android Back returns to game details. Game-specific controls remain provided by each local engine.
- Settings exposes an explicit local backup manager, a save destination folder and optional verified-content cache folder, using Android's scoped Storage Access Framework picker; no broad file permission.
- Save backup format is the shared browser JSON schema (ureoelh-saves-v1). Export allows known game-save data and native library ownership/favorites/recent games; no login credentials. Choose an individual document or a persisted folder. Imports are previewed and confirmed in the local save manager, with validated game keys and merged native launcher collections. The user can also use the browser's save manager on the website.

## Signing

Public APK publication is blocked unless the **original** signing key and the expected certificate SHA-256 are configured. **Do not uninstall an existing APK to bypass an install error: local saves may be lost.** Earlier builds may have been debug-signed with different certificates.

1. Recover the exact existing signing keystore (base64 PKCS12, alias `ureoelh`) and configure repository secret `ANDROID_KEYSTORE_B64`. Do not generate a replacement key and assume it matches.
2. Run `apksigner verify --print-certs old.apk` against the actual APK installed by the target players; compare the SHA-256 certificate digest with the planned build. Configure repository variable `ANDROID_SIGNER_SHA256` with the verified digest. Never share the private keystore or password in chat or commit it to Git.
3. Confirm `applicationId` and increasing `versionCode`. Install a verified candidate on a test device over that older APK with a synthetic local save; verify the save survives. The signing gate verifies the certificate, not device behavior.
4. If the original key is unavailable, an in-place update cannot be promised. Keep existing copies. Where the old installed build can open the local save manager, export the portable backup and only restore into a separate preview after inspecting it; no automatic migration from another package.
5. A side-by-side debug preview is explicit: `cd android && ./gradlew assembleDebug -PpreviewApk=true` (or installed Gradle `gradle assembleDebug -PpreviewApk=true`). It uses package `com.ureoelh.starland.preview`, label Ureoelh Preview and its own private storage; the filename must clearly identify it. It does not use the original signing key or replace an existing production installation. Ordinary debug builds retain the original package and signer gate. Never uninstall or overwrite an existing app to get around the signing gate.

## How the offline copy works

- `tools/make-offline-manifest.js` writes `public/offline-manifest.json`: every file with its size and SHA-256, plus a version (`patch + digest`).
- The APK manifest is the content baseline. The `site/objects` store holds checksum-addressed immutable blobs; the `active-v2.json` index is published using Android `AtomicFile` only after every tracked path is available. Matching bundled paths use assets directly. Verified partial downloads can be reused on retry; old overlays are rehashed before reuse. A game pins its active snapshot until returning home. Existing WebView origin and save storage are unchanged. Legacy content overlays are retained for migration and are not authoritative.
- Optional content reuse: choose a writable cache directory from Android Files. On future explicit official-manifest syncs, missing entries may be staged from matching `<sha256>.blob` files. Every reused entry is still byte-size and hash checked against the selected trusted GitHub/Vercel manifest. New downloads mirror into the selected directory when possible and Copy active downloaded cache can copy already verified downloaded blobs. Bundled files need no cache copy. This never activates a folder-provided manifest or unverified content, never overwrites a user file, and never accesses game saves.
- Pages are served from the fake origin `https://ureoelh.local/`, so `fetch`, modules, `localStorage` and the site's own service worker behave as on the web.
- Service-worker traffic is routed through the same resolver, so `sw.js` cannot serve stale files.

## Build

1. Open the `android/` folder in Android Studio (Hedgehog or newer, JDK 17). Studio creates the Gradle wrapper on first sync.
2. Build > Build APK (debug), or Generate Signed Bundle/APK for release.
   The `preBuild` step runs `prepareSite`, which regenerates the manifest and copies `public/` into the APK.
3. Or from a shell with the Android SDK installed: `cd android && ./gradlew assembleDebug`.

Requires Android 7.0 (API 24) or newer.

## Things to check

- `GITHUB_RAW_SITE_URL` and `VERCEL_SITE_URL` in `app/build.gradle` are the two selectable sync origins. GitHub raw publishes the contents of `public/` at `https://raw.githubusercontent.com/fugthmanagement/Ureoelh-Console/main/public/`.
- GitHub raw reads directly from `main`. `.github/workflows/sync-public-manifest.yml` regenerates and commits `offline-manifest.json` whenever public content changes, so the app can sync from GitHub without a separate deployment. The Vercel option remains available for when that deployment is healthy.
- The package includes game content. A first Live sync against exactly the same manifest requires only the manifest, not a second full content download. Audio seeking may still be limited because range requests are answered with the full file.
- Cloud sign-in and Firebase need the network, so they only work in Live mode.
- CI compiles the APK and runs JVM snapshot regression checks. Device testing must confirm game detail → explicit Play → Back, filters/ownership/favorite persistence, all game routes, offline first launch, same-version update (zero blobs), interruption/restart offline, cache-folder reuse/revoked permission, save folder picker/export/import preview/restore, and a real in-place update preserving a synthetic save only when the original key is recovered.
