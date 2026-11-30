# React Native Paper API reference (via Context7, 2026-11-27)

Source: Context7 library `/websites/oss_callstack_react-native-paper` (React Native Paper 5.x).

## Component equivalents
- Icon-only action → `IconButton` (extends `TouchableRipple` props; `icon` is `IconSource`, `iconColor`, `selected`, `size`, `onPress`, `accessibilityLabel`, `testID`).
- Labelled action → `Button` (modes: text/contained/contained-tonal/outlined/elevated); supports `icon`, `loading`, `disabled`, `accessibilityLabel`.
- Custom ripple/pressable → `TouchableRipple`.
- Body/labels/headings → `Text` with 15 MD3 variants (`displayLarge`…`labelSmall`); default variant applies when omitted; accepts `style`.
- Text entry → `TextInput` with `label`, `mode`, helper/error via `HelperText`.
- Confirmation/alert → `Dialog` + `Dialog.Title/Content/Actions` inside `Portal`.
- Transient status → `Snackbar` (temporary or persistent until action).
- Loading → `ActivityIndicator`.
- Dividers, avatars, badges, chips, cards → `Divider`, `Avatar.Text/Icon/Image`, `Badge`, `Chip`, `Card` (+ `Card.Title/Content/Actions/Cover`).
- Progress → `ProgressBar` (`progress`, `indeterminate`, `color`).
- Primary action → `FAB` (`icon="plus"`, `onPress`, `style`).

## Navigation
- App bar → `Appbar.Header` + `Appbar.Content` + `Appbar.Action`/`BackAction`.
- Bottom navigation → `BottomNavigation.Bar`: wire `navigationState={state}`, `safeAreaInsets={insets}`, `onTabPress` with `CommonActions.navigate`, `renderIcon` from descriptors' `tabBarIcon`, `getLabelText` from `tabBarLabel`/`title`/route name. Use as `tabBar` prop of `Tab.Navigator`.
- Replace the default tab bar this way instead of hand-building a bar with `Pressable`.

## Theming
- `PaperProvider theme={theme}` where `theme = { ...MD3LightTheme, roundness, colors: { ...MD3LightTheme.colors, ...roles } }`.
- `useTheme()` reads the active theme; typed custom properties via `export type AppTheme = typeof theme; export const useAppTheme = () => useTheme<AppTheme>()`.
- The project already builds its theme via `resolvePaperTheme` in `utils/theme.ts`; prefer `useTheme()` over raw palette colors.

## Additional APIs verified in the second replacement loop (2026-11-28)
- `Switch`: `value` + `onValueChange`, `disabled`, `color`, `theme`.
- `Checkbox`: `status` (`'checked' | 'unchecked' | 'indeterminate'`) + `onPress`.
- `Chip`: `mode` (`flat`/`outlined`), `selected`, `selectedColor`, `showSelectedCheck`, `showSelectedOverlay`, `icon`/`avatar`, `onClose`.
- `Divider`: no required props; use between rows instead of a styled 1px view.
- `Snackbar`: `visible`, `onDismiss`, `action={{ label, onPress }}`, `duration`, `icon`/`onIconPress`.
- `Dialog`: `Portal` + `Dialog.Title` / `Dialog.Content` / `Dialog.Actions` with `Button`s.
- `ProgressBar`: `progress` (0–1) or `indeterminate`, `color`.
- `Searchbar`: `value`, `onChangeText`, `placeholder`, `loading`, `inputStyle`, `testID`.
- `HelperText`: `type="error" | "info"`, `visible`, placed under a Paper `TextInput`.

## Ten-loop catalog findings (2026-11-28)
Verified with Context7 while auditing for further direct equivalents:
- `ToggleButton` / `ToggleButton.Group`: icon toggle with `status` (`checked`/`unchecked`), `value`, `onPress`, `accessibilityLabel`, `rippleColor`. Only a real toggle-group semantic should adopt it; radio groups and tab bars are not equivalents.
- `Menu`: `visible`, `anchor`, `onDismiss`, `Menu.Item`, `Divider`; use for overflow actions anchored to a button, not for navigation destinations.
- `Tooltip`: `title` + a single ref-able child (typically an `IconButton`); short hints only, never a replacement for visible labels.
- `Divider`: no required props; a content separator, not an outline, indicator or immersive rail.
- `List.Section` / `List.Subheader` / `List.Item` / `List.Icon`: grouped settings rows; `List.Item` supplies title/description and left/right slots.
- `Surface`: `elevation` 0–5, `mode` `flat`/`elevated`, `testID`; grouped content elevation via M3 roles, no authored shadow.
- `Text` variants remain the correct replacement for every hand-picked `fontSize`/`fontWeight`; do not override a variant's typography tokens.

## Catalog coverage matrix (exhaustive pass)
Context7-verified RNP 5.x component families and their DealsSeeker status:

| Family | Status |
|---|---|
| Appbar / Appbar.Content / Appbar.Action / BackAction | Used (standard routes + overlay back) |
| BottomNavigation.Bar | Used (compact nav) |
| Button / IconButton / TouchableRipple / FAB | Used (all actions, presses, single Create action) |
| Text / TextInput / HelperText | Used (all MD3 roles, entry fields, counters/errors) |
| Card / Card.Title / Card.Content / Card.Actions | Used (offer/state/suggestion/favorites surfaces) |
| Surface / Divider / List (Section/Subheader/Item/Icon) | Used (settings and grouped content) |
| Avatar.Text / Badge / Chip | Used (emoji content, counts, status/filter labels) |
| RadioButton / Checkbox / Switch | Used (world/theme, add-offer, navigation mode) |
| Snackbar / Dialog / Portal | Used (feedback, decisions, overlay mounting) |
| ActivityIndicator / ProgressBar | Used (loading, step/form progress) |
| Searchbar | Used (offer and help search) |
| Menu / Tooltip / ToggleButton | Audited no-op — no true hand-built equivalent; adopting would change roles/states or add speculative UI |
| gorhom bottom sheet | Retained — no RNP bottom-sheet equivalent; themed with M3 roles |
| Hand-drawn offer-rail glyphs | Retained — `APP.SYMBOL.VOCABULARY.001-R7` spec exception |

## Guardrails
- Keep existing testIDs, accessibility labels/roles/states, touch floors and behavior when substituting components.
- Prefer direct RNP equivalents over bespoke visuals; no second icon vocabulary (use the verified Material symbols from `PlatformTabIcon` / `MATERIAL_SYMBOL_ICONS`).
