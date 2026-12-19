# Spec: `APP.THEME.001`

## Metadata
- **Title**: System-Aware Material 3 Theme with Verified Appearances
- **Version**: `v2.1`
- **Status**: Approved
- **Context/View**: Application Shell (all screens)
- **Priority**: High

## Purpose
Make Material 3 color roles the app's colors, with light and dark appearances treated as first-class for the single Tangerine & Mint palette, no raw hex in themed chrome, device-verified route-aware system bars, the approved Login reference design (R21) as the canonical appearance of the first view, and a designed dark counterpart (R23/R24) giving every colored surface and control a measured dark-appearance color combination.

## Preconditions
- Application shell is available on Android.
- A Material 3 color scheme is active, with a static fallback where dynamic color is unavailable.

## Trigger
- App startup, user theme selection from menu/settings controls, a route change, or a theming audit.

## Requirements
- `APP.THEME.001-R1`: The system shall default to the device OS appearance preference.
- `APP.THEME.001-R2`: The system shall fully implement both light and dark appearances across all app views, each designed and tested as a first-class scheme rather than an inversion, as defined by `APP.ACCESSIBILITY.UX.002`.
- `APP.THEME.001-R3`: The user shall be able to override the system appearance in app settings.
- `APP.THEME.001-R4`: Manual override shall persist for the authenticated user account.
- `APP.THEME.001-R5`: The user shall be able to reset theme behavior back to the system default.
- `APP.THEME.001-R6`: The My Account view shall include a theme-change control.
- `APP.THEME.001-R7`: When the user changes theme from the My Account control, the selected appearance shall apply instantly in the current view without requiring app restart.
- `APP.THEME.001-R8`: All app surfaces, including the immersive presentation, navigation and the Offers views, shall use the active Material 3 scheme's color roles and the shared Material 3 component styles; subject to R21/R22 (whose authored colors resolve a light and a dark counterpart per R23), no authored surface shall sit outside the scheme.
- `APP.THEME.001-R9`: Immersive overlay text and controls shall use the active scheme's on-surface roles so they remain legible in both appearances, without a fixed authored backdrop or a separate foreground token.
- `APP.THEME.001-R10`: Every visible chrome color — including navigation icons, immersive text, badges and action counters — shall come from the active Material 3 color roles; no raw hex value or fixed-backdrop token shall be used for chrome, as defined by `APP.PLATFORM.CHROME.001`.
- `APP.THEME.001-R11`: The status bar shall follow the active theme and presentation so its content stays legible in light, dark and immersive surfaces; the resulting style shall be verified on device per route, as defined by `APP.PLATFORM.CHROME.001`.
- `APP.THEME.001-R12`: The native startup surface shall provide a dark-appearance variant so a system-dark device does not flash a light surface before the app renders.
- `APP.THEME.001-R13`: Colors shall be expressed through Material 3 roles — primary, on-primary, primary-container, on-primary-container, secondary, tertiary, surface, on-surface, the surface-container levels, outline, error and their companion roles, plus inverse and scrim — so that role tokens resolve light and dark variants and contrast automatically; a raw hex literal shall not replace a role.
- `APP.THEME.001-R14`: Where dynamic color is available it may derive the scheme from the device wallpaper, with a static role-based scheme fallback that keeps the same roles and contrast guarantees; both paths shall be verified.
- `APP.THEME.001-R15`: Elevation shall be expressed through Material 3 tonal surface levels; arbitrary or single authored drop shadows shall not be used to fake elevation.
- `APP.THEME.001-R16`: A screen-by-screen light and dark appearance audit shall be evidenced by device captures covering every screen, including the immersive feed, sheets, dialogs, landscape and both foldable postures where a foldable is a target, as defined by `APP.ADAPTIVE.LANDSCAPE.001` and `APP.ADAPTIVE.UX.001`.
- `APP.THEME.001-R17`: Foreground text and essential control glyphs shall meet measured contrast thresholds in both appearances, with the evidence recorded as part of the audit, as defined by `APP.ACCESSIBILITY.UX.001`.
- `APP.THEME.001-R18`: The single Tangerine & Mint palette (seed `#ce4719`) shall map, in both light and dark appearances, to the complete Material 3 color role set derived from that seed, and no other palette or palette selection shall be offered: primary and its on/container roles, secondary and tertiary with their on/container roles, surface and on-surface with the surface-container levels and outline roles, error and its on/container roles, and the inverse and scrim roles.
- `APP.THEME.001-R19`: Both generated role sets (light and dark) of the single palette shall have text and essential control-glyph contrast verified against its surface roles, with the measurements recorded as part of the audit evidence of R16 and R17.
- `APP.THEME.001-R20`: Material 3 roles are the app colors and constitute the single accent language; no second accent, no authored night-footer surface, no fixed immersive backdrop and no other brand override shall replace a generated role, other than the approved Login reference design of R21. This is a replacement of the prior brand palette authority, not a refinement; behavior, copy and coordinate privacy remain unchanged, as defined by `APP.BRAND.001`.
- `APP.THEME.001-R21`: The `Login` view, the first view of the flow, the account surfaces opened from it (Create User and the password recovery surface), the standard (map) `Offers` presentation, the offer detail, and the Favorites views shall present the approved reference design as their true appearance: the authored backdrop with its soft color shapes, the authored brand lockup on Login, filled fields and filter pills, tinted offer cards and authored action colors, independent of dynamic color within each appearance. The same structure, geometry and behavior shall present in both appearances, but the authored colors shall resolve per appearance per R23: the authored light colors in light appearance and the designed dark counterpart (deep charcoal surfaces, orange primary actions, dark green/mint secondary accents, tonal fields and navigation, preserved branding and muted organic backdrop shapes) in dark appearance; the dark counterpart shall be designed, not a mechanical inversion of the light colors. The same authored backdrop — light artwork over the light background in light appearance, its designed dark variant over deep charcoal in dark appearance — shall be the background of every other view as well — the account, add-offer, search, comments, help, suggestions, reports and shared state views included — except the immersive (feed) `Offers` presentation, whose full-bleed offer photo remains its background, and the scrim overlays that keep showing the view beneath them. This design is the canonical first implementation of the desired M3E UI/UX, and its backdrop now spans every view but the immersive feed; the active scheme's remaining roles are unchanged on every surface.
- `APP.THEME.001-R22`: Every text field in the app — including the offer title, description and tag entry, the location and offer search bars, the suggestion and report messages, the contact field, and the comments composer — shall use the Login view's filled field treatment: the filled pill container with pill shape and no resting indicator, and a leading icon drawn inside a colored circle chip, independent of dynamic color within each appearance. In light appearance the container is the authored cream fill with a mint chip and green glyph; in dark appearance the same pill takes a tonal charcoal fill with light text, a dark green/mint chip and a mint glyph (R23). The bare search input inside a designed pill takes the same treatment through its pill surface (filled container and circled leading icon) rather than a second chrome of its own.
- `APP.THEME.001-R23`: Every colored element shall have a designed dark-appearance color combination, resolved from the active Material 3 roles or the R21 dark authored counterpart, never by leaving a light value in place and never by pure inversion: page and scrollable backgrounds (deep charcoal, not pure black), raised/card/panel surfaces, filled (orange primary), tonal, outlined and text buttons, filter/assist/input chips, filter and tag pills, the Feed/Map segmented switch and its track, the floating create action, icon buttons and the circular top chips (help in a slate-blue dark container, back/close in a rose-brown dark container), search bars, text fields including their error state, switches, radios, sliders and progress/loading indicators, grouped list rows and cards, offer tags, the promoted marker, success/danger/highlight status colors, sheets, dialogs and the inverse snackbar surface, the shared footer pill and its selected indicator, state illustrations on their surface, the authored backdrop artwork, and the map surface (dark-styled tiles and labels in dark appearance, with orange business pins, the red promoted pin and a blue user-location marker). Text shall meet at least 4.5:1 against its surface and essential glyphs and large control labels at least 3:1 in the dark appearance (and in light), measured for both appearance sets of the single palette and for the reference light and dark sets, as defined by R17/R19.
- `APP.THEME.001-R24`: Dark surfaces shall follow an ascending tonal ladder — background, background-raised, card, panel, panel-alt resolving to the surface-container low-to-highest roles in that order — so cards, fields, chips, sheets and navigation read as distinct tonal levels on the deep charcoal background, without pure-black surfaces and without a light gap showing between cards.
- `APP.THEME.001-R25`: Every Google Maps surface (the standard Offers map, the adaptive presentations and the Add Offer mini-map) shall take its light or dark appearance from the resolved app appearance — the appearance selected in app settings, or the system appearance only while the app uses the system default (R1/R3/R5) — and shall never follow the Android system appearance directly when the app appearance differs from it. Changing the appearance in settings shall restyle every presented map surface immediately (R7).

