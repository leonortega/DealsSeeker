# Plan — M3 Expressive UI/UX improvement (full, phased migration)

**Status:** Executed through Phase 7; Phase 4 closed as documented Expo UI gap. Phase 9 verification partially done (unit/typecheck/device captures); critique/audit re-score and device E2E remain deferred. See the execution log below.
**Date:** 2026-11-27
**Decision (user, 2026-11-27):** Full, phased migration to the stack mandated by the new `AGENTS.md` "UI/UX Standards (Material 3 Expressive)". Not a polish pass.
**Scope:** `src/DealsSeeker.ReactNative` only. API work only if a UX fix needs new behavior.

**Execution log (2026-11-28):**
- **Phase 0 — done.** Specs `APP.TYPOGRAPHY.001` v3.1, `APP.SYMBOL.VOCABULARY.001` v1.2, `OFFERS.ACTIONS.LABELS.001` v1.6 and `APP.POLISH.UX.001` amended with matching BDD; DESIGN.md (typography, icons, elevation) and the RN README (dev build, not Expo Go) updated. D1–D3 decided by the user; D4 resolved in DESIGN.md. D6 (stale `.impeccable/design.json` sidecar) and D7 are pending; traceability rows already existed for all amended specs.
- **Phase 1 — foundation done.** Approved packages installed; `expo-font` (preloading `RobotoFlex.ttf`), `expo-image` and `expo-router` plugins wired in `app.config.js`; `src/theme/` tokens added and mapped into every Paper type role. `npm run typecheck` clean; `npm test` 81 suites / 687 tests. RED→GREEN evidence: `.impeccable/tdd/m3-phase1-foundation.tdd.md`.
- **Expo MCP blocker resolved (2026-11-28):** installed `expo-mcp`, started Metro with `EXPO_UNSTABLE_MCP_SERVER=1`, and applied three Windows fixes in `node_modules/expo-mcp` (documented in `docs/EXPO_MCP_WINDOWS_PATCH.md`). `automation_take_screenshot` through the local tunnel now works; the `ui-reviewer` loop was re-dispatched.
- **Additional fixes from ui-reviewer (2026-11-28):** legacy `Animated` replaced by Reanimated spring tokens; duplicate type scale removed; localized image access labels; 48dp touch targets; offline state with retry panel and content skeleton; brand-mark accessibility label; shortened the favorites filter label. `npm run typecheck` clean; `npm test` 82 suites / 689 tests.
- **Dynamic color — temporarily reverted, then restored:** the first wiring crashed with `Cannot find native module 'ExpoUI'` because the dev client predated the new native dependencies; it was re-enabled after the user rebuilt the dev client (see below).
- **Tokenization (2026-11-28):** spacing/radius literals in `ImmersiveOfferFeed`, `OffersScreen`, `OfferDetailModal` and `OfferCard` replaced by `src/theme` tokens; two tests that asserted magic radii now assert the tokens. FAB overlap and immersive empty/skeleton conflict fixed. `npm test` 82 suites / 689 tests, `npm run typecheck` clean.
- **Third ui-reviewer cycle (2026-11-28):** fixed FAB placement above the tab bar, favorites truncation, immersive loading skeleton, and replaced remaining spacing/radius literals across the reviewed components with `src/theme` tokens. Tests asserting old magic radii now assert tokens. Native rebuild still required for dynamic color / Expo UI / `expo-image`.
- **Dev client rebuilt by the user (2026-11-28):** `useMaterialColors` re-enabled through `src/theme/useDynamicPaperColors.android.ts` and merged into the Paper theme in `App.tsx`. Device capture confirms wallpaper-derived blue roles replaced the authored accents; app runs without native-module errors. `npm run typecheck` clean, `npm test` 82 suites / 689 tests.
- **Phase 2 — done (2026-11-28):** Expo Router entry (`expo-router/entry`), `app/` file routes, `NativeTabs` with Material Symbols for Offers/Suggestions/Account, auth gate, splash, status bar and Back handler in `app/_layout.tsx`, restored Create FAB and Add Offer modal route, guarded route↔context sync. Installed `expo-symbols` (new native dependency required by Android native tabs) and rebuilt the dev client. Device verified: tabs render/switch, account content loads, FAB opens Add Offer, system Back returns to the feed; no render errors. `npm run typecheck` clean, `npm test` 82 suites / 689 tests.
- **expo-image (2026-11-29):** feed background, offer card and detail gallery images now use `expo-image` with `contentFit`; Jest mock added; device capture confirms images render and the loading skeleton shows during initial fetch. `npm test` 82 suites / 689 tests, typecheck clean.
- **FlashList (2026-11-29):** verified via Context7 that FlashList v2 supports `pagingEnabled`/`snapToInterval`; immersive feed `FlatList` → `FlashList` with `FlashListRef`, viewability preserved, Jest mock added; test now asserts `snapToInterval` instead of `getItemLayout`. Device swipe advances to the next offer. `npm test` 82 suites / 689 tests, typecheck clean.
- **Gesture Handler (2026-11-29):** carousel `PanResponder` replaced by `Gesture.Pan()` + `GestureDetector`, with `runOnJS` for React state updates (the pan callbacks run on the UI worklet thread). Jest mock added; device swipe advances the photo and updates the dot indicator without errors. `npm test` 82 suites / 689 tests, typecheck clean.
- **Expo UI pilot (2026-11-29, subsequently reverted):** Account toggle was briefly moved to `@expo/ui` `Switch` but dark-theme contrast and missing accessibility props forced a revert; see the light/dark and Phase 4 entries below.
- **200% font verification (2026-11-29):** captured on `emulator-5554`; font_scale restored to 1.0 afterwards. Native tab label "Sugerencias" truncates at 200% — remaining visual finding. Primary feed labels/controls wrap and stay reachable; the fixed-backdrop overlay text overlaps the FAB area but controls remain tappable.
- **200% label fix (2026-11-29):** added localised short tab labels (`nav.suggestions.short`) used when `PixelRatio.getFontScale() >= 1.5`; typecheck and 689 tests pass. Font scale restored to 1.0 on device.
- **Closeout status (2026-11-29):** device E2E was run but failed because the app/API environment was not aligned (API initially down, device locale ES vs English flow assertions); per user instruction E2E is deferred. `impeccable detect` produced 565 findings, almost all from generated `coverage/lcov-report/*.html` rather than app source — not actionable. Expo MCP automation remains unavailable; adb captures were the fallback.
- **Light/dark verified (2026-11-29):** account theme radios captured in both appearances after signing in; contrast holds in light and dark. The `@expo/ui` Switch pilot was reverted because its `label` renders dark-on-dark in the dark theme and it offers no `accessibilityLabel` prop — documented Expo UI gap, so Paper remains the fallback per AGENTS. Theme restored to system after capture.
- **Phase 4 — closed as documented gap (2026-11-29, reviewed again same day):** Expo UI universal `Switch` and `Button` lack direct `accessibilityLabel`/role/state props, and Switch's internal label fails dark-theme contrast. Review confirmed a modifier-based path exists (`semantics`, `toggleable`, SwiftUI `accessibilityLabel`) but needs platform splits and duplicated theming/a11y wiring; Paper stays the AGENTS-approved, lower-complexity fallback. `docs/EXPO_UI_GAPS.md` lists components that already fit (`Icon`, `TextInput`, Slider/SegmentedControl drop-ins). No migrated components remain after reverting the pilot.
- **Closeout re-score (2026-11-29):** regenerated `.impeccable/design.json` from the M3 replacement; `impeccable context` now reports M3 roles, no Trail Map palette. Native critique re-score: 29/40 (Good), saved to `.impeccable/critique/2026-11-29T05-36-38Z__reactnative-src-screens-offersscreen-tsx-887c58d9.md`. Native audit: 15/20 (Good), saved to `.impeccable/audit/2026-11-29T05-37-13Z__project.md`.
- **Critique P1 fixed (2026-11-29):** immersive accelerator overlay reserves rail clearance at font scale ≥ 1.5 (`railClearance = platformTouchFloor * 4`), so the primary rail button no longer covers the overlay text. Device capture at font_scale 2.0 confirms no overlap; font scale restored to 1.0. The "Save these filters" button label itself still ellipsises at 200% — minor, no overlap. Typecheck clean, 689 tests pass.
- **E2E (2026-11-30, environment-blocked):** Maestro MCP is available again. Diagnosis showed the original failures were stale flow selectors, not app regressions; fixed login submit (`tapOn: "Login"`), `Create User` casing + `index: 1`, description field via `scrollUntilVisible` + `id: add-description-input`, and a retry-based dev-server preamble. E2E also exposed and fixed a real Phase 2 regression: `showRegister()` changed `authScreen` but the router stayed on `/login`; `AuthGate` now mirrors `authScreen` to the route. Best run: all 3 auth flows passed; later runs were flaky on "Sign in" after the dev-client picker and on the shared suite's Add Offer step, and one run lost the emulator from adb entirely (reconnected). This is test-environment instability (dev-server picker, adb/emulator), not a confirmed app regression; device captures and 689 unit tests remain green. E2E is left documented as blocked rather than forcing green by weakening assertions.
- **New comprehensive M3 E2E coverage (2026-11-30):** added seven shared-session flows under `test/e2e/device/flows/` (`m3-native-tabs`, `m3-mode-search`, `m3-offer-actions`, `m3-photo-carousel`, `m3-create-back`, `m3-help-dismiss`, `m3-coordinate-privacy`) and registered them in `run.cjs` (27 flows total). They map to native-shell, mode-switch/search/empty, detail/favorite/comments, carousel, Back/draft-discard, help dismissal and coordinate-privacy specs, and capture screenshots at key steps. Each follows the shared-session convention (starts at the `- assertVisible: "Feed"` marker), so the runner's robust login preamble applies. All seven parse as valid Maestro two-document YAML. Execution: the three isolated auth flows pass; the shared suite still fails entering the Add Offer Details step (`add-description-input`), which is a stepped-form navigation selector issue in the pre-existing `add-offer-submit` flow that runs first, not in the new M3 flows.
- **E2E rules adopted and applied (2026-11-30):** added an "E2E Test Rules (Maestro)" section to `AGENTS.md`; consolidated the 24 duplicated shared flows into three per-view walkthrough paths (`flows/offers-view.yaml`, `flows/add-offer-view.yaml`, `flows/shell-views.yaml`) registered in `run.cjs`. One sign-in per suite, no repeated setup inside a group, happy path first with edge states as later steps, screenshots at key steps. Old single-behaviour flows remain as debugging fixtures. `README.md` documents fix-and-continue: re-run only the failed group, never the whole suite per fix.
- **E2E final gate (2026-11-30): PASS** — 3 isolated auth flows + 3 per-view group paths (6 flows) in 8m 15s. Fix-and-continue was used per group; each group reached PASS before the full gate. E2E also found and fixed a real regression: Back while a sheet was open fell through to the router and exited the app; `NativeBottomSheet` now owns system Back while visible (unit test updated). Add Offer submission cannot complete in the emulator (no photo), so the group asserts the required-photo validation on the Photo step instead of a fake success. Reports submit was removed from the Shell group because that view is reached from Offers, not Account.
- **Final fixes (2026-11-30):** contrast math now accepts 8-digit `#RRGGBBAA` strings from `useMaterialColors` (previously fell back to mid-gray, so dynamic colors could not be audited); unit test added — 690 tests pass, typecheck clean. Critique re-scored to 30/40 (Good, 0 P1) and persisted to `.impeccable/critique/2026-11-30T19-27-32Z__reactnative-src-screens-offersscreen-tsx-887c58d9.md`.
- **Remaining:** TalkBack spoken sign-off (manual), dynamic-wallpaper contrast capture on hardware, and the two P2 findings (HelpSheet backdrop dismissal, Expo UI API gap).
**Precedence:** `AGENTS.md` + approved specs/BDD decide *what*; the UI/UX Standards decide *how*. Where a UI/UX Standard conflicts with an approved spec, **the spec wins** (`AGENTS.md`, "UI/UX Standards", first paragraph) and the spec must be amended before the standard is applied. **User decision 2026-11-27:** for D1 (custom font), D2 (Material Symbols rail glyphs) and D3 (Material Symbols on **all** platforms, iOS included) the new AGENTS.md definitions govern instead — the specs are amended to match them; spec-first still applies to those amendments. All other conflicts keep the normal spec-wins rule.

