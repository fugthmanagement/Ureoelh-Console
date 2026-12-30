# Ureoelh 33.0 — local launcher and save safety

## What this release changes

- The website and Android launcher use matching original game-store, library, search, settings and dedicated game-detail experiences. Games still run locally from bundled/verified game files using the existing HTML/JavaScript engines; the Android launcher, folder picker, and file controls are native.
- Each card opens the game's information page, with description, update notes, ownership/favorite and an explicit Play action.
- Android Settings lets the user select a backup folder in the system Files picker, export compatible local game save records as JSON, and import a selected backup only after reviewing it. Browser Settings offers the same compatible save format and manual copy/paste fallback.
- The optional Android content-cache folder stores only hash-named immutable data blobs. It can reuse matching files during an official-manifest sync; the folder's own scripts/manifest cannot become active content. The APK includes all bundled game assets; an identical official manifest requires no second content download. Live updates are explicit, not triggered by tapping a game.
- The native WebView uses the APK/verified snapshot as its offline store, not a second service-worker cache. The public website keeps its own PWA cache.

## Which Android APK to install

The original production package is `com.ureoelh.starland`. Historic public test APK certificates differ, so the release gate blocks publication without the exact original signing key and verified expected certificate. Do not uninstall an existing copy to bypass an installation error.

A separate **Ureoelh Preview** APK is built using `gradle assembleDebug -PpreviewApk=true` with package `com.ureoelh.starland.preview`. It can be installed alongside the old production app and has its own data directory. It is test-signed; future preview APKs may not update in place. Back up before switching preview builds. No original production APK, old release assets, or existing app local saves are replaced. The release workflow verifies the preview's package ID, label, and signature before publishing a separate commit-specific prerelease.

## Moving existing local game saves

1. Keep the old app installed. In the old app, if its existing Live sync has successfully loaded the updated local console, use a game's **Game library / Exit to library** link. Open Settings → Local save manager **inside that app**, not in a separate browser; the browser has a different storage origin.
2. Export your compatible game-save JSON to Files. If the old Android wrapper cannot launch a system file picker or download a browser-created file, use the manual Show/Copy backup feature. If the old version cannot load the manager, keep its saves and installation; do not assume migration succeeded.
3. Open Ureoelh Preview and go to Settings → Local save manager. Select an existing backup file or paste its JSON. Review the contents and conflict/merge choices before applying. Export a fresh backup first if the preview already has progress.
4. Reopen the games and verify the expected save slots and progression. A portable backup does not include sign-in credentials, account/session tokens, arbitrary files or cloud-only data. Support differs by game and storage format; local device authentication and physical Android file-picker behavior need testing.

The save folder is for compatible local **progress**, and the content-cache folder is for verified downloaded **game bytes**. They are deliberately separate. No files are automatically deleted from the selected folder. Do not share a save backup publicly if it contains personal game profile details.

## Release/rollback

Source release is merged to main only after combined checks. Deploy the website from the exact main commit containing the rebuilt launcher, verified City patch and regenerated game catalog/offline manifest. Verify the production alias and APK prerelease separately; a web deployment does not upgrade Android native code. The previous website deployment remains a rollback target. A production-signed APK may only be published after key recovery and verified in-place update or a tested migration path.
