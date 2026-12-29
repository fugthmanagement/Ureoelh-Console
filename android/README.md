# Ureoelh Android app

One APK that runs the whole Ureoelh site inside a WebView, fully offline, with a live sync slider.

## What it does

- **Whole site in one app.** The entire `public/` folder is bundled into the APK (`assets/site`). The first launch works with no network.
- **Offline (slider left).** The WebView is blocked from the network. Everything runs from the local copy.
- **Live / Offline switch.** Live enables network access and starts a verified content sync; Offline blocks network access and runs the installed copy.
- **Update source switch.** Choose **GitHub raw** or **Vercel** independently of Live / Offline. The choice is remembered. GitHub raw is the default fallback; choose Vercel again when it is healthy.
- Sync compares the remote manifest against bundled hashes and verified stored blobs. It downloads only absent content, validates size/hash, then atomically activates the complete release. Interrupted downloads leave the previous release active.
- The last Live/Offline choice is remembered. If Live was on at launch, a sync starts automatically.

## App screens

- Native home screen (game cards, search, Live / Offline switch, GitHub raw / Vercel source switch, sync progress, settings).
- Games open full screen with system bars hidden; the Android back gesture returns home.

## Signing

Public APK publication is blocked unless the **original** signing key and the expected certificate SHA-256 are configured. **Do not uninstall an existing APK to bypass an install error: local saves may be lost.** Earlier builds may have been debug-signed with different certificates.

1. Recover the exact existing signing keystore (base64 PKCS12, alias `ureoelh`) and configure repository secret `ANDROID_KEYSTORE_B64`. Do not generate a replacement key and assume it matches.
2. Run `apksigner verify --print-certs old.apk` against the actual APK installed by the target players; compare the SHA-256 certificate digest with the planned build. Configure repository variable `ANDROID_SIGNER_SHA256` with the verified digest. Never share the private keystore or password in chat or commit it to Git.
3. Confirm `applicationId` and increasing `versionCode`. Install a verified candidate on a test device over that older APK with a synthetic local save; verify the save survives. The signing gate verifies the certificate, not device behavior.
4. If the original key is unavailable, an in-place update cannot be promised. Keep existing copies; investigate and test a separate save-export/migration path before recommending reinstall. CI test artifacts are intentionally not public releases.

## How the offline copy works

- `tools/make-offline-manifest.js` writes `public/offline-manifest.json`: every file with its size and SHA-256, plus a version (`patch + digest`).
- The APK manifest is the content baseline. The `site/objects` store holds checksum-addressed immutable blobs; the `active-v2.json` index is published using Android `AtomicFile` only after every tracked path is available. Matching bundled paths use assets directly. Verified partial downloads can be reused on retry; old overlays are rehashed before reuse. A game pins its active snapshot until returning home. Existing WebView origin and save storage are unchanged. Legacy content overlays are retained for migration and are not authoritative.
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
- CI compiles the APK and runs JVM snapshot regression checks. Device testing must confirm same-version first Live sync (zero blobs), interruption/restart offline, retry, source rollback, and a real in-place update preserving a synthetic save.
