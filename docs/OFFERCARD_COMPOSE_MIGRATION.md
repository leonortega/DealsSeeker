# OfferCard — Phase 4 Compose migration (started 2026-12-03)

## Status
- Distance/count meta badges migrated to `@expo/ui` Compose (`ExpoBadge` +
  `ExpoText` inside `Host`), with testIDs `offer-card-distance-badge` /
  `offer-card-image-count-badge`. This is the first migrated primitive and the
  template for the rest: `Host(colorScheme, matchContents)` + Compose
  component with `modifiers={[testID(...), semantics(...)]}`.
- Paper fallback retained for the outer Card, body, tags (Chip), visual badges,
  action rail (Button/IconButton/TouchableRipple) and maintenance disclosure,
  because their a11y (label/role/state) wiring is still modifier-based and
  unverified on device (see gaps below).
- Jest mock for `@expo/ui/jetpack-compose` added to `jest.setup.js`.

## Why a full swap is not a one-file change
1. **A11y is modifier-based, not prop-based.** `@expo/ui` Button/IconButton/Chip
   expose `onClick`/`modifiers` only — no `accessibilityLabel`, `accessibilityRole`,
   or `accessibilityState`. The accessible name/role/state must come from
   `modifiers={[semantics({contentDescription}), testID(...), selectable/toggleable(...)]}`.
   Every Paper press surface in OfferCard carries `accessibilityLabel` +
   `accessibilityRole` + `accessibilityState` (favorite selected state, vote
   disabled state, maintenance disclosure expanded state). Each must be re-wired
   through modifiers, and `semantics.contentDescription` is the only channel
   TalkBack reads.
2. **Roles.** `selectable(selected, handler, 'checkbox'|'switch'|...)` and
   `toggleable(value, handler, {role})` exist but must be composed manually per
   control; Paper gave these for free.
3. **Host theming.** Every Compose subtree needs a `Host` with
   `colorScheme`/`seedColor`/`colorOverrides` so roles resolve to the active
   palette; otherwise Compose falls back to the device baseline (not Coral).
   OfferCard currently reads `palette` from `useApp()` and passes colors to
   Paper via style props — the Compose equivalent is `colors={{containerColor}}`
   plus `modifiers={[background(...), border(...)]}`.
4. **Mixed trees.** Compose children that are still Paper (during a gradual
   migration) must sit inside `RNHostView`; otherwise Compose cannot measure
   them. The plan's target architecture (see M3_EXPRESSIVE_IMPROVEMENT_PLAN §4)
   is Compose-first with RN islands, so a partial migration must be ordered
   leaf-to-root or root-to-leaf consistently.

## Concrete migration sketch (not yet applied)
- Outer `Card` → `Host(colorScheme, seedColor?)` + `Card(colors={{containerColor: palette.card}}, border={{width:1, color: palette.border}}, modifiers={[testID(...), clip(Shapes.RoundedCorner(radius.lg))]})`.
- `Card.Content` body → `Column`/`Box` with `modifiers={[padding(...)]}` (no Paper Content).
- Text → Compose `Text` (color via style/modifier; M3 type role via fontSize).
- `Chip` (tags) → Compose `Chip` with `modifiers={[testID, semantics, clickable]}`.
- `Badge` → Compose `Badge`.
- Action buttons (`M3CardAction`) → Compose `Button`/`FilledTonalButton` with
  `modifiers={[testID, semantics({contentDescription: label}), clickable(onPress)]}`
  and `colors={{containerColor}}`. The `accessibilityState.selected/disabled`
  and `accessibilityRole` must be re-expressed via `selectable`/`toggleable` or
  `semantics`; **this is the a11y gap that currently forces keeping Paper for
  the action rail** until the modifier wiring is verified on device with TalkBack.
- `IconButton` (maintenance disclosure) → Compose `IconButton` with
  `modifiers={[testID, semantics({contentDescription}), toggleable(maintenanceOpen, setMaintenanceOpen, {role:'button'})]}`.
- `TouchableRipple` (selection toggle, visual open-detail) → Compose
  `Box`/`Surface` with `modifiers={[clickable(...), combinedClickable(...)]}`.

## A11y gaps forcing a Paper fallback (today)
- `@expo/ui` Button/IconButton/Chip have no direct `accessibilityLabel`/
  `accessibilityRole`/`accessibilityState` props (UniversalBaseProps exposes
  `style`, `modifiers`, `onPress`, `disabled`, `hidden`, `testID` only).
  Semantics are reachable only via `semantics({contentDescription})`,
  `selectable`, `toggleable`. This is the documented gap in
  `docs/EXPO_UI_GAPS.md`; it requires `.android.tsx`/`.ios.tsx` splits and
  duplicated a11y wiring, plus device TalkBack verification, before the action
  rail can leave Paper.
- `@expo/ui` Switch label renders dark-on-dark in dark theme and has no
  `accessibilityLabel` (also documented). Not used by OfferCard, but blocks
  migrating any screen that uses Switch in the same pass.
- Jest cannot exercise real Compose layout/a11y; the mock in `jest.setup.js`
  only confirms the React tree renders. Device TalkBack sign-off is still
  required before declaring a migrated component done.

## Next steps
1. Migrate the outer `Card` + `Card.Content` body to Compose `Card`/`Column`
   first (purely visual, no a11y-heavy controls), keeping Paper children as RN
   islands via `RNHostView`, and verify on device.
2. Migrate `Chip`/`Badge` (visual only) next.
3. Migrate the action rail (`M3CardAction`) last, after the modifier-based a11y
   wiring is verified with TalkBack on both appearances.
4. Remove the Paper imports for each primitive only after its Compose
   replacement ships and the unit + device checks pass.
