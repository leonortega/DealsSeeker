# DealsSeeker Agent Instructions

## Project Overview
DealsSeeker is a .NET 10 app:
- `DealsSeeker.ReactNative`: Expo/React Native **Android** client (Material 3 Expressive with `@expo/ui` Jetpack Compose primitives).
- `DealsSeeker.Api`: ASP.NET Core 10 Minimal API.
- `DealsSeeker.Shared`: shared contracts/models.

Persistence: Dapper + PostgreSQL (PostGIS geography + pg_trgm/tsvector search indexes; spec `APP.PERSISTENCE.001`). Logging: Serilog. Maps: native Google Maps for display and directions; Photon through the API for address search and reverse geocoding (no provider switches).

## Specs Repository (`specs/`)
Implementation-agnostic, AI-friendly behavioral specs.

### Structure
- `features/<view-slug>/` — atomic behavioral specs, one behavior per file.
- `contracts/json-schema/` — machine-readable data contracts.
- `examples/` — input/output fixtures.
- `bdd/` — Gherkin feature files.
- `templates/` — authoring templates.
- `glossary.md` — shared domain terms.
- `decisions/` — decision tables for ambiguous behavior.
- `traceability/TRACEABILITY.md` — spec ID and mapping rules.

### ID Convention
- Pattern: `<VIEW>.<AREA>.<NNN>` (e.g. `APP.SHELL.001`, `OFFERS.SEARCH.001`).
- 3-digit, zero-padded number.

### Authoring Rules
1. One spec file per atomic behavior.
2. Use stable IDs.
3. Use `shall` for normative requirements.
4. Include positive and edge scenarios.
5. Add data contracts only when data shape is relevant.
6. Do not describe implementation details (frameworks, storage engines, classes). UI libraries, component names and visual tokens belong in "UI/UX Standards" below, never in specs.
7. Coordinate privacy: Add Offer and Offers views must not expose raw `lat`/`lng`.

### Spec File Format (from `specs/templates/FEATURE_SPEC_TEMPLATE.md`)
```
# Spec: `<SPEC_ID>`

## Metadata
- **Title**:
- **Version**: `v1.0`
- **Status**: Draft | Approved
- **Context/View**:
- **Priority**: High | Medium | Low

## Purpose
One-line intent.

## Preconditions
- ...

## Trigger
- ...

## Requirements
- `<SPEC_ID>-R1`: The system shall ...

## Acceptance Criteria (BDD)
```gherkin
Scenario: ...
  Given ...
  When ...
  Then ...
```

## Example Inputs/Outputs
- Example input:
- Expected output:

## Edge Cases
- ...

## Non-Functional Constraints
- ...

## Related Specs
- `RELATED.SPEC.001`
```

### Traceability (when adding a spec)
- Add a row in `specs/traceability/TRACEABILITY.md`: Spec ID → feature file → contract → examples.
- Add bidirectional `Related Specs` entries in dependent specs.
- Add BDD scenario in `specs/bdd/` if needed.
- Add contract in `specs/contracts/json-schema/` and fixtures in `specs/examples/` when data shape is relevant.

### Bounded Contexts (Views)
Application Shell, My Account (auth login/register/profile), Offers (search, smart search, promoted feed, grid cards, image rendering, favorites, reported demotion, detail actions, photos carousel, map, list item/actions, layout, nav-to-add), Add Offer (layout, image, location, description/tags, tag suggestions), Suggestions (submit), Reports (submit, offer prefill).

### Key Cross-Cutting Concerns
Theme, localization, logging, map provider config, navigation mode (pedestrian/car), coordinate privacy, session persistence, smart search (exact + fuzzy + synonyms), promoted/reported offers, photo carousel.

## Implementation Scope
- Changes SHALL target the API (`DealsSeeker.Api`) and React Native (`DealsSeeker.ReactNative`) projects.
- The React Native project is the Android-only client; all client work targets `DealsSeeker.ReactNative`.

