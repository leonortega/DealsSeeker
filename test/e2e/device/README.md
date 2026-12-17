# Device E2E suite (Maestro)

This suite replaces the web-only Playwright suite as the automated E2E path for the mobile-only client. It drives the real Android app through Maestro flows and uses the same accessibility labels verified on the emulator.

## Prerequisites

1. Java 17+ via `JAVA_HOME`, and the Maestro CLI installed (Windows: extract `maestro.zip` from the GitHub releases to `%LOCALAPPDATA%\DealsSeeker\Maestro`). The runner prepends both `bin` folders to `PATH` itself.
2. Start the API on `http://localhost:5005` — the runner registers a fresh user per flow **and seeds one offer** for `offers-*` / `ux-*` flows so the feed is not empty.
3. Start Metro on port `8081` and have the app installed on a connected device or emulator (package `com.anonymous.dealsseekerreactnative`). The flows tolerate the Expo dev-server picker and developer menu on first launch.
4. Set `DEVICE_SERIAL` if more than one device is connected (default `emulator-5554`). The runner pins this device with `--udid` so Maestro cannot pick a stale emulator. The three auth flows clear app data; the view groups share one sign-in.

## Run

```powershell
# in src/DealsSeeker.ReactNative
npm run test:e2e:device
```

The runner registers one user and seeds one offer via the API, pins the emulator location and device, then runs **one Maestro invocation** with:
- the 3 auth flows, each self-contained with `launchApp: clearState: true` (they need logged-out state);
- a generated parent `suite.yaml` that logs in **once** and runs three per-view group paths as subflows.

## Grouping rules (see AGENTS.md)

Flows are grouped **by view**, not by individual behaviour. Each group is one continuous walkthrough: every step is a stage of the user's journey through that view, and setup is not repeated inside the group. The three groups are:
- `flows/offers-view.yaml` — discover, carousel, comments, vote, favourite, search, no-results recovery, help.
- `flows/add-offer-view.yaml` — open, abandon a draft, reopen, complete submission.
- `flows/shell-views.yaml` — native tabs, suggestions submit, account settings, reports submit, landscape.

The older single-behaviour files under `flows/` are kept as **step fixtures for focused debugging**; they are not part of the default suite. `E2E_FLOWS=...` still runs a subset for debugging.

## Fix-and-continue

When a group fails, fix that group's selector or the app bug, then re-run **only that group** with Maestro MCP (`list_devices` → `inspect_screen` → `run`) or `E2E_FLOWS=group.yaml npm run test:e2e`. Do not restart the whole suite after each fix; run the full suite only as the final gate. Never weaken an assertion to get green.

## Flows and web-test parity

| Behavior | Device flow |
|---|---|
| Add Offer modal + discard on Back (`APP.SHELL.003`) | `flows/app-shell-modal-back.yaml` |
| register from UI | `flows/auth-register.yaml` |
| login and logout | `flows/auth-login-logout.yaml` |
| invalid credentials | `flows/auth-invalid.yaml` |
| smart search | `flows/offers-search.yaml` |
| favorite an offer | `flows/offers-favorite.yaml` |
| publish a comment | `flows/offers-comment.yaml` |
| Feed/Map mode control | `flows/ux-mode-switch.yaml` |
| presentation persists | `flows/ux-persistence.yaml` |
| query survives mode switch | `flows/ux-query-persistence.yaml` |
| no results / clear filters | `flows/ux-no-results.yaml` |
| failed search + Retry | **gap** — Maestro cannot intercept HTTP; kept in the web suite until a device-side fault injection exists |
| phone landscape | `flows/ux-landscape.yaml` |
| help opens/closes | `flows/ux-help.yaml` |
| single Create FAB | `flows/ux-create-fab.yaml` |

## Known gaps

- **Coverage now includes**: auth, Offers search/favorites/vote/report-prefill, mode switch, query persistence, no-results, help, FAB, landscape, modal back/discard, suggestions submit, reports submit, account settings (theme/nav/avatar).
- **Tracked gaps**: `offers-comment.yaml` (comment modal not opening reliably in the emulator) and `add-offer-submit.yaml` (the app requires a photo + confirmed location, which the emulator image picker cannot supply). Offer-report prefill was verified manually through the device accessibility tools when Maestro's driver became stuck.
- Network fault injection for the failed-search test needs either an API test flag or a proxy; until then that single scenario stays on the web suite.
- Landscape is covered by `setOrientation: LANDSCAPE_LEFT`, which also restores portrait.
- TalkBack/VoiceOver remain manual checks.
- Flows were written against the accessibility labels observed on the Android emulator; the offers search input carries an `accessibilityLabel` so Maestro can target it by text.
- `E2E_FLOWS=flow1.yaml,flow2.yaml` runs a subset; `DEVICE_SERIAL` selects the device.

The two remaining scenarios are tracked coverage gaps, not a release block. The web Playwright suite was removed with the web client; `npm run test:e2e` now runs this device suite.
