# TDD evidence — M3 Expressive Phase 0 + Phase 1 foundation (2026-11-28)

Source plan: `docs/M3_EXPRESSIVE_IMPROVEMENT_PLAN.md`.

## User journeys
- As a DealsSeeker user, I want every screen to use the M3 type scale with one bundled font so the UI is consistent on both platforms.
- As a maintainer, I want one theme module for spacing, shape, type, motion and elevation so screens cannot drift.

## RED → GREEN

| Behaviour | RED command / result | GREEN command / result |
|---|---|---|
| Theme tokens exist on a 4dp baseline with M3 shape, type, spring and tonal-elevation tokens | `npm test -- --runTestsByPath ../../test/unit/dealsseeker.reactnative/themeTokens.test.ts` → `Cannot find module .../src/theme` | same command → `Test Suites: 1 passed, Tests: 5 passed` |
| Every Paper type role uses the bundled font | `npm test -- --runTestsByPath ../../test/unit/dealsseeker.reactnative/theme.test.ts` → `Expected "RobotoFlex", Received "System"` | same command → `Tests: 10 passed` |

## Full verification after GREEN
- `npm run typecheck` → clean (exit 0).
- `npm test` → `Test Suites: 81 passed, 81 total; Tests: 687 passed, 687 total`.

## Visual verification
- Expo MCP local tunnel was **not connected**; `ui-reviewer` correctly stopped with FAIL (1 blocking finding).
- AGENTS.md-permitted adb fallback captured `m3-font-check.png` from `emulator-5554`: the immersive Offers feed renders without crash, with the bundled face in use. This is a smoke check only — full checklist sign-off is pending an Expo MCP reconnect.

## Known gaps
- `useMaterialColors` dynamic color, Expo UI component migration, Expo Router/native tabs, motion/lists/states phases remain (plan phases 2–9).