---

## 1. What changed

`AGENTS.md` was modified (uncommitted) after commit `ed460cb` "complete Material 3 replacement with React Native Paper". The new rules make the just-finished Paper implementation an **interim** state:

| New AGENTS.md rule | Current implementation | Gap |
|---|---|---|
| Expo Router + native tabs | Custom `@react-navigation` JS navigator with a Paper `BottomNavigation.Bar` (`src/navigation/AppNavigator.tsx:128-163`) | Structural |
| `@expo/ui/jetpack-compose`; every Compose component in `Host` | `react-native-paper` imported in 29 files | Structural |
| `useMaterialColors` dynamic color, follows system theme | Manual `themeMode` + `useColorScheme()`; 3 hand-authored worlds × 2 appearances in `src/utils/theme.ts`; zero dynamic-color usage | Medium |
| `@expo/material-symbols` | `@expo/vector-icons` (Ionicons + MaterialCommunityIcons) in `src/components/PlatformTabIcon.tsx`, plus 22 Paper icon props, 6 hand-drawn SVG rail glyphs, 9 emoji avatars | User decision: Material Symbols everywhere — see D2/D3 |
| One custom font via `expo-font` mapped onto M3 roles | No `expo-font`, no font assets, no `fontFamily`; Paper `Text` variants only | User decision: adopt the custom font; spec amendment required — see D1 |
| Spring motion, **never legacy `Animated`** | Legacy `Animated` for photo zoom/pan in `src/components/OfferDetailModal.tsx:4,97-150,242`; Reanimated installed but unused in `src/` | Direct violation |
| Supporting: `expo-image`, FlashList, `expo-haptics`, safe-area | No `expo-image`, no FlashList; FlatList ×5, SectionList ×1, ScrollView ×6; `expo-haptics` present (12 call sites); safe-area present | Medium |
| Prefer Expo UI drop-ins (bottom sheet, picker, segmented control, slider) | `@gorhom/bottom-sheet` in `src/components/NativeBottomSheet.tsx`, used by 6 components | Medium |
| Single theme module for color/type/shape/spacing/elevation/motion | `src/utils/theme.ts` has colors + type only; radii (63), padding (146), margin (35) inline; `utils/motion.ts` holds booleans only | Medium |
| 48dp touch floor; 4dp spacing baseline | 48dp already specified (`APP.ACCESSIBILITY.UX.001-R1`) and measured on device; spacing not tokenized | Mostly met |
| Loading skeleton / empty / error+retry / offline on every screen | Behavior already specified across `OFFERS.EMPTY.001`, `APP.RESILIENCE.UX.001`, `APP.API.CONNECTIVITY.001`, etc.; presentation not uniform (no skeletons) | Audit + visual work |
| Haptics on toggles, favorites, confirmations, long-press | `APP.HAPTICS.001` covers favorites/votes/submissions; long-press not specified | Small spec gap |
| Shared-element/continuity transitions; optimistic favorites | Neither implemented nor specified | **New behavior — spec required** |
| Expo MCP screenshot verification loop via `ui-reviewer` subagent | Global read-only `ui-reviewer` subagent now configured (see D5) | Resolved |

