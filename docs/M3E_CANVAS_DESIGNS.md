# M3E design set — DealsSeeker Android

The Android app draws the approved M3E Canvas design set exactly: **52 frames** across the
Offers, My Account, Add Offer, Suggestions, Reports, Help and Onboarding views, plus the
landscape and tablet adaptive presentations.

## Source of truth

| What | Where |
|---|---|
| The frames the app renders | `m3e-build/design.json` (and the runtime copy `src/DealsSeeker.ReactNative/src/m3e/design.json`) |
| The design contract and rules | `specs/features/application-shell/APP.M3E.001.md` |
| The scenarios that must pass | `specs/bdd/app-m3e-android.feature` |
| How the set was produced | `m3e-build/` scripts (`build.mjs`, `engine.mjs`, `screens-*.mjs`) |

`design.json` is the presentation source of truth for Android. Real app data replaces the
placeholders without inventing content, and no listed part (id, name, order, label, icon,
state, action) may be added, removed or renamed.

## How a frame becomes a screen

1. **`src/m3e/frame.android.tsx`** — one generic renderer. Given a `frameId`, it lays out the
   frame's groups and items at their designed geometry, scaled to the device, and applies
   `bindings` (labels, values, selected/checked/disabled state, handlers).
2. **`src/m3e/kit.android.tsx`** — the Material 3 primitives the renderer composes from:
   `Host`/theme, buttons, chips, list items, text fields, search input, sheets, snackbars,
   dialogs, progress, cards, tabs, bottom navigation, extended FAB.
3. **`src/screens/*Bindings.ts`** — pure, unit-tested mapping from the screen's state to a
   frame id plus bindings: `favoritesBindings`, `addOfferBindings`, `feedbackBindings`,
   `offersMapBindings`, `searchBindings`, `accountBindings`, `adaptiveFrames`.
4. **`src/m3e/M3e*Screen.android.tsx`** — thin views that add only what a frame cannot draw
   itself: the real Google map (`RNHostView`), address suggestions, text inputs, dialogs and
   platform sheets.

A screen therefore keeps its real behavior (state, handlers, API calls) and delegates only
presentation and layout to the frame.

## Frame groups

| Group | Frames |
|---|---|
| Offers | `of_feed`, `of_map`, `of_search`, `of_batch`, `of_detail`, `of_carousel_zoom`, `of_no_results`, `of_no_position`, `of_guest`, `of_signin_guard`, `of_undo_status` |
| Offers states | `st_reported`, `st_comments`, `of_filters` … |
| My Account | `ac_profile`, `ac_my_offers`, `ac_owned_actions`, `ac_login`, `ac_register`, `ac_auth_validation`, `ac_settings_*` |
| Add Offer | `ad_step_photo`, `ad_add_photo`, `ad_photo_picker`, `ad_step_place`, `ad_step_details`, `ad_add_validation`, `ad_draft_recovery`, `ad_exit_confirm`, `ad_edit`, `ad_created` |
| Suggestions / Reports | `fb_suggest`, `fb_suggest_done`, `fb_report`, `fb_report_confirm`, `fb_report_done` |
| Shell / Favorites / Help / Onboarding | `sh_favorites`, `sh_fav_empty`, `sh_help`, `sh_help_search`, `sh_onboarding` |
| Adaptive | `adp_landscape`, `adp_tablet`, `adp_add_tablet` |

## Rules that decide how frames are bound

- **Chrome stays the app's own.** The native stack header and the native tab bar are not
  redrawn by the frames; a frame's own app bar or footer is hidden where the app provides one
  (`APP.SHELL.001`, `APP.PLATFORM.CHROME.001`).
- **Required but undepicted affordances stay available**, placed after the listed parts they
  belong to: the Help search entry point, the Create action on the adaptive frames, the
  address-suggestion list, the description/tag inputs of Add Offer.
- **Related approved behavior still applies.** Where the design and an approved spec disagree,
  the spec wins — for example the reported status carries no undo action
  (`OFFERS.ACTION.UNDO.001-R12`), even though the frame draws one.
- **Required states keep their own frames.** Loading, empty, error, offline and
  location-unavailable states are not replaced by an adaptive or normal listing frame.
- **Privacy.** No frame renders a raw latitude or longitude.

## Adaptive presentations

- Short landscape viewport → `adp_landscape` (photo as the page, Directions and one More
  disclosure).
- Expanded/tablet viewport (≥ 840 × 600 dp) → `adp_tablet` (bounded column with map and offer
  grid) and `adp_add_tablet` for the Add Offer place step.
- The designed navigation rail is not drawn: navigation is the app's own chrome. Portrait
  steps keep their 412 dp column on wide screens instead of stretching.

Selection thresholds and helpers live in `src/screens/adaptiveFrames.ts`.

## Verifying a frame on the device

1. Start the API, Metro and the app (`scripts/run-reactnative-android.ps1`).
2. Drive the flow with the Maestro MCP or `adb`; read the frame with
   `m3e-<frameId>` testIDs and the designed item ids (`<frame>:i<group>_<item>`).
3. Compare against `design.json`: ids, order, labels, icons, states, actions, snackbars.
4. For a different viewport, use `adb shell wm size 1280x800 && adb shell wm density 160`
   (tablet) or rotate for landscape, then restore `1080x2340` / `420`.

## Regenerating the design set

`m3e-build/build.mjs` assembles `design.json` from `engine.mjs` and the per-view screen
modules. Change a screen module, run the build, and copy the result to
`src/DealsSeeker.ReactNative/src/m3e/design.json`; then follow the spec-first flow for any
behavior the change implies.
