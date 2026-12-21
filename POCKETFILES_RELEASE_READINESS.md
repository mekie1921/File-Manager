# PocketFiles Release Readiness

## 2026-12-21 standalone release correction

- Standalone startup: VERIFIED on Pixel_8 emulator with network disabled.
- Package: `com.pocketfiles.app`
- Version: `1.0.1`, version code `2`
- Build type: standalone Android release APK
- APK size: 111,875,868 bytes
- SHA-256: `6AD176392F8748314A21FDA4801C0ED42BD8A9D0F9451FE865446E8B8E40736F`
- Release asset target: `PocketFiles-1.0.1.apk`
- Release: https://github.com/mekie1921/File-Manager/releases/tag/v1.0.1-test
- Direct APK: https://github.com/mekie1921/File-Manager/releases/download/v1.0.1-test/PocketFiles-1.0.1.apk

## GitHub publication status — 2026-12-21

- Push: **COMPLETE** to `origin/master`.
- Latest remote commit: `f90af6df36b62fc0233694a403462dce46d95ee5`.
- GitHub Actions: Workflow is present and run `50692819045` remained queued without an artifact.
- Testing release: **CREATED** as `v1.0.0-test`, marked as a pre-release.
- APK asset: `app-debug.apk`, 147,498,226 bytes.
- Release page: https://github.com/mekie1921/File-Manager/releases/tag/v1.0.0-test
- Direct APK URL: https://github.com/mekie1921/File-Manager/releases/download/v1.0.0-test/app-debug.apk

## GitHub publishing status — 2026-12-21

- Local implementation commit: `fb8eb062c2ccfa9b7c5a48ed5f8391e25e8c20c5`
- Branch: `master`
- Push: BLOCKED by missing GitHub credentials.
- GitHub Actions: BLOCKED until the implementation commit is pushed.
- Testing release: NOT CREATED.
- Release asset: The local debug APK was verified, but it is not uploaded to GitHub.

## 2026-12-21 update

**Status:** NOT READY FOR RELEASE — remaining items require Android device/emulator verification and final release signing/policy review.

| Area | Status |
|---|---|
| Home page simplification | READY |
| Copy/Move/Paste workflow | IMPLEMENTED; on-device verification NOT VERIFIED |
| Audio/video lifecycle guards | IMPLEMENTED; playback verification NOT VERIFIED |
| Automated lint/tests | READY — lint passed; 108/108 tests passed |
| Expo Doctor | READY — 21/21 checks passed |
| Debug APK | READY — generated successfully |
| Android device/emulator UI testing | NOT VERIFIED — no connected target |
| Production signing and Play submission | NOT STARTED |

**Final debug APK:** `C:\Users\hp\Documents\MY\File Manager\android\app\build\outputs\apk\debug\app-debug.apk`

**Exact size:** 147,498,226 bytes (approximately 140.7 MiB).

**Review date:** 2026-11-29
**Status labels:** READY, NEEDS FIX, NEEDS USER ACTION, NOT VERIFIED

| Area | Classification | Notes |
|---|---|---|
| Project structure | READY | Expo SDK 57 project and native Android project are present |
| Entry point | READY | `index.js` registers `App.js` |
| Android package | READY | `com.pocketfiles.app` is consistent in app/native configuration |
| App display name | READY | Updated from “Best” to “PocketFiles” in active app and native source |
| App version name | NEEDS FIX | `1.0.0` is valid, but no documented release increment policy exists |
| Android version code | NEEDS FIX | Hard-coded to `1`; remote/local increment automation is missing |
| Expo SDK compatibility | READY | Expo 57.0.30 / React Native 0.86.3 / React 19.2.3 pass source and unit checks |
| Android API 37 launch | READY | Emulator package opened and rendered the live app |
| Android target SDK | NOT VERIFIED | Exact resolved SDK values require resolved build metadata |
| Hermes/new architecture | NEEDS FIX | Configuration is enabled but requires clean native build verification |
| App icon and adaptive icon | NOT VERIFIED | Assets exist, but store-quality icon review was not completed |
| Splash screen | NOT VERIFIED | Native splash configuration exists; visual final review is not complete |
| Android permissions | NEEDS FIX | `SYSTEM_ALERT_WINDOW`, legacy storage permissions, and `VIBRATE` require review |
| SecureStore backup rules | NEEDS FIX | Library resources exist; clean merged-resource/build verification is still required |
| Storage/privacy behavior | NEEDS FIX | App lock is not encryption; local backup behavior requires final review |
| Local release signing | NEEDS FIX | Local release build still uses the debug signing keystore |
| EAS production signing | NEEDS USER ACTION | Credential key identity and continuity must be verified with the account/Play Console |
| Play App Signing key continuity | NEEDS USER ACTION | Existing upload/app-signing certificates are unverified |
| EAS production AAB profile | READY | Production profile requests `app-bundle` with store distribution |
| EAS app-version source | NEEDS FIX | `cli.appVersionSource` and production increment policy are absent |
| Supabase configuration | NEEDS USER ACTION | Public variable names exist, but live project values and deployment state are unverified |
| Supabase migration | NEEDS USER ACTION | SQL exists but live deployment is unverified |
| Supabase RLS | NEEDS USER ACTION | Static tests pass; live cross-user testing is required |
| Supabase Storage bucket | NEEDS USER ACTION | Live private bucket and policy behavior is unverified |
| Authentication model | NEEDS FIX | No named account login is implemented; cloud uses anonymous sessions |
| Privacy policy | NEEDS USER ACTION | Required for Play review; no policy document was identified |
| Google Play Data Safety | NEEDS USER ACTION | Must reflect actual live Supabase, file, SecureStore, and telemetry behavior |
| App content declarations | NEEDS USER ACTION | Ads, audience, content rating, and app access declarations require publisher action |
| Store listing assets | NEEDS USER ACTION | Screenshots and feature graphic are not verified |
| Automated tests | READY | 96 project tests pass |
| ESLint | READY | `npm run lint` passes |
| Emulator launch | READY | Native app reached the live emulator UI |
| Physical-device testing | NEEDS USER ACTION | Not performed |
| Internal testing track | NEEDS USER ACTION | Play Console upload and testing have not been performed |
| Production build | NOT VERIFIED | No production build/AAB was generated in this workflow |
| Play upload | NOT VERIFIED | No Play upload or submission was performed |

## Current Release Blockers

1. Verify and correct local/EAS production signing.
2. Verify Play App Signing/upload-key continuity.
3. Configure increasing version-code management.
4. Review target SDK and merged manifest.
5. Review/remove unnecessary Android permissions.
6. Verify merged SecureStore backup resources.
7. Decide and document the authentication/cloud identity model.
8. Deploy and test Supabase migration/RLS/Storage against a live test project.
9. Complete privacy/Data Safety/store listing requirements.
10. Complete a clean development build and physical/emulator feature testing.

## Safe Changes Already Completed

- Added repeatable test, coverage, and check scripts.
- Standardized app display name on PocketFiles.
- Updated active user-facing branding text.
- Preserved package identity and signing configuration.
- No environment values, credentials, Supabase data, or signing keys were changed.