### Evidence baseline already on hand
- `.impeccable/device-perfect/REPORT.md`: 48dp targets and labelled controls at 100%/200% font, landscape and 720dp width; 102 measured contrast pairs with 0 failures; TalkBack **not** enabled (uiautomator used as proxy).
- `docs/RNP_CONTEXT7.md`: verified Paper API reference — becomes a historical reference after the migration.
- Last recorded quality: critique 28/40, audit 15/20 (`.impeccable/critique|audit/2026-11-26-plan-closeout.md`); unit coverage ≈86% statements, ~77% branches, 80 test files / ~602 tests, 20 Maestro flows.

---

## 2. Decisions required before any implementation

These are **spec/design reconciliation gates**, not implementation choices. Resolve each, then amend the authoritative document, then code.

| ID | Conflict | Recommendation | Gate |
|---|---|---|---|
| **D1** | AGENTS: "One custom font through `expo-font`, mapped onto the M3 type scale" vs `APP.TYPOGRAPHY.001` v3.0 R1/R2 and `DESIGN.md`: M3 default typeface only, **no second family** (Roboto Serif explicitly banned). | **User decision 2026-11-27:** adopt the AGENTS.md definition. Bundle **one custom font** through `expo-font` and map it onto the M3 type scale for every role. The spec and DESIGN.md are amended to allow exactly one bundled family — still no second family and no serif landmark exception. | Amend `APP.TYPOGRAPHY.001` → v3.1 + BDD; update `DESIGN.md` typography section. |
| **D2** | AGENTS: icons `@expo/material-symbols` vs `APP.SYMBOL.VOCABULARY.001` R7, which explicitly **exempts** the hand-drawn offer-rail glyphs, and `OFFERS.ACTIONS.LABELS.001` which defines them. | **User decision 2026-11-27:** adopt the AGENTS.md definition. The offer action rail uses Material Symbols; the hand-drawn SVG glyph exception is retired. Replace `ImmersiveActionGlyphs.tsx` with verified Material Symbols subpath imports; keep every `testID`, accessibility name/role/state and touch floor unchanged. | Amend `APP.SYMBOL.VOCABULARY.001` → v1.2 (retire R7) and `OFFERS.ACTIONS.LABELS.001`; update `DESIGN.md` icon section. |
| **D3** | AGENTS mandates `@expo/material-symbols` everywhere vs `APP.SYMBOL.VOCABULARY.001` R1/R2 requiring SF-style symbols on iOS. | **User decision 2026-11-27:** one Material Symbols vocabulary on **all platforms**, iOS included — maximum M3 Expressive consistency. Remove the Ionicons/SF-style map in `PlatformTabIcon.tsx`; use `@expo/material-symbols` for every control glyph. | Amend `APP.SYMBOL.VOCABULARY.001` → v1.2 with D2 (retire R1/R2 platform split, R6 and R7); update `DESIGN.md` icon section. |
| **D4** | `DESIGN.md` says Paper `Surface` supplies tonal elevation; AGENTS makes Paper a fallback only. | Update `DESIGN.md` component/elevation sections: Expo UI (`Host`) is primary; Paper allowed only with a documented API gap. Bottom sheet uses the Expo UI `@gorhom`-compatible drop-in, so that gap is closed. | Design-doc change only (non-behavioral). |
| **D5** | AGENTS requires the UI verification loop to be delegated to a `ui-reviewer` subagent with only Expo MCP tools. | **Resolved 2026-11-27:** global subagent at `~/.config/opencode/agents/ui-reviewer.md` — V2 `permissions`, read/glob/grep + Expo MCP tools only; no edit, shell or subagents. | Done. |
| **D6** | `.impeccable/design.json` is dated 2026-11-19 and still carries retired Trail Map colors, while `DESIGN.md` was replaced on 2026-11-27. `impeccable context` therefore reports stale colors. | Regenerate the design sidecar (`impeccable document` or `doctor`) **before** any critique/audit gate. | Phase 0. |
| **D7** | `README.md:49-69` still documents an Expo Go workflow. | Replace with the development-build workflow required by AGENTS. | Phase 0. |

