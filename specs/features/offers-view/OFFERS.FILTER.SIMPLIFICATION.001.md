# Spec: `OFFERS.FILTER.SIMPLIFICATION.001`

## Metadata
- **Title**: Single Coverage-Distance Control
- **Version**: `v1.6`
- **Status**: Approved
- **Context/View**: Offers View (standard map presentation and immersive top bar)
- **Priority**: Medium

## Purpose
Provide one glanceable coverage-distance control on the Search destination and a max-distance toggle in the Offers headers, without changing search behavior.

## Preconditions
- The user is on the Search destination, reachable from the shared footer.
- A coverage distance is selected.

## Trigger
- The filter controls are rendered, or the user opens or changes the coverage distance.

## Requirements
- `OFFERS.FILTER.SIMPLIFICATION.001-R1`: The coverage distance shall be shown as one visible control on the Search panel displaying the current value; the complete set of supported distances shall be reachable from that control.
- `OFFERS.FILTER.SIMPLIFICATION.001-R2`: Selecting a distance shall apply it to the search immediately and keep the chosen value visible in the control.
- `OFFERS.FILTER.SIMPLIFICATION.001-R3`: The favorites-only control shall remain directly visible on the Offers view — as a chip beside the distance pill in both the standard and the immersive header, with no separate favorites/view-all tab pair — labeled `Favorites` while inactive and `Favorites only` while active, in the active color with the filled heart icon while active — and the query input shall remain directly visible on the Search destination.
- `OFFERS.FILTER.SIMPLIFICATION.001-R4`: The complete distance-selection control shall appear only on the Search destination; the standard Offers view and the immersive header shall show the current distance as a pill that advances to the next supported distance on each selection — 500 m, 1 km, 1.5 km, 2.5 km, 5 km — wrapping from the maximum back to the minimum, applying immediately without opening the Search destination. While the maximum is applied the pill shall use the active color with the filled navigation icon. Selecting the pill shall never open another view.
- `OFFERS.FILTER.SIMPLIFICATION.001-R5`: The control shall use Material 3 shape and color roles, meet the touch floor, and expose its current value and selected state to assistive technology.
- `OFFERS.FILTER.SIMPLIFICATION.001-R6`: Search behavior, result ordering and the supported distance values shall not change.
- `OFFERS.FILTER.SIMPLIFICATION.001-R7`: The offers list and the immersive feed shall display the offers distance in meters as defined by `OFFERS.LIST.ITEM.001` and `OFFERS.FEED.IMMERSIVE.001`; no distance chip shall be added to the Offers filter row.

## Acceptance Criteria (BDD)
```gherkin
Scenario: One coverage control on the Search destination
  Given the Search destination is displayed
  When the filter controls are rendered
  Then one control shows the current coverage distance
  And the five supported distances are not shown simultaneously

Scenario: Offers header distance pill cycles through the supported distances inline
  Given the Offers view is displayed in either presentation at 1500 m
  When the filter row is rendered
  Then the current coverage distance is shown on the distance pill
  And no distance-selection control is rendered on the Offers header
  When the user selects the distance pill
  Then the pill shows 2.5 km in the inactive color
  And offers are searched with 2.5 km
  And the Search destination is not opened
  When the user selects the distance pill again
  Then the pill shows the 5 km maximum in the active color with the filled icon
  And offers are searched with the maximum distance
  When the user selects the distance pill at the maximum
  Then the pill shows 500 m in the inactive color
  And offers are searched with 500 m

Scenario: Favorites chip labels its active state
  Given the Offers view is displayed in either presentation
  When the filter row is rendered with favorites-only off
  Then the chip reads `Favorites` in the inactive color
  When the user activates favorites-only
  Then the chip reads `Favorites only` in the active color with the filled heart icon
  And offers are searched with favorites-only applied

Scenario: Changing the distance applies immediately
  Given the current coverage distance is 1500 m
  When the user opens the control and selects 500 m
  Then the control shows 500 m
  And offers are searched with the new distance

Scenario: Other filters stay reachable
  Given the standard Offers view is displayed
  When the filter row is rendered
  Then the Favorites-only control remains directly visible
  And the query input remains directly visible on the Search destination

Scenario: Assistive technology reads the current distance
  Given a coverage distance is selected
  When the control is focused
  Then its accessible name includes the current distance
  And its selected state is announced
```

## Example Inputs/Outputs
- Example input: default 1500 m on the Search destination.
- Expected output: one control reading `Distance: 1500 m`; opening it shows 500, 1000, 1500, 2500 and 5000 m.
- Example input: the Map view shows `Within 1.5 km` in its filter row.
- Expected output: the pill toggles inline to `Within 5 km` in the active color and the offers refresh for 5 km; selecting it again restores `Within 1.5 km`. The Search destination is never opened from the pill.
- Example input: selecting 2500 m on the Search destination.
- Expected output: control reads `Distance: 2500 m`; results refresh for that radius.

## Edge Cases
- A long localized label for the control at large text sizes.
- Selecting the already-current distance.
- Changing distance while a search is in flight.
- Closing the picker without choosing.

## Non-Functional Constraints
- No new picker dependency; the expanded options stay within the presenting surface rather than opening a nested sheet.
- The selected distance uses the active M3 role colors; no second accent language is introduced.
- Localized labels and EN/ES parity are preserved.

## Related Specs
- `OFFERS.SEARCH.RECENTS.001`
- `OFFERS.SEARCH.001`
- `APP.ADAPTIVE.UX.002`
- `APP.BOTTOM_SHEET.001`
- `OFFERS.MODE.SWITCH.001`
- `OFFERS.UX.003`
