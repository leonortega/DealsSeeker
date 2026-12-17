# Spec: `OFFERS.UX.003`

## Metadata
- **Title**: Expressive Offer Discovery Layout
- **Version**: `v1.4`
- **Status**: Approved
- **Context/View**: Offers View (immersive feed, map presentation, detail, search, filtered-empty state)
- **Priority**: Medium

## Purpose
Give the discovery path one expressive, self-explanatory layout: grouped offer actions, an inline filter row, one labelled create action and recoverable detail/search/empty surfaces, without changing the established offer behavior.

## Preconditions
- The user is authenticated on the Offers view.
- At least one offer is available, or a filtered search has produced no results.
- A Material 3 color scheme, type scale and active locale (EN or ES) are in effect.

## Trigger
- The Offers view, an offer, or one of its supporting surfaces is rendered.
- The system text size, viewport height, appearance or scroll position changes.

## Requirements
- `OFFERS.UX.003-R1`: In the immersive presentation, the offer actions shall be presented in the single floating action rail defined by `OFFERS.FEED.IMMERSIVE.001-R8`, overlaid on the full-bleed offer photo beside the lower-left offer text and never in a second action surface; the rail shall stay visible while the offer is in view.
- `OFFERS.UX.003-R2`: Within that rail, the directions action shall be the only accented control; every secondary action shall keep its neutral treatment, as defined by `OFFERS.UX.002-R8`.
- `OFFERS.UX.003-R3`: Each rail action shall show a visible caption under its glyph on a wide viewport and shall be an icon control carrying an accessible name on a narrow viewport, as defined by `OFFERS.FEED.RESPONSIVE.001-R15/R16`; every action shall keep its canonical label, glyph, announced name, role and state as defined by `OFFERS.ACTIONS.LABELS.001`, and availability actions shall show their vote counts as defined by `OFFERS.FEED.RESPONSIVE.001-R12`.
- `OFFERS.UX.003-R4`: The Offers top controls shall show exactly two labelled options, `Feed` and `Map`, with the active option visibly selected, in both the standard and immersive presentations; switching shall preserve the query, coverage, favorites scope and the user's position in the feed, as defined by `OFFERS.MODE.SWITCH.001`. The switch is the map entry point in both presentations.
- `OFFERS.UX.003-R5`: In both presentations, the current coverage distance and the favorites control shall be presented together in one inline filter row directly below the presentation switch; the coverage entry shall show the current distance as a toggle pill that toggles the 5 km maximum inline without opening another view, while all five distances remain reachable from one control on the Search destination, as defined by `OFFERS.FILTER.SIMPLIFICATION.001`. In the immersive presentation the row floats over the offer photo as part of the top controls.
- `OFFERS.UX.003-R6`: The create action shall be a single floating control that shows its label and icon at rest, collapses to its icon while the content scrolls down, expands again on upward scroll, is hidden while any sheet is open and never overlaps the action bar or the navigation surface, as defined by `APP.PLATFORM.CHROME.001-R8`.
- `OFFERS.UX.003-R7`: The offer detail surface shall present the offer image, a resolved distance and opening time, text labels for every tag, one full-width primary directions action and the remaining canonical actions in one row, or in a two-column group when the column cannot hold every caption at the required touch target and separation, as defined by `APP.ACCESSIBILITY.UX.001-R1`; promoted and reported status shall be conveyed in text and not by tone alone.
- `OFFERS.UX.003-R8`: The search surface shall present recent queries and saved filter presets as directly applicable, text-labelled entries plus a control that persists the current filters; applying an entry shall update results immediately and keep the user on the search surface, as defined by `OFFERS.SEARCH.RECENTS.001`.
- `OFFERS.UX.003-R9`: A filtered-empty surface shall state the reason in text and expose both `Clear filters` and `Widen search` actions below the top controls; the loading, error and offline states shall remain recoverable as defined by `OFFERS.EMPTY.001` and `APP.RESILIENCE.UX.001`.
- `OFFERS.UX.003-R10`: No raw latitude or longitude value shall appear in any caption, label, placeholder, title, body text or announced state on any surface governed by this spec.
- `OFFERS.UX.003-R11`: Every control introduced by this layout shall meet the touch target, separation, text-reflow and color requirements already defined by `APP.ACCESSIBILITY.UX.001` and `APP.THEME.001`; this spec introduces no separate floor and no control introduced here may fall below them.
- `OFFERS.UX.003-R12`: Motion for the create action collapse, the action disclosure and supporting-surface entry shall use spring-based physics and resolve immediately or through a non-animated crossfade when the system Remove animations setting is enabled, as defined by `APP.ADAPTIVE.UX.002`.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Immersive feed shows one action rail over the photo
  Given an offer is displayed in the immersive presentation on a phone in portrait
  When the offer actions are rendered
  Then they appear in one floating vertical rail overlaid on the offer photo
  And directions is the only accented control
  And no second action surface is rendered
  And the rail takes its actions, captions and counts from the immersive feed specs

Scenario: Action labels adapt to available space
  Given the immersive feed is rendered on a wide viewport
  When the action rail is shown
  Then each action shows a visible caption under its glyph
  Given the viewport is narrow or the system text size is at least 150 percent
  When the action rail is shown
  Then the actions are icon controls with accessible names
  And every action remains independently tappable and labelled for assistive technology

