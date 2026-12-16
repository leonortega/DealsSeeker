# Spec: `OFFERS.MODE.SWITCH.001`

## Metadata
- **Title**: Explicit Feed/Map presentation switch
- **Version**: `v1.7`
- **Status**: Approved
- **Context/View**: Offers View (standard and immersive presentations)
- **Priority**: High

## Purpose
Let the user choose the offers presentation explicitly from the Offers header, instead of hiding a mode toggle among navigation destinations.

## Preconditions
- User is authenticated and in the Offers section.
- The active query, coverage radius, and favorites filter are established.

## Trigger
- The user selects a presentation option in the Offers header.

## Requirements
- `OFFERS.MODE.SWITCH.001-R1`: The Offers header shall present a mode control with exactly two options, `Feed` and `Map`.
- `OFFERS.MODE.SWITCH.001-R2`: Selecting `Feed` shall display the immersive full-screen offer feed; selecting `Map` shall display the standard offers view with the map for the current context.
- `OFFERS.MODE.SWITCH.001-R3`: In both presentations and their loading states, the mode control shall present the reference segmented design of `APP.M3E.001-R11`: a mint track narrower than the content column, the selected segment filled orange, an amp stories icon for `Feed` and a location pin icon for `Map` beside their labels. When no offers are shown — the empty, filtered-empty (no-results), error, offline and no-position standing states — the mode control shall not be presented at all, since there is no offers view to switch between; the reported-offer state, which presents an offer, keeps the mode control.
- `OFFERS.MODE.SWITCH.001-R4`: The presentation chosen as the default view in Settings shall persist across restarts and shall be selected on cold start (`Feed` when never chosen); the header switch shall change the presentation for the current session only, without changing the saved default.
- `OFFERS.MODE.SWITCH.001-R8`: The Settings view shall offer a Default view control with exactly the `Feed` and `Map` options; selecting one shall save it as the default view and switch the current Offers presentation immediately.
- `OFFERS.MODE.SWITCH.001-R5`: Switching mode shall preserve the active query, coverage radius, and favorites filter.
- `OFFERS.MODE.SWITCH.001-R6`: The mode control shall expose its role and the selected option to assistive technology.
- `OFFERS.MODE.SWITCH.001-R7`: The mode control shall not be presented as a navigation destination in the bottom navigation.
- `OFFERS.MODE.SWITCH.001-R9`: Switching presentation shall preserve the view context within each presentation (the map camera position and the feed offer position) alongside the filters of R5, and shall present the selected presentation immediately, without a loading or blank intermediate state.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Switch from Feed to Map
  Given the immersive offer feed is active
  When the user selects the Map option in the Offers header
  Then the standard offers view is displayed
  And the map is shown for the current offers and location context

Scenario: Switch from Map to Feed
  Given the standard offers view is active
  When the user selects the Feed option in the Offers header
  Then the immersive offer feed is displayed

Scenario: Switching mode preserves active filters
  Given the current query is "coffee" with a 1000 meter radius and favorites only enabled
  When the user switches presentation mode
  Then the query, radius, and favorites filter remain active
  And the results reflect the same filters in the new presentation

Scenario: Switching presentation preserves view context without a loading state
  Given the user moved the map camera and paged the feed to an offer
  When the user switches presentation and switches back
  Then the map camera position and the feed offer position are unchanged
  And each switch presents its presentation immediately without a loading state

Scenario: Mode persists within the session
  Given the user selected the Map presentation
  When the user navigates to another destination and returns to Offers
  Then the Map presentation is still selected

Scenario: Cold start defaults to Feed
  Given the application starts with an authenticated session
  When the Offers view is first displayed
  Then the Feed presentation is selected

Scenario: Saved default view applies on cold start
  Given the user chose Map as the default view in Settings
  When the application restarts and the Offers view is first displayed
  Then the Map presentation is selected

Scenario: Choosing a default view switches immediately
  Given the user is on the Settings view
  When the user selects Map in the Default view control
  Then Map is saved as the default view
  And the Offers presentation switches to Map immediately

Scenario: Mode control is accessible
  Given the Offers header is displayed
  When the mode control is rendered
  Then each option exposes its role and selected state to assistive technology

Scenario: No mode control when no offers are shown
  Given the Offers view stands in an empty, filtered-empty, error, offline or no-position state with no offers displayed
  When the state is rendered in either presentation
  Then no Feed/Map mode control is presented
  And the state's own recovery action remains available
```

## Example Inputs/Outputs
- Example input: user taps `Map` in the header mode control.
- Expected output: standard offers view with map, query `coffee` and radius 1000 m still applied.

## Edge Cases
- Localized mode labels longer than the English text.
- Switching mode while a search is in flight.
- Dark theme active while switching.

## Non-Functional Constraints
- The control shall be reachable with one tap and meet the control-size floors of `APP.ACCESSIBILITY.UX.001`.

## Related Specs
- `APP.SHELL.002`
- `OFFERS.EMPTY.001`
- `OFFERS.GUEST.001`
- `OFFERS.FILTER.SIMPLIFICATION.001`
- `APP.BRAND.001`
- `APP.SHELL.005`
- `OFFERS.FEED.IMMERSIVE.001`
- `OFFERS.SEARCH.001`
- `APP.SHELL.001`
- `APP.LOCALIZATION.001`
- `APP.ACCESSIBILITY.UX.001`
- `APP.HELP.001`
- `APP.ONBOARD.001`
- `OFFERS.UX.003`