## UI/UX Standards (Material 3 Expressive)
Implementation-level rules for `DealsSeeker.ReactNative`. They define *how the UI looks and feels*; the specs still define *what it does*. If a rule here conflicts with an approved spec, the spec wins.

### Approved UI stack (no justification needed)
- Expo (latest SDK) + Expo Router. The bottom navigation is the app's Material 3 footer (Expo UI `NavigationBar` on a rounded-top, shadowed surface) rendered as the tab bar of `expo-router/js-tabs`. TypeScript strict.
- UI components: `@expo/ui/jetpack-compose` (real native Material 3). Every Compose component SHALL be wrapped in `Host`.
- Color: `useMaterialColors` (Material 3 dynamic color, follows the system theme).
- Icons: `@expo/material-symbols`.
- Motion and gestures: Reanimated + Gesture Handler. Use spring animations; never the legacy `Animated` API.
- Supporting: `expo-haptics`, `expo-image`, FlashList, `expo-font`, `react-native-safe-area-context`. Lottie only for sparing micro-interactions.
- Prefer Expo UI drop-in replacements (bottom sheet, date picker, slider, segmented control, picker) over community packages when the API fits.
- The app is Compose-only: React Native Paper is not part of the UI stack. If Expo UI genuinely lacks a component, stop and ask instead of adding a component library.
- Install packages with `npx expo install` so versions match the SDK. Use a development build, not Expo Go.
- Anything outside this list is a new dependency: `ponytail` applies and the PR must say why.

### Design rules
- Follow Material 3 Expressive (expressive shapes, spring motion, dynamic color, clear hierarchy). Reference: m3.material.io.
- The Login view is the first approved reference view of the desired M3E UI/UX: its authored reference design (backdrop, lockup, filled fields, fixed colors — `APP.THEME.001-R21`, `APP.M3E.001-R11`) is the true design for that view in the light appearance, and its designed dark counterpart (deep charcoal, orange primary, dark mint, `APP.THEME.001-R23`) is the true design in the dark appearance. Treat it as the canonical exemplar; the remaining views adopt the same design language frame by frame through their approved frames, not by ad-hoc restyling.
- A single theme module is the source of truth for color roles, type scale, shape scale (corner radii), spacing, elevation and motion durations. Never hardcode colors, spacing, radii, durations or font sizes in screens.
- One custom font through `expo-font`, mapped onto the M3 type scale.
- Minimum touch target 48dp; spacing on a 4dp baseline.
- Support dark mode and dynamic color on every screen.
- Handle edge-to-edge system insets with `react-native-safe-area-context`.
- No hardcoded user-facing strings: everything goes through localization, and layouts SHALL survive longer translations and 200% font scale.
- Coordinate privacy still applies to the UI: never render raw `lat`/`lng` in Add Offer or Offers views.

### Required states
Every screen and async component SHALL define, and be reviewed in:
- Loading (skeleton for content; a Material loading indicator only for short waits).
- Empty (with a useful next action).
- Error (with retry).
- Offline.

### Interaction and feel
- Haptic feedback on toggles, favorites, confirmations and long-press.
- Shared-element or equivalent continuity transitions between list/grid cards and detail.
- Optimistic UI for favorites and other fast, reversible actions.
- `expo-image` with placeholders for offer images and the photo carousel.
- FlashList for grids and long lists; no heavy inline functions or unstable props in list items.
- System back and back gestures SHALL behave predictably on every screen and modal.

### Accessibility and performance
- Every icon and image has an accessibility label; verify with TalkBack.
- Meet color-contrast requirements in light, dark and dynamic color.
- Verify layouts at 200% font scale.
- Check performance on a low-end physical device, not only the emulator.

### UI verification loop (required for any UI change)
1. Build or change the screen.
2. Take a screenshot through Expo MCP.
3. Compare it against the design rules, required states and checklist below, and fix every gap.
4. Report the screen done only after step 3 passes.

Delegate steps 2-3 to a `ui-reviewer` subagent with only the Expo MCP tools enabled, so the main agent's context stays small.