---

## 3. Spec and BDD work (before code)

New IDs follow `<VIEW>.<AREA>.<NNN>` and, per AGENTS, contain **no implementation detail** (no "Expo Router", "Paper", "Compose" in specs). Component-library swaps that change no observable behavior are exempt from spec-first (AGENTS "Change Workflow"), but still require the UI verification loop.

| Spec | Action | New observable behavior requiring BDD |
|---|---|---|
| `APP.TYPOGRAPHY.001` | v3.0 → v3.1 (D1, decided) | One bundled custom font via `expo-font` renders as the single family on all M3 roles in both platforms/themes; scale and 200% reading-size behavior unchanged. |
| `APP.SYMBOL.VOCABULARY.001` | v1.1 → v1.2 (D2 + D3, decided) | One Material Symbols vocabulary on **all platforms**, including iOS, for chrome, rails and content glyphs; no Ionicons/SF-style map, no custom SVG glyph set. Amends R1/R2/R6/R7 with a BDD scenario asserting the same names on both platforms. |
| `OFFERS.ACTIONS.LABELS.001` | amend (D2) | Rail action identity/name preserved while glyph source changes. |
| `OFFERS.DETAIL.TRANSITION.001` | **new, Approved before code** | Card → detail uses a shared-element/equivalent continuity transition; reduced motion resolves to an immediate/crossfade change; focus and Back still land predictably. |
| `OFFERS.FAVORITES.001` | amend | Favorite state updates optimistically and rolls back with an announced correction if the request fails. |
| `APP.HAPTICS.001` | amend if audit confirms gap | One brief haptic on long-press/opening a context action, in addition to existing success feedback; none on failure. |
| `APP.SHELL.004` / `APP.SHELL.001` | add BDD scenario | Navigation-equivalence proof after the router migration: Back, deep link (`dealsseeker://`), destination focus and sheet Back ownership unchanged. |
| `APP.MOTION.EXPRESSIVE.001` | **new** (or fold into `APP.POLISH.UX.001`) | Spring motion is the default for state/layout changes; system Remove animations still removes function-free motion. |

