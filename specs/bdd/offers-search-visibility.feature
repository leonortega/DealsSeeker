Feature: Reported and unavailable offer visibility filters
  As a user searching for deals
  I want to include or exclude reported and unavailable offers
  So that I can decide whether those offers appear in my results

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
    Then reported offers are absent from the list
    And businesses whose only matches are reported are absent from the map markers
    And the query, coverage distance and favorites-only selection do not change

  Scenario: Hiding unavailable offers updates results and map markers
    Given search results include an offer whose negative availability feedback outnumbers its positive feedback
    When the user turns Show unavailable off
    Then that offer is absent from the list and the map markers
    And offers with equal positive and negative feedback remain

  Scenario: Turning a visibility filter back on restores its offers
    Given Show reported is off
    And the current search excludes reported offers
    When the user turns Show reported on
    Then reported offers are included in the returned results again

  Scenario: Visibility filters are saved with a preset
    Given the user turned Show unavailable off
    When the user saves the current filters and later applies that preset
    Then Show unavailable is off again
    And the search excludes unavailable offers

  Scenario: Dismissing the Search destination keeps the visibility selection
    Given the user turned Show reported off
    When the user dismisses the Search destination without applying changes
    Then the Offers context is restored
    And Show reported is still off when the Search destination is reopened

  Scenario: Excluding every match shows the empty state
    Given the current results become empty after both visibility filters are changed
    When the list and map are rendered
    Then the empty or no-results state is shown
    And both visibility filters remain reachable

  Scenario: Assistive technology reads each visibility filter
    Given the visibility filters are displayed
    When assistive technology reads them
    Then each filter announces its name
    And each filter announces whether it is on or off