## Acceptance Criteria (BDD)
```gherkin
Scenario: App uses system appearance by default
  Given no manual theme override exists
  And the device is set to dark appearance
  When the user opens the app
  Then the app uses the dark Material 3 scheme

Scenario: Manual override supersedes system appearance
  Given device appearance is dark
  And the user selects light appearance in app settings
  When the user opens or resumes the app
  Then the app uses the light Material 3 scheme

Scenario: User resets to system default
  Given a manual theme override exists
  When the user selects use system appearance
  Then app appearance follows the current OS preference

Scenario: Map surfaces follow the app appearance, not the Android system appearance
  Given the device system appearance is dark
  And the user has selected the light appearance in app settings
  When the user views the standard Offers map or the Add Offer mini-map
  Then the map tiles and labels use the light appearance
  And the same holds in reverse when the device is light and the app appearance is dark

Scenario: User changes appearance from My Account
  Given the app is using the light appearance
  When the user selects dark appearance from the My Account theme control
  Then the current view switches to dark appearance immediately

Scenario: Every surface uses the active Material 3 scheme
  Given the app is using dark appearance
  When the user views the immersive presentation, the navigation surface and the Offers views
  Then every surface uses the active role values and the shared Material 3 component styles
  And no authored surface sits outside the scheme

Scenario: Immersive overlay stays legible in both appearances
  Given the app uses the light appearance
  When the immersive presentation renders overlay text and controls
  Then they use the active on-surface roles and remain legible
  And the same roles are used in the dark appearance

Scenario: Chrome colors use Material 3 roles only
  Given the app is in light or dark appearance
  When navigation, immersive text and a status message are rendered
  Then their colors come from the active Material 3 roles
  And no raw hex literal or fixed-backdrop token is used for chrome

Scenario: Startup surface follows system appearance
  Given the device is set to dark appearance
  When the native startup surface is shown
  Then it uses a dark background variant
  And the light appearance keeps its own background

Scenario: Status bar follows the presentation
  Given the app is in a light, dark or immersive presentation
  When the surface is rendered
  Then the status bar content stays legible against that surface
  And the style is verified on device per route

Scenario: Both appearances are first-class on every screen
  Given every screen is rendered once in the light appearance and once in the dark appearance
  When the appearance audit is reviewed
  Then each screen is designed and tested for both appearances
  And neither appearance is a simple inversion of the other

Scenario: Material 3 roles resolve both appearances
  Given the app renders buttons, surfaces, outlines and error states
  When the light and dark appearances are compared
  Then colors come from Material 3 roles that resolve each appearance
  And no raw hex literal replaces a role

Scenario: Dynamic color falls back to a static scheme
  Given the device supports dynamic color and then does not
  When the theme is applied in each case
  Then the same Material 3 roles and contrast guarantees hold
  And both paths are verified

Scenario: Elevation uses tonal surface levels
  Given a raised surface is rendered
  When its elevation is shown
  Then it uses a standard Material 3 tonal surface level
  And no arbitrary or authored drop shadow is used

Scenario: Screen-by-screen audit evidence covers landscape and foldables
  Given a theming audit is performed
  When device captures are reviewed
  Then every screen appears in both appearances
  And landscape and both foldable postures are included where targeted

Scenario: Contrast is measured in both appearances
  Given foreground text and control glyphs are rendered in both appearances
  When they are measured against their role surfaces
  Then they meet the accessibility contrast thresholds in both appearances
  And the evidence is recorded with the audit

Scenario: The single palette maps to a complete M3 role set
  Given the single Tangerine & Mint palette in both light and dark appearances
  When a primary action, a surface, a chip, an outline and an error state are rendered in each
  Then every color role used by those components resolves to a value derived from the palette seed
  And no role used by a rendered component is left unresolved

Scenario: Both appearance sets keep verified contrast
  Given the single palette in light and dark appearances
  When text and essential control glyphs are measured on their role surfaces
  Then they meet the recorded contrast thresholds in each of the six sets
  And the measurements for both sets are part of the audit evidence

Scenario: Material 3 roles govern every surface
  Given generated surface roles of the single palette
  When the navigation surface and the immersive presentation are rendered
  Then they use the active Material 3 surface roles
  And no authored night-footer surface or fixed backdrop replaces them

Scenario: No second accent language is introduced
  Given either appearance of the single palette
  When primary, secondary, tertiary and error roles are used across a view
  Then they carry only their Material 3 assigned meanings
  And no additional brand accent color is introduced

Scenario: Login presents the approved reference design
  Given dynamic color is active or unavailable
  And the device appearance is switched between light and dark
  When the Login view is rendered in each appearance
  Then Login presents the same approved reference design structure in both
  And the light appearance uses the authored light colors
  And the dark appearance uses the dark counterpart: deep charcoal background, tonal fields with mint leading chips, orange primary action and dark navigation
  And every other surface continues to use the active Material 3 roles
  And no other surface adopts the Login design until its own frame does

Scenario: Every colored control has a dark combination
  Given the dark appearance is active
  When buttons, chips, pills, the segmented switch, fields, switches, cards, sheets, dialogs, snackbars and the footer are rendered
  Then each control and colored background uses its designed dark role or dark authored counterpart color
  And no light cream, white or pale-mint surface from the light appearance remains on any control
  And text meets 4.5:1 and essential glyphs meet 3:1 against their dark surfaces

Scenario: Dark surfaces keep an ascending tonal ladder
  Given the dark appearance is active
  When the background, raised background, card, panel and panel-alt surfaces are rendered
  Then each step is tonally lighter than the previous step
  And the background is deep charcoal rather than pure black
  And gaps between cards use the dark background

Scenario: Replacement preserves behavior and privacy
  Given the prior brand palette authority is retired
  When theme behavior is exercised across all views
  Then copy, behavior and coordinate privacy remain unchanged
```

