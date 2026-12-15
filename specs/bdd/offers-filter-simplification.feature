Feature: Single coverage-distance control
  As a deal hunter choosing how far to search
  I want one clear control for coverage distance
  So that I can decide quickly without scanning five options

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

  Scenario: The immersive header carries both filter chips
    Given the immersive offers presentation is displayed
    When the Offers header is rendered
    Then the distance pill and the Favorites-only chip are shown in one row
    And no separate favorites and view-all tab pair is rendered
