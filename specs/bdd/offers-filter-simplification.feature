Feature: Single coverage-distance control
  As a deal hunter choosing how far to search
  I want one clear control for coverage distance
  So that I can decide quickly without scanning five options

  Scenario: One coverage control on the Search destination
    Given the Search destination is displayed
    When the filter controls are rendered
    Then one control shows the current coverage distance
    And the five supported distances are not shown simultaneously

  Scenario: Offers header shows a distance summary instead of a control
    Given the Offers view is displayed in either presentation
    When the filter row is rendered
    Then the current coverage distance is shown as a summary chip
    And selecting the summary chip opens the Search destination
    And no distance-selection control is rendered on the Offers header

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
    Then the distance summary chip and the Favorites-only chip are shown in one row
    And no separate favorites and view-all tab pair is rendered
