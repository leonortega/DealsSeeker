# Spec: `OFFERS.LAYOUT.001`

## Metadata
- **Title**: Offers View Layout Composition
- **Version**: `v1.5`
- **Status**: Approved
- **Context/View**: Offers View
- **Priority**: High

## Purpose
Define required UI blocks for the Offers view.

## Preconditions
- User is authenticated and in the Offers section.
- The standard (non-immersive) presentation of the Offers view is displayed; the immersive full-screen feed is the default presentation per `OFFERS.FEED.IMMERSIVE.001`.

## Trigger
- Offers view is rendered.

## Requirements
- `OFFERS.LAYOUT.001-R1`: The standard Offers view shall not render an inline search field; the query input lives on the Search destination per `OFFERS.SEARCH.001-R1`, and the Offers app bar shall expose a search action that opens that destination.
- `OFFERS.LAYOUT.001-R2`: The system shall not display a `+` button near the search bar; offer creation shall be available through the single create floating action button defined by `OFFERS.NAV.ADD.001`.
- `OFFERS.LAYOUT.001-R3`: Below the filter row and above the offer list, the system shall display a map component for the current context, followed by the promoted and standard offer lists.
- `OFFERS.LAYOUT.001-R4`: The standard Offers view shall present one filter row directly under the Feed/Map control holding the current coverage radius as a toggle pill and the Favorites-only chip, rather than a distance-selection control; the complete selectable coverage control lives on the Search destination as defined by `OFFERS.FILTER.SIMPLIFICATION.001`.
- `OFFERS.LAYOUT.001-R5`: The system shall display an offers feed area rendered as a grid/list presentation component below the map area.
- `OFFERS.LAYOUT.001-R6`: On initial load before any user search, the system shall support rendering a promoted offers section per `OFFERS.FEED.PROMOTED.001`.
- `OFFERS.LAYOUT.001-R7`: Every action control in the standard Offers presentation shall have an unobstructed tap area; the shared create control shall not overlap a search or recovery action.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Offers view shows all required sections
  Given the user navigates to the Offers section
  When the Offers view loads
  Then the view shall show a search bar and no nearby plus button
  And the current coverage radius shall be visible as a toggle pill in the inline filter row
  And the search bar shall show a leading search icon inside the field
  And a map component shall be visible
  And an offers feed area shall be visible below the map area

Scenario: Initial load supports promoted section
  Given promoted offers are available
  And the user has not executed a search yet
  When the Offers view loads
  Then a promoted offers section shall be visible at the top of feed area
```

## Example Inputs/Outputs
- Example input: Navigate to Offers section.
- Expected output: All required layout blocks are visible.

## Edge Cases
- Empty offer data still shows the Offers layout without an empty-state card.

## Non-Functional Constraints
- Layout shall remain usable on small mobile screens.

## Related Specs
- `OFFERS.SEARCH.001`
- `OFFERS.MAP.001`
- `OFFERS.GRID.CARDS.001`
- `OFFERS.FEED.PROMOTED.001`
- `OFFERS.FEED.IMMERSIVE.001`
- `OFFERS.FEED.RESPONSIVE.001`
- `OFFERS.NAV.ADD.001`
- `OFFERS.FILTER.SIMPLIFICATION.001`