Scenario: Presentation switch keeps discovery context
  Given the user has a query, a coverage value and a position in the feed
  When the user switches between Feed and Map
  Then exactly two labelled options are shown with the active one selected
  And the query, coverage, favorites scope and feed position are preserved

Scenario: Coverage summary and favorites share one inline filter row
  Given the Offers view is displayed in either presentation
  When the filter row is rendered
  Then the current coverage distance and the favorites control appear together directly below the presentation switch
  When the coverage summary is selected
  Then the Search destination opens
  And all five distance options are reachable from the one control there
  And a selection applies immediately without opening a nested sheet

Scenario: Immersive header mirrors the standard Offers controls
  Given the immersive presentation is displayed
  When the top bar is rendered
  Then the Feed/Map presentation switch, the search control, and the coverage and favorites controls are shown
  And the filter row sits directly below the presentation switch

Scenario: Create action collapses on scroll and hides with a sheet
  Given no sheet is open and the user is scrolling down the offer list
  When the create action is rendered
  Then a single floating control shows its label and icon at rest and collapses to its icon while scrolling down
  And it expands again on upward scroll
  Given a supporting sheet is open
  When the create action would be shown
  Then it is hidden
  And it never overlaps the action bar or the navigation surface

Scenario: Detail surface presents resolved text and canonical actions
  Given an offer is opened from a card or a feed page
  When the detail surface is rendered
  Then the image, a resolved distance and opening time, and text labels for every tag are shown
  And one full-width primary directions action is shown with the remaining canonical actions in one row or in a two-column group when captions cannot fit
  And promoted or reported status is stated in text
  And no raw latitude or longitude value appears

Scenario: Search entries apply immediately
  Given the search surface is open with recent queries and saved filter presets
  When the user selects a recent query or a preset
  Then the results update immediately
  And the user remains on the search surface
  When the user chooses to persist the current filters
  Then the filters are saved as a preset

Scenario: Filtered empty state offers two recoveries
  Given a filtered search returned no offers
  When the empty surface is rendered below the top controls
  Then the reason is stated in text
  And both Clear filters and Widen search actions are available
  And loading, error and offline states remain reachable with retry

Scenario: Layout holds in dark appearance and large text
  Given the device is in dark appearance with dynamic color active and font scale set to 200 percent
  When any surface governed by this spec is rendered
  Then every control keeps the touch target and separation required by `APP.ACCESSIBILITY.UX.001`
  And no caption or label clips or overlaps another control
  And all colors come from the active roles
  And motion resolves immediately when Remove animations is enabled
```

## Example Inputs/Outputs
- Example input: an immersive page with directions, favorite, comments, availability and report actions on a phone in portrait.
- Expected output: one full-bleed offer photo with a floating vertical action rail carrying favorite, directions, availability up and down with their counts, and report; directions is the only accented control.
- Example input: the same page in a short landscape viewport at 200 percent text.
- Expected output: the rail collapses to icon controls with accessible names; every action keeps its canonical announced name, role and state.
- Example input: the user switches from Feed to Map with an active query and a 1.5 km coverage value.
- Expected output: both labelled options are visible, Map is selected, and query and coverage are unchanged.
- Example input: a filtered search with no results.
- Expected output: a textual reason with Clear filters and Widen search actions below the top controls.
- Example input: an offer whose location is known only approximately.
- Expected output: resolved location text is shown; no raw coordinates appear anywhere on the surface.

## Edge Cases
- A long localized `Widen search` or `Clear filters` label at 200 percent font scale.
- A short viewport where captions cannot fit beside the navigation surface.
- More than four actions exposed by an offer; the canonical order is preserved inside the disclosure.
- A create action that collapses while a sheet is opening, or expands while a sheet is closing.
- Dynamic color changes mid-session while a supporting surface is open.
- Remove animations toggled while an action disclosure is expanding.
- A reported or promoted offer with no image, where the text status still conveys state.
- An offer whose distance cannot be resolved; no coordinate value replaces the missing text.

## Non-Functional Constraints
- Behavior, copy semantics, coordinate privacy, navigation, modality and feedback rules from the referenced specs remain unchanged.
- Only the active Material 3 roles and one bundled typeface are used; no second accent, typeface, shadow or shape language is introduced.
- No raw latitude or longitude value is presented on any surface governed by this spec.

## Related Specs
- `OFFERS.ACTIONS.LABELS.001`
- `OFFERS.UX.002`
- `OFFERS.FEED.IMMERSIVE.001`
- `OFFERS.MODE.SWITCH.001`
- `OFFERS.FILTER.SIMPLIFICATION.001`
- `OFFERS.NAV.ADD.001`
- `OFFERS.DETAIL.ACTIONS.001`
- `OFFERS.SEARCH.RECENTS.001`
- `OFFERS.EMPTY.001`
- `APP.PLATFORM.CHROME.001`
- `APP.ACCESSIBILITY.UX.001`
- `APP.ADAPTIVE.UX.002`
- `APP.THEME.001`