Per-screen checklist:
- Loading, empty, error and offline states covered.
- Dark mode and dynamic color verified.
- No hardcoded colors, spacing, radii, durations or strings.
- Touch targets at least 48dp; font scale 200% holds.
- Motion present where meaningful; haptics on key actions.
- TalkBack labels present.

## MCP Servers
- Enabled: `expo-mcp` (`https://mcp.expo.dev/mcp`) for simulator screenshots, tapping elements, and DevTools; `context7` for current library docs (Reanimated, Expo Router, Expo UI). Check Context7 before using an unfamiliar API.
- **Version rule:** when adding anything versioned (NuGet/npm package, library, component), check Context7 first for the latest version and pin that. Context7 indexes documentation, not registries: if it lists no versions (or only third-party wrappers), verify the latest stable on the official registry (NuGet.org / npm) before pinning, and re-check on upgrades instead of copying a version from an old snippet.
- Optional and disabled by default: Figma MCP, enabled only when working from Figma frames.
- Keep the enabled set small; every server adds tokens to every turn. Prefer per-agent enablement over global.
- Expo MCP local capabilities need the Metro dev server. After any Metro start or stop, reconnect or restart the Expo MCP connection.
- On Windows the local tunnel needs three patches inside `node_modules/expo-mcp@0.2.4`; a fresh `npm install` overwrites them, so reapply: (1) import/`usePowerShell()` from `zx` in `dist/automation/AutomationAndroid.js`; (2) replace the quoted-`zx` `runAdbCommand()` with Node `execFile` and an argument array (absolute adb path, `-s <device>`, `...args`); (3) `.trim()` the `adb devices` state before comparing to `device` in `dist/automation/device.js`. `package.json` also pins `react-dom` `19.3.0` through `overrides` for the Expo UI/Router peer dependency.

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "expo-mcp": { "type": "remote", "url": "https://mcp.expo.dev/mcp", "enabled": true },
    "context7": { "type": "remote", "url": "https://mcp.context7.com/mcp", "enabled": true }
  }
}
```

## Local Device / Emulator Workflow
- **Never start the Android emulator or the Android app yourself.** If a device or app is needed (to run, verify, screenshot, or test), stop and ask the user to start it, then wait for their confirmation. Do not launch an AVD/emulator, do not `am start` the app, and do not run `scripts/run-reactnative-android.ps1` for that purpose on your own initiative.
- Before asking, check whether they are already running, so you only request what is actually missing. Never start a second emulator, API or Metro instance.
  - Emulator: `adb devices` (for example `emulator-5554`).
  - API: check the listen port (`5005` by default).
  - Metro: `http://localhost:8081/status` or the listen port `8081`.
