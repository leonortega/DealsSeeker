# Expo UI gaps in DealsSeeker (verified 2026-11-29)

`AGENTS.md` makes React Native Paper a fallback "only when Expo UI lacks a needed component". These gaps were verified from the installed `@expo/ui@58.0.30` type definitions and a device capture; they justify retaining Paper for the affected controls.

## Universal `Switch` (`@expo/ui`)
- `UniversalSwitchProps` has `value`, `onValueChange`, `label`, `disabled`, `testID` — **no `accessibilityLabel`**.
- Its `label` is rendered internally with native colours. Device capture in dark theme showed the label dark-on-dark (fails contrast), while Paper's `Switch` with `accessibilityLabel` and the app palette passes.
- **Updated finding (2026-11-29):** Android Jetpack Compose modifiers do expose the missing semantics — `toggleable(value, handler, { role: 'switch' })` and `semantics({ contentDescription })` — and SwiftUI has an `accessibilityLabel` modifier. A migration is possible but needs `.android.tsx`/`.ios.tsx` splits and duplicated a11y wiring.
- **Decision:** keep Paper `Switch`. Pilot reverted; the modifier path is documented for a future, deliberate migration.

## Universal `Button` (`@expo/ui`)
- `UniversalBaseProps` exposes `style`, `modifiers`, `onPress`, `disabled`, `hidden`, `testID`, `onAppear`, `onDisappear` — **no direct `accessibilityLabel`/`accessibilityRole`/`accessibilityState`**.
- DealsSeeker specs (`APP.ACCESSIBILITY.UX.002`, `APP.PLATFORM.CHROME.001`) require explicit accessible names, roles and states on every action, and existing tests assert them.
- **Updated finding:** the same platform modifiers cover this (`semantics({ contentDescription })`, `selectable(...)`, SwiftUI `accessibilityLabel`), so the semantics are reachable — but only behind a platform split.
- **Decision:** keep Paper `Button` / `TouchableRipple` where those semantics are required.

## Components that already fit
- Universal `Icon` exposes `accessibilityLabel` (Android maps it to `contentDescription`; iOS support is noted as not yet wired in the installed types).
- Universal `TextInput` exposes `accessibilityLabel` on both platforms.
- Community drop-ins `Slider` and `SegmentedControl` expose `accessibilityLabel`.
- Jetpack Compose `Image`/`Icon` expose `contentDescription`.

## General
- Expo UI universal components rely on platform-native colours; this app's theming contract (M3 roles from `useMaterialColors` merged into Paper, all chrome from the theme module) is wired through Paper's `theme` object. Replacing components one-by-one would bypass that single source of truth unless each `Host` is given matching `seedColor`/`colorScheme`/`colorOverrides`.
- `@expo/ui` remains in use where it works: Material Symbol icons for native tabs (via `expo-symbols`) and the approved stack's other native primitives.

**Conclusion of the 2026-11-29 review:** the gap is *modifier-based*, not absolute. A future migration is feasible with `.android.tsx`/`.ios.tsx` splits, explicit `semantics`/`toggleable`/`accessibilityLabel` modifiers, and `Host` colour overrides — at the cost of duplicating accessibility and theming wiring that Paper already provides. Under the standing `ponytail` guardrail, Paper stays the documented fallback until that migration is funded as its own cycle.