**Already specified — do not duplicate:** 48dp targets (`APP.ACCESSIBILITY.UX.001-R1`), 200% text (`APP.ADAPTIVE.UX.002`, `APP.TYPOGRAPHY.001-R5/R6`), dynamic color permission (`DESIGN.md`, "seed variants"), contrast (`APP.THEME.001`, `APP.ACCESSIBILITY.UX.002-R10`), loading/empty/error/offline recovery (`APP.RESILIENCE.UX.001`, `OFFERS.EMPTY.001`, `APP.API.CONNECTIVITY.001`), success haptics (`APP.HAPTICS.001`), scroll-position preservation (`APP.LIST.VIRTUALIZATION.001`), coordinate privacy (all Add Offer / Offers specs).

### Traceability rows to add before implementation

| Spec ID | Feature file | Contract | Examples |
|---|---|---|---|
| `OFFERS.DETAIL.TRANSITION.001` | `bdd/offers-detail-transition.feature` | N/A | `examples/offers-view/offers-detail-transition.render.json` |
| `APP.MOTION.EXPRESSIVE.001` | `bdd/app-motion-expressive.feature` | N/A | TBD |
| `APP.TYPOGRAPHY.001` (v3.1) | `bdd/app-typography.feature` | N/A | `examples/application-shell/app-typography.roles.json` |
| `APP.SYMBOL.VOCABULARY.001` (v1.2) | `bdd/app-symbol-vocabulary.feature` | N/A | N/A |