- When something is missing, ask the user to start it (they may use `scripts/run-reactnative-android.ps1`, which starts PostgreSQL when starting the API (`-Target api`), Metro and the app (`-Target app`) and the AVD with the project's expected resolution, host and ports; `scripts/run-expo-go.ps1` does the same for the physical-device flow). Start only the piece that is missing; leave already-running ones alone.
- Re-establish `adb reverse tcp:8081 tcp:8081` and `adb reverse tcp:5005 tcp:5005` after any emulator or adb restart - these mappings are session-local.
- The rendered frame set is `m3e-build/design.json`. After changing a module under `m3e-build/`, run `node m3e-build/build.mjs` and copy the result to `src/DealsSeeker.ReactNative/src/m3e/design.json`; the two files SHALL stay identical.
- Verify a frame on device through its `m3e-<frameId>` testID and the designed item ids (`<frame>:i<group>_<item>`). For a tablet viewport use `adb shell wm size 1280x800 && adb shell wm density 160`, then restore `1080x2340` / `420`.
- After restarting Metro, reconnect Expo MCP (see MCP Servers). Prefer Expo MCP screenshots for UI verification; use `adb` screenshots only as a fallback.

## Skills (Agent Playbook)
The installed skills listed below are part of the DealsSeeker workflow. Load the
relevant skill(s) at the point indicated — they define *how* work is done; the
specs and this file define *what* is done.

| When / trigger | Skill | Applied to DealsSeeker |
|---|---|---|
| Reviewing `ARCHITECTURE.md`, a design doc, or the specs before/around a change | `design-pattern-review` | `--design` to validate the intended design; `--code --scope DealsSeeker.Api` / `--scope DealsSeeker.ReactNative` to find pattern opportunities. Reconcile findings with specs before coding. |
| Writing any production code (API + React Native) | `solid` | Default quality bar: SOLID, professional design, TDD, clean code. |
| Writing new code, reviewing a PR, or cleaning legacy code | `clean-code` | Meaningful names, small single-purpose functions, no needless comments, remove smells. |
| New feature, bug fix, endpoint, component, or refactor | `tdd-workflow` | RED → GREEN → REFACTOR; target 80%+ coverage across unit / integration / E2E; BDD scenarios are the test source of truth. |
| Every implementation task (standing guardrail) | `ponytail` | Laziest solution that works: YAGNI; reuse existing helpers; stdlib/native first; no new dependency for a few lines. Stop at the first rung that holds. The approved UI stack above is pre-approved. |
| Behavior-preserving refactor (allowed by the spec-first rule) | `safe-refactor` | Keep feature work out; move one ownership boundary at a time; preserve public interfaces, failure behavior and ordering; keep intermediate states buildable and re-run the same proof. |
| Before merging (diff review) | `ponytail-review` | One-line findings on the diff: delete/simplify over-engineering; complements correctness review. |
| Periodic / repo-wide complexity cleanup | `ponytail-audit` | One-shot ranked report of what to delete, simplify, or replace; applies nothing. |
| Manual verification of API behavior | `browser` | Open the endpoint, exercise the BDD scenario, check console + network logs where relevant. Hand off for login/2FA/captcha/payment. |
| Any UI change (screen, component, theme) | UI verification loop (this file) | Expo MCP screenshot, review against the checklist, fix, then report done. Use the `ui-reviewer` subagent. |

Not part of this project's workflow: `opencode` (questions about OpenCode itself)
and `report` (filing OpenCode issues) — they concern the harness, not DealsSeeker.

### Precedence when skills overlap
1. This file + the approved specs/BDD — authoritative on *what* and on behavior; win over any skill.
2. "UI/UX Standards" in this file — authoritative on visual and interaction implementation within what the specs allow.
3. `tdd-workflow` / `solid` — the proof (tests first) and the quality bar for code that exists.
4. `clean-code` — readability and smell removal within that code.
5. `ponytail` — limits *how much* code, abstraction, and dependency is added; it does not lower the test/quality bar. Reuse beats reimplementation; minimal beats speculative.
6. `design-pattern-review` / `safe-refactor` — advisory on structure; reconcile with specs before applying.
7. `ponytail-review` / `ponytail-audit` — advisory complexity reports; never override a spec requirement.

If `ponytail` and `solid`/`clean-code` pull in opposite directions, keep the
smallest design that is still testable and satisfies the spec; do not add
abstractions for hypothetical future needs.

## Change Workflow (Spec-First)
- Any change (feature, bug fix, refactor affecting behavior) SHALL be preceded by a spec change.
- Order of work:
  1. Update or add the relevant spec(s) in `specs/` (and traceability/examples/contracts/BDD as needed).
  2. Validate design choices against the architecture using `design-pattern-review` when structure is affected.
  3. Only after the spec change is in place, implement the code change (see Skills for implementation, refactor and review skills).
- No code change is valid without a corresponding spec change having been made first.
- If a change is purely non-behavioral (formatting, comments, internal rename with no observable effect), it is exempt, but must be justified as such. Purely visual changes that stay within an approved spec and the UI/UX Standards (theme tokens, spacing, motion, component swaps) count as non-behavioral, but still require the UI verification loop.

## BDD Flow
- Every change SHALL follow this BDD-driven flow before any code is touched:
  1. **Create or update specs**: Add or modify the relevant spec file(s) in `specs/features/<view-slug>/` and the matching Gherkin scenario(s) in `specs/bdd/` (one behavior per file; stable IDs; `shall` requirements; positive + edge scenarios).
  2. **Validate**: Verify the spec/BDD change is complete and consistent:
     - Spec ID follows `<VIEW>.<AREA>.<NNN>` and is registered in `specs/traceability/TRACEABILITY.md`.
     - Every spec ID has at least one BDD scenario; contracts/examples reference the spec ID.
     - Related specs are linked bidirectionally; contracts and fixtures added when data shape is relevant.
     - No implementation details (frameworks, storage engines, classes, UI libraries); coordinate privacy respected (no raw `lat`/`lng` in Add Offer / Offers views).
     - Positive and edge scenarios present, including the loading, empty, error and offline states for user-visible views.
  3. **Approve**: Set the spec `Status` metadata from `Draft` to `Approved` (and keep BDD scenarios aligned) only after validation passes. No implementation may start while status is `Draft`.
  4. **Implement**: Only after approval, implement the code change in the API / React Native projects per Implementation Scope. Follow `tdd-workflow` (tests first, 80%+ coverage), `solid` + `clean-code` for quality, and `ponytail` for the minimal solution. Follow "UI/UX Standards" for any client UI. Keep any behavior-preserving refactor under `safe-refactor`.
  5. **Review & verify**: Run `ponytail-review` on the diff (and `ponytail-audit` for periodic repo-wide cleanup). Verify the BDD scenarios on device with `test:e2e` (Maestro, capturing screenshots at key steps) and the API where applicable. For UI changes, also run the UI verification loop. Reconcile any structural findings with `design-pattern-review` before merging.
- A change is not complete until its spec is `Approved`, its BDD scenarios reflect the implemented behavior, and the skill-driven review/verification above passes. If behavior changes during implementation, update the spec/BDD and re-validate/re-approve before merging.
- No overthinking: when you need a definition or a decision that the specs do not settle (for example how a designed frame part maps to real data or behavior), ask the user after a reasonable attempt instead of spinning. Once answered, record it: if the definition/decision is not in the BDD, add it to the matching `specs/bdd/` scenario (and to the owning spec's requirements when it is normative).

## E2E Test Rules (Maestro)
- **Group by view, one path per view**: flows that exercise the same view SHALL be grouped into a single walkthrough. Each test is one step in that group's path, following the user's journey through the view's functionality. Do not repeat the same login/setup/navigation prefix in every test of a view.
- **Shared session**: a group signs in once; its flows share that session and each flow resumes from the state the previous one left. Reset only what the next step needs (for example clear active filters), not the whole app state.
- **Happy-path baseline**: the grouped walkthroughs cover the happy path first. Edge states (loading, empty, error, offline, permission denial, large text) get their own steps in the same group path and are added with their approved BDD scenario, not as separate full runs of the view.
- **Fix-and-continue on failure**: when a flow fails, fix that flow (or the app bug it reveals) and re-run **from the failed step onward**. Do not re-run the whole suite from the beginning after each fix. Use Maestro MCP (`list_devices` → `inspect_screen` → `run`) to resume a single flow or a subgroup; run the full suite only as a final gate.
- **No weakened assertions**: fix the selector, fixture, or app behaviour — never relax or delete an assertion just to get a green run.
- **Screenshots**: capture at key steps of each view path and keep them with the run artefacts.

## Conventions
- Implementation-agnostic specs; no framework/storage/class details.
- `shall` for normative requirements.
- Positive + edge scenarios required.
- UI/UX implementation rules live in this file, never in specs.
- Release tags: a Git tag `vX.Y.Z` is the app version. Creating a tag requires setting `expo.version` in `src/DealsSeeker.ReactNative/app.json` to `X.Y.Z` in the tagged commit; Android `versionCode` stays remote-managed by EAS (`cli.appVersionSource: remote`). The Android workflow fails when the app version and the last tag disagree.