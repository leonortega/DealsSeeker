Feature: Explicit Feed/Map presentation switch
  As a deal hunter
  I want to choose the feed or map presentation from the Offers header
  So that switching views never feels like navigating somewhere else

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

  Scenario: Mode switch presents the reference segmented design
    Given either Offers presentation is displayed
    When the mode control is rendered
    Then it shows a mint track narrower than the content column
    And the selected segment is filled orange
    And Feed carries an amp stories icon and Map carries a location pin icon beside their labels