Add bidirectional `Related Specs`: `OFFERS.DETAIL.TRANSITION.001` ↔ `OFFERS.GRID.CARDS.001` / `OFFERS.FEED.IMMERSIVE.001` / `APP.ACCESSIBILITY.UX.003`; `APP.MOTION.EXPRESSIVE.001` ↔ `APP.POLISH.UX.001`; `APP.TYPOGRAPHY.001` ↔ `APP.BRAND.001`; `APP.SYMBOL.VOCABULARY.001` ↔ `OFFERS.ACTIONS.LABELS.001`.

---

## 4. Target architecture

```
App.tsx
  └─ GestureHandlerRootView
     └─ SafeAreaProvider
        └─ ExpoRouter <Stack>            ← native stack headers, native tabs layout
           └─ <Host seedColor=… colorScheme=…>   ← per screen / per subtree
              └─ @expo/ui components     ← real Material 3 / Jetpack Compose
                 └─ <RNHostView>/View    ← RN islands: native map, FlashList, expo-image
```

- **`src/theme/`** becomes the single source of truth: color roles from `useMaterialColors()` (wallpaper-derived with static seed fallback), M3 type roles, shape scale, 4dp spacing baseline, tonal elevation, spring presets. `src/utils/theme.ts` keeps only the contrast helpers during the transition and is deleted once all consumers move.
- **Immersive surfaces** keep their composition and behavior, but their fixed backdrop/authored ink constants (`theme.ts:185-191`) are replaced with tonal `surfaceContainer` roles + matching `onSurface` roles, per `DESIGN.md` ("no fixed immersive backdrop").
- **React Native islands** remain where native Compose equivalents do not exist (`react-native-maps`, FlashList grids, `expo-image` carousels). Every Compose component is wrapped in `Host`; every RN island inside a Compose tree uses `RNHostView` or a fresh `Host`.

### Component mapping (verify each against Expo UI docs before use)

| Current | Target | Note |
|---|---|---|
| Paper `Appbar.Header/Content/Action` | Expo Router native Stack headers / Compose app bar | Confirm available component; Paper allowed only if API gap documented |
| Paper `BottomNavigation.Bar`, `AppFooterBar` | `NativeTabs` (`expo-router/native-tabs`) + Compose `NavigationBar` at compact width; rail/drawer at expanded | Preserve 3 destinations, labels, 48dp, `testID`s |
| Paper `Button`, `IconButton`, `FAB`, `TouchableRipple` | Compose `Button`, `IconButton`, `FloatingActionButton` | `Host matchContents` for inline controls |
| Paper `Card`, `Surface`, `Divider`, `Badge`, `Chip` | Compose `Card`, `Surface`, `Divider`, `Badge`, `Chip` | Tonal elevation, M3 shape tokens |
| Paper `Text`, `TextInput`, `HelperText` | Compose `Text` / universal `TextInput` | M3 type roles from theme module |
| Paper `Dialog`, `Portal`, `Snackbar` | `AlertDialog` / `BasicAlertDialog`, single status surface pattern | Keep one status surface at a time |
| `@gorhom/bottom-sheet` (`NativeBottomSheet.tsx`) | Expo UI drop-in `BottomSheet` (API-compatible) | Keep snap points, scrim-tap dismissal, focus return |
| Paper `RadioButton`, `Checkbox`, `Switch` | Compose selection controls / universal `Switch` | Keep group labels and accessibility states (`APP.ACCESSIBILITY.UX.002-R14`) |
| Paper `Searchbar` | Compose `DockedSearchBar` / `SearchBar` | Keep search behavior and recents specs |
| Paper `ProgressBar`, `ActivityIndicator` | Compose progress indicators, `LoadingIndicator` | Skeletons for content waits |
| `@expo/vector-icons` + SVG rail glyphs | `@expo/material-symbols` subpath imports everywhere | D2/D3 decided: Material Symbols win on both platforms; no Ionicons/SF-style map |
| FlatList / SectionList | FlashList | Preserve `testID`s, key extraction, scroll restoration |
| RN `Image` (where present) | `expo-image` + placeholder | Keep accessibility labels |
| Legacy `Animated` in `OfferDetailModal.tsx` | Reanimated `useSharedValue` + `withSpring` + `useAnimatedStyle` | Remove `Animated` import entirely |
| Hand-built immersive pan responder | Gesture Handler `Gesture.Pan()` | Keep photo carousel behavior |

