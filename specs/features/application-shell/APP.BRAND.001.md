# Spec: `APP.BRAND.001`

## Metadata
- **Title**: Material 3 Default Application Identity
- **Version**: `v2.7`
- **Status**: Approved
- **Context/View**: Application Shell (all views), Login, Offers (all presentations)
- **Priority**: Medium

## Purpose
Use Material 3 component library defaults as the authoritative application identity and retire the authored brand-specific placements and glyph set, with the Login view presenting the approved reference lockup (R11) as the canonical identity of the first view.

## Preconditions
- The platform Material 3 component library is the single source of visual defaults.
- An active Material 3 color scheme and type scale are available as defined by `APP.THEME.001` and `APP.TYPOGRAPHY.001`.

## Trigger
- A startup, splash, login, navigation, top-bar or action surface is rendered.

## Requirements
- `APP.BRAND.001-R1`: The system shall use the Material 3 component library defaults as the authoritative identity on every surface, subject to the approved Login reference lockup of R11; no other authored brand overlay shall restyle those defaults.
- `APP.BRAND.001-R2`: The application name shall remain shown as localized, theme-aware text on login, navigation and account surfaces; a startup lockup or the Login reference lockup (R11) that renders the name as artwork satisfies identity without repeating the name as text on that surface.
- `APP.BRAND.001-R3`: The system shall not display placeholder identity imagery or a placeholder letter glyph as application identity.
- `APP.BRAND.001-R4`: Startup, splash and launcher surfaces shall present a single application identity as the authored stacked lockup, and shall not duplicate the application title, subtitle or a second identity mark.
- `APP.BRAND.001-R5`: Action glyphs shall use the verified Material Symbols vocabulary from the Material 3 icon set; emoji, legacy icon sets and an authored action glyph set shall not be used as control symbols.
- `APP.BRAND.001-R6`: Top bars and navigation controls shall use Material 3 component patterns with their default structure; both Offers presentations shall expose the same Feed/Map switch, search control and coverage and favorites filters; no authored symbol-mark placement beside a presentation switch and no authored rounded mark tile shall apply.
- `APP.BRAND.001-R7`: Identity text and artwork shall take their color and type from the active Material 3 color roles and type scale roles, not from a second brand role set, as defined by `APP.THEME.001` and `APP.TYPOGRAPHY.001`, other than the Login reference lockup of R11.
- `APP.BRAND.001-R8`: Retired brand rules — the waypoint accent, the night footer surface, authored lockup placements and the authored glyph set — shall not be applied as overrides to any Material 3 component.
- `APP.BRAND.001-R9`: This spec replaces the prior brand-placement requirements; it is a replacement rather than a refinement, and the behavior, copy and privacy rules it preserves shall remain unchanged.
- `APP.BRAND.001-R10`: The startup surface shall render the authored stacked lockup, centered and contained on the themed launch background, in both the native launch splash and the in-app boot splash; the dark appearance shall render the inverse (white) stacked lockup so the mark keeps its contrast. The lockup shall render at the same size on both startup surfaces: 320dp wide in the native launch splash and 320dp wide in the in-app boot splash, never wider than the padded content width, so the mark stays prominent without overflowing the view.
- `APP.BRAND.001-R11`: The `Login` view shall present the authored reference lockup — the bright mark with its accent marks — on the authored reference backdrop as the approved identity of the first view, as defined by `APP.THEME.001-R21`, in both appearances. It is the canonical identity treatment the remaining views adopt through their own frames.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Material 3 defaults define identity on every surface
  Given the platform Material 3 component library is active
  When a startup, splash, login, navigation or action surface is rendered
  Then its identity treatment follows the Material 3 component defaults
  And no authored brand overlay restyles those defaults

Scenario: Application name stays localized theme-aware text
  Given the user has not reached the authenticated shell
  When the login or navigation surface renders the application name
  Then the localized application name is shown as text
  And the text follows the active Material 3 color and type roles