## Example Inputs/Outputs
- Example input: OS appearance `dark`, app override `none`.
- Expected output: App renders the dark Material 3 scheme of the Tangerine & Mint palette.
- Example input: a screen captured in light and dark appearances.
- Expected output: both use purpose-designed M3 role sets with measured contrast, no raw hex, and matching layout.
- Example input: a dark immersive route followed by a light standard route.
- Expected output: both use the active scheme; route-aware status bar content updates on each change.
- Example input: light and dark appearances in the audit.
- Expected output: both role sets with recorded contrast measurements.
- Example input: OS appearance `dark`, Login view.
- Expected output: the dark authored counterpart — deep charcoal backdrop with muted orange/green shapes, tonal charcoal pill fields with dark-green mint chips, orange filled Sign in action with white label, outlined Google action, and the charcoal footer pill with an orange selected indicator.

## Edge Cases
- A brand surface rule would replace a generated surface role; the generated role wins, except where the approved Login reference design of R21 governs its own surface.
- The device appearance switches while Login is on screen; the Login reference design swaps between its light and dark authored counterparts with structure unchanged, and other surfaces follow the new appearance.
- Theme preference is missing on first launch; the system default is used.
- Theme change at runtime updates the active view without full app restart.
- Dynamic color is available on one device and unavailable on another.
- An immersive overlay where one appearance's on-surface role would fail contrast; the role set is corrected, not replaced with a fixed color.
- Landscape or a foldable posture included in the audit where targeted.

## Non-Functional Constraints
- Theme switching should not cause perceptible layout jank.
- Raw hex literals shall not be used for chrome; color is expressed through Material 3 roles.
- Audit evidence shall be measured and cover both appearances on device for the single palette.

## Related Specs
- `APP.BRAND.001`
- `APP.PLATFORM.CHROME.001`
- `APP.SHELL.002`
- `APP.SHELL.005`
- `APP.TYPOGRAPHY.001`
- `APP.POLISH.UX.001`
- `APP.HELP.CONTEXTUAL.001`
- `OFFERS.EMPTY.001`
- `APP.SHELL.001`
- `APP.THEME.002`
- `OFFERS.COMMENTS.001`
- `APP.SYMBOL.VOCABULARY.001`
- `APP.ACCESSIBILITY.UX.001`
- `APP.ACCESSIBILITY.UX.002`
- `APP.ACCESSIBILITY.UX.003`
- `APP.ADAPTIVE.UX.001`
- `APP.ADAPTIVE.UX.002`
- `APP.ADAPTIVE.LANDSCAPE.001`
- `OFFERS.UX.003`