---

## 5. Execution phases

Each cycle: **spec + BDD → validate → Approve → RED test → implement → GREEN → REFACTOR → Expo MCP capture → `ponytail-review` on that cycle's diff.** UI changes additionally run the per-screen UI verification loop (§6).

### Phase 0 — Reconcile and prepare (no app behavior)
- Resolve D4 and D6–D7 (D1/D2/D3 decided: AGENTS custom font and Material Symbols everywhere win; D5 done): amend `APP.TYPOGRAPHY.001`, `APP.SYMBOL.VOCABULARY.001` (R1/R2/R6/R7), `OFFERS.ACTIONS.LABELS.001`, DESIGN.md and README.md; regenerate `.impeccable/design.json` (D6).
- Check device/emulator, API and Metro before starting anything (`adb devices`, port 5005, `http://localhost:8081/status`); do not start a second instance.
- Baseline: Expo MCP screenshots + critique/audit snapshots of Offers, Add Offer, Account, both appearances, 200% text.
- **Exit:** all decisions documented; `impeccable context` reports M3 roles, not Trail Map colors; baseline artifacts recorded.

### Phase 1 — Dependencies and theme foundation
- `npx expo install @expo/ui @expo/material-symbols expo-font expo-image expo-router @shopify/flash-list` (all pre-approved by AGENTS; no new-dependency justification needed).
- Add `expo-router` config plugin; register the bundled custom font with `expo-font` as the single family for all M3 role tokens; add `app.json` splash/status-bar theming that follows appearance (already partly present).
- Build `src/theme/` tokens: color (`useMaterialColors`), type, shape, spacing, elevation, spring motion. Keep `PaperProvider` temporarily.
- **Exit:** `npm run typecheck`, theme unit tests, Expo MCP capture showing roles change with system appearance/dynamic color; zero hardcoded style literals in new code.

### Phase 2 — Shell and navigation (highest risk)
- File-based routes under `app/`; `NativeTabs` for the three destinations; native stack headers for overlays; migrate auth gating and splash from `App.tsx`.
- Preserve deep link `dealsseeker://`, Back/predictive Back, sheet Back ownership, destination focus and FAB placement.
- **Spec gate:** navigation-equivalence BDD from §3; remove `@react-navigation/*` only after E2E parity.
- **Exit:** all 20 Maestro flows pass; no `AppNavigator.tsx`/`AppFooterBar.tsx`/`PlatformTabIcon.tsx` left; Expo MCP captures of all three tabs in light/dark.

### Phase 3 — Icons and typography (D1/D2/D3 decided: AGENTS definitions govern)
- Replace `PlatformTabIcon` glyph maps (Ionicons/iOS and MaterialCommunityIcons/Android) and the 22 Paper icon props with `@expo/material-symbols` subpath imports on **both** platforms; replace `ImmersiveActionGlyphs.tsx` SVG rail glyphs with Material Symbols too.
- Apply the bundled custom font through a single `typography.ts` mapped onto the M3 roles; delete `materialTypeScale` from `theme.ts`.
- **Exit:** zero `@expo/vector-icons` (no Ionicons/SF-style map), zero custom SVG control glyphs, one verified Material Symbols name per meaning across both platforms, `fontFamily` defined only in the theme module (no literals in screens); a11y names unchanged (assert in tests).

### Phase 4 — Component migration, surface by surface
Order by reuse: **4a** shell chrome/status → **4b** Offers (feed, cards, detail, comments, report) → **4c** Add Offer → **4d** Account/Login/Register/Suggestions/Favorites → **4e** sheets, dialogs, immersive overlay. Use the mapping table in §4; keep Paper only where Expo UI lacks an API, with a PR note per gap.
- **Exit:** zero `react-native-paper` imports (or a documented, approved exception list); remove `@gorhom/bottom-sheet` and `react-native-paper/babel`; Expo MCP capture of every screen.

### Phase 5 — Motion and interaction feel
- Delete legacy `Animated` from `OfferDetailModal.tsx`; Reanimated spring for zoom/pan and modal transitions; Gesture Handler pan for the carousel.
- Add `OFFERS.DETAIL.TRANSITION.001` continuity transition; keep Reduce Motion behavior intact.
- Optimistic favorites with rollback; long-press haptic if the spec amendment approves it; verify all 12 existing haptic call sites.
- **Exit:** zero `Animated` imports; transition capture at 1.0 and reduced motion; favorite failure rollback test green.

