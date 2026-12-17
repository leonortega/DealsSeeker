# Spec: `OFFERS.SEARCH.VISIBILITY.001`

## Metadata
- **Title**: Reported and Unavailable Offer Visibility Filters
- **Version**: `v1.0`
- **Status**: Approved
- **Context/View**: Offers View (Search destination)
- **Priority**: Medium

## Purpose
Let the user include or exclude reported offers and unavailable offers from search results, both included by default, and keep that selection with the saved filters.

## Preconditions
- The Search destination is displayed over the Offers context.
- Offers carry report status and availability feedback counts.

## Trigger
- The filter controls on the Search destination are rendered, or the user changes either visibility filter.

## Requirements
- `OFFERS.SEARCH.VISIBILITY.001-R1`: The Search destination shall present two labelled visibility filters, `Show reported` and `Show unavailable`, each on by default.
- `OFFERS.SEARCH.VISIBILITY.001-R2`: While its filter is on, the search results and map markers shall include the offers that filter governs; while it is off, they shall exclude them.
- `OFFERS.SEARCH.VISIBILITY.001-R3`: An offer shall be treated as reported when it has at least one registered report, and as unavailable when its negative availability feedback outnumbers its positive availability feedback; an equal number of both shall count as available.
- `OFFERS.SEARCH.VISIBILITY.001-R4`: Changing either filter shall apply immediately to the offer list and the map markers, without changing the query, the coverage distance or the favorites-only selection.
- `OFFERS.SEARCH.VISIBILITY.001-R5`: The filters shall use Material 3 switch controls with localized labels, shall announce their name and on/off state to assistive technology, and shall keep a touch target of at least 48 by 48 dp.
- `OFFERS.SEARCH.VISIBILITY.001-R6`: Both selections shall be saved with a filter preset and restored when that preset is applied, as defined by `OFFERS.SEARCH.RECENTS.001`.
- `OFFERS.SEARCH.VISIBILITY.001-R7`: Dismissing the Search destination without applying changes shall preserve the current selections, as defined by `OFFERS.SEARCH.001-R26`.
- `OFFERS.SEARCH.VISIBILITY.001-R8`: When excluding offers leaves no matches, the view shall show the existing empty or no-results state and keep the visibility filters reachable so the user can change them.
- `OFFERS.SEARCH.VISIBILITY.001-R9`: The filters shall not display or expose raw coordinates or internal identifiers.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Both visibility filters start on
  Given the Search destination has just been opened
  When the visibility filters are rendered
  Then Show reported is on
  And Show unavailable is on
  And the results include reported offers and unavailable offers

Scenario: Hiding reported offers updates results and map markers
  Given search results include a reported offer
  And both visibility filters are on
  When the user turns Show reported off
  Then reported offers shall be absent from the list
  And businesses whose only matches are reported shall be absent from the map markers
  And the query, coverage distance and favorites-only selection shall not change

Scenario: Hiding unavailable offers updates results and map markers
  Given search results include an offer whose negative availability feedback outnumbers its positive feedback
  When the user turns Show unavailable off
  Then that offer shall be absent from the list and the map markers
  And offers with equal positive and negative feedback shall remain

Scenario: Turning a visibility filter back on restores its offers
  Given Show reported is off
  And the current search excluded reported offers
  When the user turns Show reported on
  Then reported offers shall be included in the returned results again

Scenario: Visibility filters are saved with a preset
  Given the user turned Show unavailable off
  When the user saves the current filters and later applies that preset
  Then Show unavailable shall be off again
  And the search shall exclude unavailable offers

Scenario: Dismissing the Search destination keeps the visibility selection
  Given the user turned Show reported off
  When the user dismisses the Search destination without applying changes
  Then the Offers context shall be restored
  And Show reported shall still be off when the Search destination is reopened

Scenario: Excluding every match shows the empty state
  Given the current results become empty after both visibility filters are changed
  When the list and map are rendered
  Then the empty or no-results state shall be shown
  And both visibility filters shall remain reachable

Scenario: Assistive technology reads each visibility filter
  Given the visibility filters are displayed
  When assistive technology reads them
  Then each filter shall announce its name
  And each filter shall announce whether it is on or off
```

## Example Inputs/Outputs
- Example input: the user opens the Search destination with default filters.
- Expected output: `Show reported` and `Show unavailable` are both on, and the results include reported and unavailable offers.
- Example input: the user turns `Show reported` off with a 1500 m radius and the query `coffee`.
- Expected output: the query and radius stay as they are, and the list and markers no longer include reported offers.
- Example input: the user saves a preset with `Show unavailable` off and applies it later.
- Expected output: `Show unavailable` is off again and unavailable offers are excluded.

## Edge Cases
- An offer has no availability feedback — it stays included because it is not unavailable.
- Positive and negative availability feedback are equal — the offer stays included.
- Both filters are off and no offers remain — the empty or no-results state is shown with both filters reachable.
- A long localized label at 200 percent text size — the switch row reflows without covering another control.
- The user changes a filter while a search is in flight — only the latest selection's results are shown, as defined by `APP.SEARCH.INTERACTION.001`.

## Non-Functional Constraints
- Changing either filter should not noticeably delay list or map rendering.
- No raw latitude or longitude value shall be displayed or returned by the filters.
- EN/ES parity is preserved for both labels.

## Related Specs
- `OFFERS.SEARCH.001`
- `OFFERS.SEARCH.RECENTS.001`
- `OFFERS.REPORTED.DEMOTION.001`
- `OFFERS.LIST.ACTIONS.001`
- `APP.SEARCH.INTERACTION.001`
- `APP.ACCESSIBILITY.UX.001`
- `APP.LOCALIZATION.001`
