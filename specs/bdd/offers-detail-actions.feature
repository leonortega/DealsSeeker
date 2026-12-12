Feature: Offer detail interactions for directions and actions
  As a user
  I want richer interactions on offer details
  So that I can act on an offer and navigate easily

  Scenario: Tapping the detail image opens nothing
    Given an offer detail has at least one image
    When the user taps the image
    Then no image viewer opens
    And the detail sheet remains as it was

  Scenario: Comments preview opens the comments sheet
    Given the user is on the detail sheet for an offer with comments
    When the comments section renders
    Then the most recent comment is previewed
    When the user selects See all
    Then the comments sheet opens for that offer

  Scenario: User opens configured directions from detail view
    Given an offer detail has a valid location
    And directions mode is set to car
    When the user taps the directions button
    Then the device default maps app opens
    And car mode is requested for that destination

  Scenario: Status badges and reported warning are mirrored into the sheet
    Given an offer carries a promoted badge and a reported badge with its warning on the feed row
    When the user opens the detail sheet for that offer
    Then the promoted and reported badges are shown in the sheet
    And the reported warning is shown with the same wording as on the feed row

  Scenario: Detail actions stay on the sheet until an explicit completion control
    Given the user is on the detail sheet for an offer
    When the user completes an inline action such as a vote or a report
    Then the sheet remains open
    And no automatic navigation occurs
    And an explicit Done or Close control ends the interaction