### Phase 6 — Lists, images, performance
- FlashList for Offers sections, Favorites, Account offers, immersive feed; `expo-image` with placeholders for cards and carousel; memoize row components and unstable props (only `OfferCard` is memoized today).
- Keep `APP.LIST.VIRTUALIZATION.001` scroll-position behavior and the four-photo cap (`ADD.OFFER.IMAGE.SIZE.001`).
- **Exit:** 100+ seeded offers scroll smoothly on a low-end device; no inline heavy render props; `npm run test:perf` evidence.

### Phase 7 — Required states audit
- Per-screen matrix: loading (skeleton), empty (next action), error (retry), offline. Reuse `OffersStatePanel` patterns; add skeletons where a spinner is used for content waits.
- **Exit:** every screen/component passes the matrix in light/dark and offline; no new spec needed unless a state is genuinely missing from the approved specs.

### Phase 8 — Accessibility and quality gate
- 48dp targets, 8dp separation, 200% font, TalkBack on device, contrast for all three seeds in both appearances plus dynamic color, low-end physical device pass.
- **Exit:** TalkBack sign-off recorded (the earlier device pass used uiautomator only); zero clipped labels at 200%; measured contrast evidence refreshed after the theme swap.

### Phase 9 — Closeout
- Re-run `impeccable critique` + `audit`; target **≥34/40** and **≥15/20** with no P0/P1 open.
- `ponytail-review` on the full diff; `design-pattern-review --code --scope src/DealsSeeker.ReactNative` reconciled with specs.
- `npm test`, `npm run typecheck`, `npm run test:arch`, `npm run test:e2e`, Expo MCP captures (both appearances × phone/landscape/tablet × 100%/150%/200%).
- Update this document's status and record RED→GREEN commit pairs.

---

## 6. Verification loop (per screen, every UI change)

1. Build/change the screen.
2. Screenshot through Expo MCP via the `ui-reviewer` subagent (Expo MCP tools only). After any Metro restart, reconnect Expo MCP.
3. Compare against the checklist; fix every gap; re-capture.
4. Only then report the screen done.

**Checklist:** loading/empty/error/offline covered · dark + dynamic color verified · no hardcoded colors/spacing/radii/durations/strings · ≥48dp targets, 200% font holds · meaningful spring motion and haptics on key actions · TalkBack labels present · raw `lat`/`lng` never rendered in Add Offer or Offers.

---

## 7. Guardrails

- **Spec-first** for the behavior items in §3; Draft never gates implementation. Component swaps/tone changes that are purely visual are exempt but still need the UI verification loop.
- Preserve product truth: copy semantics, privacy (no raw coordinates), auth/guest rules, undo, recents, draft recovery, contextual help, keyboard/IME avoidance, focus return, single status surface, single sheet modality.
- **No new dependency** outside the pre-approved stack without a `ponytail` note in the PR.
- Do not "fix" behavior that an approved spec pins as by-design; amend the spec first.
- Keep the phone-first composition; no wide desktop reflow.
- Update `docs/RNP_CONTEXT7.md` into an Expo UI reference as Paper is removed; do not delete it mid-migration.

## 8. Risk register

| Risk | Mitigation |
|---|---|
| Native tabs/router change Back or deep-link behavior | BDD equivalence scenario first; full 20-flow Maestro run before removing React Navigation |
| Compose `Host` islands break `testID`/a11y queries | Assert names/roles/states in unit tests; `automation_find_view` on device after each migration step |
| Expo UI lacks a needed component (e.g. custom immersive overlay, map) | Check docs first; keep an RN island via `RNHostView`; document the gap in the PR (AGENTS fallback rule) |
| Gesture conflict between bottom sheet, carousel and predictive Back | Keep one sheet modality; test Back ownership per screen; Reduce Motion path re-verified |
| Test mocks (`jest.setup.js` mocks maps + `@gorhom`) become stale | Replace mocks in the same cycle as the component swap; keep testIDs stable |
| Theme swap reintroduces raw hex or breaks contrast | Single theme module; `auditPaletteContrast` re-run for all 6 seed/appearance sets; zero-hex lint/grep gate |
| Scope creep into redesign | Refinement of an approved M3 replacement only; no second accent, typeface, icon vocabulary, shadow vocabulary or shape language (one bundled custom family, one Material Symbols set) |

## 9. Suggested first cycle

Start with **Phase 0 + Phase 1**: resolve D4 and D6–D7 (D1/D2/D3 decided, D5 done), amend the typography/symbol specs, regenerate the design sidecar, install the approved packages, and stand up `src/theme/`. It is the smallest step that unblocks every later phase and gives a visible dynamic-color/type proof on device before the risky navigation rewrite. Do not start Phase 2 until the navigation-equivalence BDD scenario is Approved.
