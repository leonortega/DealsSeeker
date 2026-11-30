# Spec: `APP.SYMBOL.VOCABULARY.001`

## Metadata
- **Title**: One Material Symbols Vocabulary Across All Surfaces
- **Version**: `v1.2`
- **Status**: Approved
- **Context/View**: Application Shell and content glyphs across views
- **Priority**: Medium

## Purpose
Use exactly one Material Symbols vocabulary on all platforms, iOS included, for all shell chrome, content glyphs and the offer action rail, with imagery kept distinct from symbols.

## Preconditions
- Controls or content glyphs are rendered on iOS or Android.
- The platform's symbol resource set is available.

## Trigger
- A chrome control, gallery control or content glyph is rendered.

## Requirements
- `APP.SYMBOL.VOCABULARY.001-R1`: All platforms shall use the same Material Symbols vocabulary, including iOS, across headers, the Create floating action, help, galleries, tabs, the offer action rail and all content glyphs; no platform-specific symbol set shall be used.
- `APP.SYMBOL.VOCABULARY.001-R2`: No control shall use SF-style, Ionicons, a web icon set, a hand-drawn glyph or any other non-Material Symbols vocabulary, and matching controls shall keep identical accessible names and actions on both platforms.
- `APP.SYMBOL.VOCABULARY.001-R3`: Gallery navigation controls shall use glyphs from that platform's vocabulary; no textual arrow, dingbat or second glyph set shall stand in for previous, next or open actions.
- `APP.SYMBOL.VOCABULARY.001-R4`: Placeholder imagery for a missing photo or an empty panel shall be treated as imagery rather than a symbol; it shall render as a labelled neutral panel and shall not be presented as a control glyph.
- `APP.SYMBOL.VOCABULARY.001-R5`: User-supplied or product avatar artwork, including emoji avatars, is product content rather than a symbol and is exempt from the single-vocabulary rule.
- `APP.SYMBOL.VOCABULARY.001-R6`: Only the installed Material Symbols resources shall be used; no second icon dependency or hand-drawn glyph set shall be introduced for glyphs covered by this spec.
- `APP.SYMBOL.VOCABULARY.001-R7`: The offer action rail shall use the same Material Symbols vocabulary as shell chrome; its canonical glyph names are defined by `OFFERS.ACTIONS.LABELS.001`, and no rail glyph shall be reused as a second chrome vocabulary.
- `APP.SYMBOL.VOCABULARY.001-R8`: The single vocabulary shall be the Material Symbols set on all platforms; a glyph name shall be obtained by a descriptive keyword lookup in the symbol catalog rather than guessed, with these verified names for DealsSeeker roles: `near_me` (current location), `explore` (discover), `my_location` (locate me), `directions` (navigation), `favorite` (save), `report` (flag), `chat` (comments), `add` (create), `search`, `help`, `thumb_up` (availability vote) and `event_available` (available/confirmed).
- `APP.SYMBOL.VOCABULARY.001-R9`: No screen shall use the same symbol for two different controls or meanings; a second meaning shall use a different verified name.

## Acceptance Criteria (BDD)
```gherkin
Scenario: One vocabulary covers every chrome surface
  Given the headers, Create action, help, galleries and tabs are rendered on iOS and Android
  When their symbols are displayed
  Then both platforms use only Material symbols
  And matching controls keep identical accessible names and actions

Scenario: No foreign or web symbol is used
  Given a screen with navigation, action and header controls
  When it is rendered on either platform
  Then no control uses SF-style symbols, Ionicons, a web icon set or a hand-drawn glyph

Scenario: Gallery navigation uses Material Symbols
  Given a photo gallery is rendered on either platform
  When its previous, next and open controls are displayed
  Then each control uses a verified Material Symbol
  And no textual arrow or dingbat is used for those actions

Scenario: Placeholder imagery is not a symbol
  Given a gallery or card renders a placeholder for a missing photo
  When the placeholder is displayed
  Then it is a labelled neutral panel
  And it is not presented as a control glyph from any vocabulary

Scenario: Avatar artwork is product content
  Given a user avatar rendered as artwork or an emoji is displayed
  When symbols on the same screen are rendered
  Then the avatar remains product content
  And it is not counted as a second symbol vocabulary

Scenario: Offer rail and chrome share one vocabulary
  Given the offer action rail and shell chrome are rendered on both platforms
  When their glyphs are displayed
  Then the rail uses the canonical Material Symbols names from OFFERS.ACTIONS.LABELS.001
  And the chrome uses the same Material Symbols vocabulary
  And no rail glyph is reused in chrome

Scenario: Large text keeps symbol vocabulary intact
  Given the system reading size is at its largest setting
  When chrome and gallery controls are rendered
  Then the same Material Symbols vocabulary is used
  And no control falls back to a second glyph set

Scenario: Material Symbols names are looked up by keyword
  Given a control on either platform that needs a glyph
  When its symbol name is chosen
  Then the name is obtained by a descriptive keyword lookup in the symbol catalog
  And no guessed or legacy icon name is used

Scenario: Verified names cover DealsSeeker roles
  Given the shell, offers, contribution and account glyph roles on both platforms
  When they are rendered
  Then they use the verified names near_me, explore, my_location, directions, favorite, report, chat, add, search, help, thumb_up and event_available as applicable

Scenario: A symbol is not reused for a second meaning on a screen
  Given a screen with several symbol-bearing controls
  When its glyphs are rendered
  Then no two controls with different meanings share the same symbol
  And a second meaning uses a different verified name

Scenario: Custom glyphs and emoji are not control symbols
  Given the immersive action rail, shell chrome and a user avatar are rendered
  When their glyphs are displayed
  Then no hand-drawn SVG glyph or emoji is used as a control symbol
  And the emoji avatar remains product content as defined by R5
```

## Example Inputs/Outputs
- Example input: an iOS gallery with no photo loaded and an Android gallery with the same empty state.
- Expected output: platform navigation glyphs on each, with a labelled neutral placeholder panel and no web icon set.
- Example input: a screen showing a user's emoji avatar beside the help control.
- Expected output: the avatar appears as content and help uses the single platform vocabulary.

## Edge Cases
- Two controls on one screen would both want the same verified name; a distinct verified name is chosen for the second meaning.
- A missing-photo placeholder beside a gallery navigation control at large text sizes.
- An avatar image that resembles a symbol; it is still treated as content.
- A localized label longer than the source text on a chrome control.
- An offer rail glyph that also exists in the platform set; it stays in the rail vocabulary only.

## Non-Functional Constraints
- Only installed platform symbol resources shall be used; no new icon dependency is introduced.
- Accessible names, roles and actions stay identical on both platforms.

## Related Specs
- `APP.PLATFORM.CHROME.001`
- `APP.SHELL.002`
- `OFFERS.ACTIONS.LABELS.001`
- `APP.THEME.001`
- `APP.TYPOGRAPHY.001`
- `APP.BRAND.001`
- `APP.POLISH.UX.001`
