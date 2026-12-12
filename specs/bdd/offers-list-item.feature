Feature: Offer list item content and actions
  As a user
  I want complete offer cards with clear actions
  So that I can evaluate and report offer status

  Scenario: Offer list item shows required content
    Given an offer with image, description, highlighted keywords, and tags exists
    When the offer item is rendered in the list
    Then the image is visible
    And the short description is visible
    And keywords are highlighted in the description
    And tags are shown below the description
    And distance in meters from current location is shown

  Scenario: Offer list item shows required action buttons
    Given an offer item is visible in the list
    When the action area is rendered
    Then Available? label is visible
    And thumbs up with positive counter is visible
    And thumbs down with negative counter is visible
    And Report is visible

  Scenario: User can vote only once per offer
    Given the user already voted thumbs up for the displayed offer
    When the same user taps thumbs down for the same offer
    Then the second vote is rejected
    And the counters remain unchanged by the rejected vote

  Scenario: Availability buttons are disabled after user already voted
    Given the user already voted for the displayed offer
    When the offer item action area is rendered
    Then thumbs up with positive counter is visible
    And thumbs down with negative counter is visible
    And both availability buttons are disabled for the user

  Scenario: Availability buttons are enabled when user has not voted
    Given the user has not voted for the displayed offer
    When the offer item action area is rendered
    Then thumbs up with positive counter is visible
    And thumbs down with negative counter is visible
    And both availability buttons are enabled for the user

  Scenario: Selecting offer item opens configured directions
    Given an offer item has a valid location
    When the user selects the offer item destination action
    Then directions open for that location
    And the configured travel mode is selected

  Scenario: Row actions match the canonical vocabulary
    Given the same offer appears in the list, in the feed and in favorites
    When each row's action area is rendered
    Then the same labels, glyphs and relative order are used on every surface
    And any overflow sits behind a single control labelled More

  Scenario: Inline action does not force navigation
    Given an offer row is displayed in the feed
    When the user completes an inline availability vote
    Then the feed stays on the current destination
    And the row remains visible until the user explicitly navigates or closes it

  Scenario: Vote success offers one undo within the status dwell
    Given an authenticated user has not voted on an offer row
    When the user casts a thumbs up vote and it succeeds
    Then a status message is shown with at most one Undo action
    And the counters reflect the optimistic vote

  Scenario: Vote undo leaves no recorded vote
    Given a thumbs up vote is shown with an Undo action
    When the user selects Undo before the dwell ends
    Then the counters and the user's vote state are restored
    And no vote is submitted for that action

  Scenario: A user may vote again after undo
    Given a thumbs up vote was undone within its dwell
    When the same user casts a thumbs down vote on that offer
    Then the new vote is accepted
    And no duplicate vote is recorded

  Scenario: Favorite toggle can be undone from the row
    Given an authenticated user toggles a favorite from an offer row
    When the success status is shown
    Then at most one Undo action is presented on the status surface
    And selecting it restores the prior favorite state

  Scenario: Undo does not add a row action or expose coordinates
    Given an offer row has a successful vote status with an Undo action
    When the row and status surface are rendered
    Then the row still shows at most four actions
    And no raw latitude or longitude values are displayed

  Scenario: Map list rows lead with their position
    Given the Offers map presentation lists offers in display order
    When the list rows are rendered
    Then each row leads with a circular badge
    And the first badge shows 1 and each following badge shows the next position
    And the badge number is announced to assistive technology

  Scenario: Map list rows show every tag on its own line
    Given an offer in the Offers map list has several tags
    When its row is rendered
    Then the first supporting line shows the distance and the business name
    And the next line shows every tag prefixed with #
    And an offer without tags shows no tag line

  Scenario: Map list rows are offer cards
    Given the Offers map presentation lists offers
    When the list below the map is rendered
    Then each offer is a rounded card with its photo as a rounded square and position badge
    And the card shows the description, the business name after a location icon and the tags as pills
    And the card shows the distance and availability status
    And the card offers a directions action

  Scenario: The map list uses the space down to the footer
    Given the Offers map presentation has more offers than fit
    When the list is shown
    Then it extends to the shared footer
    And the create action and the status surface float above it
    And the last offer can scroll clear of them

  Scenario: Map list edge indicators follow the scroll position
    Given the Offers map list has more offers than fit
    When it is at the first offer
    Then the downward indicator is shown
    And the upward indicator is hidden
    When the user scrolls to the last offer
    Then the downward indicator is hidden
    And the upward indicator is shown
    When the user scrolls back to the first offer
    Then the upward indicator is hidden
