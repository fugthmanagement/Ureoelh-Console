# Ureoelh Android app

One APK that runs the whole Ureoelh site inside a WebView, fully offline, with a live sync slider.

## What it does

- **Whole site in one app.** The entire `public/` folder is bundled into the APK (`assets/site`). The first launch works with no network.
- **Offline (slider left).** The WebView is blocked from the network. Everything runs from the local copy.
- **Live / Offline switch.** Live enables network access and starts a verified content sync; Offline blocks network access and runs the installed copy.
- **Update source switch.** Choose **GitHub raw** or **Vercel** independently of Live / Offline. The choice is remembered. GitHub raw is the default fallback; choose Vercel again when it is healthy.
- Sync downloads `offline-manifest.json`, compares SHA-256 hashes, downloads only changed files, verifies each file before replacing it, and removes files no longer published.
- The last Live/Offline choice is remembered. If Live was on at launch, a sync starts automatically.

## App screens

- Native home screen (game cards, search, Live / Offline switch, GitHub raw / Vercel source switch, sync progress, settings).
- Games open full screen with system bars hidden; the Android back gesture returns home.

## Signing

Add a repository secret `ANDROID_KEYSTORE_B64` (base64 PKCS12, alias `ureoelh`) so new builds install over old ones without erasing saves.

## How the offline copy works

- `tools/make-offline-manifest.js` writes `public/offline-manifest.json`: every file with its size and SHA-256, plus a version (`patch + digest`).
- Local lookup order: downloaded copy in app storage, then the copy bundled in the APK.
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
- The APK is about 46 MB because `vector-music/` is bundled. Audio seeking inside the cached copy may be limited because range requests are answered with the full file.
- Cloud sign-in and Firebase need the network, so they only work in Live mode.
- The build was not compiled in the environment where it was written (no Android SDK available there). Build it in Android Studio and report any error.
