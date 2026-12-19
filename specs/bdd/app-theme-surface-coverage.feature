Feature: Full surface coverage in dark theme
  As a user who prefers dark theme
  I want every surface to follow the theme
  So that no bright gaps break the experience

  Scenario: Dark theme has no white content gaps
    Given the dark theme is active
    When the user opens My Account, Suggestions, Reports, Favorites, Add Offer or Offers
    Then the scrollable content area uses the dark theme background
    And the gaps between cards are dark

  Scenario: Theme switch repaints existing surfaces
    Given the user is on a standard view in the light theme
    When the user switches to the dark theme
    Then the content area and card gaps update without a restart

  Scenario: Cards keep their own surfaces
    Given the dark theme is active
    When a card or panel is displayed
    Then it keeps its card, panel or panel-alt color role
    And text keeps its theme ink color

  Scenario: Immersive state panels have a dark backdrop
    Given the dark theme is active and the immersive feed is displayed
    When a no-results panel appears above the feed
    Then the area behind the panel uses the fixed plum presentation
    And no light navigator surface shows through

  Scenario: Dark fields, chips and navigation carry no light surfaces
    Given the dark theme is active
    When Login, Offers, Add Offer or My Account is displayed
    Then text fields use the tonal charcoal fill with a dark green mint leading chip
    And chips, pills and the segmented track use dark green or dark peach containers with light text
    And the footer pill is charcoal with an orange selected indicator
    And no cream field fill, pale mint chip or white pill remains

  Scenario: Dark map surface
    Given the dark theme is active
    When the standard Offers presentation shows its map
    Then the map tiles and labels use the dark map style
    And business pins are orange, promoted pins stay red and the user location marker is blue
    And the offer cards below use dark surfaces with light text and dark-container tags

  Scenario: Map surfaces follow the app appearance, not the Android system appearance
    Given the device system appearance is dark
    And the user has selected the light appearance in app settings
    When the standard Offers presentation shows its map or the Add Offer mini-map is shown
    Then the map tiles and labels use the light appearance
    Given the device system appearance is light
    And the user has selected the dark appearance in app settings
    When the same map surfaces are shown
    Then the map tiles and labels use the dark appearance

  Scenario: Dark authored backdrop replaces the light artwork
    Given the dark theme is active
    When any view but the immersive feed is displayed
    Then muted orange and green organic shapes show over the deep charcoal background
    And the light cream backdrop artwork does not show through