Scenario: No placeholder identity is shown
  Given any application surface is rendered
  When identity imagery is displayed
  Then no placeholder letter glyph or placeholder image is shown

Scenario: Startup surfaces present one identity
  Given the application is launching
  When the startup or splash surface is rendered
  Then a single application identity is displayed as the authored stacked lockup
  And the lockup renders centered at the same 320dp width on both startup surfaces, without overflowing the view
  And no duplicate title, subtitle or second identity mark is displayed

Scenario: Startup lockup keeps contrast in the dark appearance
  Given the dark appearance is active
  When the startup or in-app boot splash is rendered
  Then the inverse white stacked lockup is displayed
  And the mark keeps its contrast against the launch background

Scenario: Login presents the reference lockup
  Given the user is on the Login view in either appearance
  When the view is rendered
  Then the authored reference lockup is displayed on the reference backdrop
  And no localized application-name text is repeated beside it
  And the remaining surfaces keep their themed identity until their frames adopt the approved design

Scenario: Action glyphs use Material Symbols
  Given an offer card or action rail is displayed
  When its actions are rendered
  Then each control uses a verified Material Symbol
  And no emoji, legacy icon set or authored glyph set is used as an action icon

Scenario: Top bars use Material 3 structure without authored mark placement
  Given the user is on a standard or immersive Offers presentation
  When the top controls are rendered
  Then the same Material 3 Feed/Map switch, search and filter controls are exposed in both presentations
  And no authored mark tile or mark-beside-switch placement is required

Scenario: Identity survives seed and appearance changes
  Given any of the three palette seeds in light or dark appearance
  When identity text and artwork are rendered
  Then they use the active Material 3 roles
  And no second accent or second typeface is introduced

Scenario: Narrow viewport keeps a single identity
  Given an immersive presentation on a narrow viewport
  When the top bar is rendered
  Then exactly one application identity is shown
  And no control is clipped by the screen edges

Scenario: Retired brand rules do not return as overrides
  Given a Material 3 component with a default color, shape and elevation
  When a former brand rule would change that default
  Then the Material 3 default governs
  And the waypoint accent, night footer and authored glyph set are not reapplied
```

## Example Inputs/Outputs
- Example input: Login view rendered in Spanish in the dark appearance of a seed variant.
- Expected output: The fixed reference lockup is displayed on the reference backdrop; no placeholder glyph and no repeated name text. Every other surface keeps identity in the active Material 3 roles.
- Example input: Cold start in the light appearance, then the same device in the dark appearance.
- Expected output: The stacked lockup on the cream launch background, then the inverse white stacked lockup on the dark launch background; no duplicate title text in either appearance.
- Example input: Immersive presentation rendered on a narrow viewport.
- Expected output: One identity, a Material 3 app bar with default controls, and no clipped control.

## Edge Cases
- A former brand placement rule would insert a symbol mark into a top bar; the Material 3 app bar structure wins.
- The launch background switches between light and dark appearance while the app is installed; each appearance renders its matching lockup so the mark stays legible.
- A device font does not include a verified symbol name; a visually equivalent Material Symbol is used without changing the control's meaning.
- The dark appearance of any seed keeps identity text legible through M3 roles rather than a fixed brand color.
- A launcher surface has no room for a secondary lockup; the single identity remains.

## Non-Functional Constraints
- Identity treatment shall be expressed through Material 3 roles and component defaults; no raw brand color literal shall be introduced.
- Behavior, copy semantics and coordinate privacy shall remain unchanged by this replacement.

## Related Specs
- `APP.PLATFORM.CHROME.001`
- `APP.SHELL.002`
- `APP.SHELL.005`
- `APP.THEME.001`
- `APP.TYPOGRAPHY.001`
- `APP.POLISH.UX.001`
- `APP.SHELL.001`
- `APP.SYMBOL.VOCABULARY.001`
- `OFFERS.FEED.RESPONSIVE.001`
