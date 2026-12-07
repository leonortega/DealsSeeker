Feature: Expressive offer discovery layout
  As a deal hunter
  I want a self-explanatory, expressive discovery path
  So that I can act on a nearby offer, search and recover without ambiguity

  Scenario: Immersive feed shows one grouped action bar
    Given an offer is displayed in the immersive presentation on a phone in portrait
    When the offer actions are rendered
    Then they appear together in one floating vertical action rail overlaid on the offer photo
    And directions is the only accented control
    And no second action surface is rendered

  Scenario: Action labels adapt to available space
    Given the immersive feed is rendered on a wide viewport
    When the action rail is shown
    Then each action shows a visible caption under its glyph
    Given the viewport is narrow or the system text size is at least 150 percent
    When the action rail is shown
    Then the actions are icon controls carrying accessible names
    And every action remains independently tappable and labelled for assistive technology

  Scenario: Presentation switch keeps discovery context
    Given the user has a query, a coverage value and a position in the feed
    When the user switches between Feed and Map
    Then exactly two labelled options are shown with the active one selected
    And the query, coverage, favorites scope and feed position are preserved

  Scenario: Coverage and favorites share one inline filter row
    Given the Offers view is displayed in either presentation
    When the filter row is rendered
    Then the coverage summary chip and the favorites control appear together directly below the presentation switch
    When the coverage summary chip is selected
    Then the Search destination opens
    And the one distance control there offers all five distances
    And a selection applies immediately without opening a nested sheet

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
    And one full-width primary directions action is shown with the remaining canonical actions in one row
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
    Then every control keeps a 48 by 48 dp target and 8 dp separation
    And no caption or label clips or overlaps another control
    And all colors come from the active roles
    And motion resolves immediately when Remove animations is enabled
