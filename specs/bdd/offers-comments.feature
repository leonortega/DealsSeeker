Feature: Offer comments
  As an authenticated user
  I want to read and publish comments on an offer
  So that I can share timely plain-text information about the deal

  Scenario: Comments action is available in the immersive offer panel
    Given an authenticated user views an offer in the immersive feed
    When the user inspects the offer action panel
    Then a comments action shall be available above the favorite action

  Scenario: Comments action is available in the offer detail view
    Given an authenticated user opens an offer in the offer detail view
    When the user inspects the offer actions
    Then a comments action shall be available after the directions action

  Scenario: Comments action is available in the offer list card
    Given an authenticated user views an offer card in the offers list
    When the user inspects the card actions
    Then a comments action shall be available after the favorite action and the directions action

  Scenario: User opens the comments section
    Given an authenticated user views an offer
    When the user selects the comments action
    Then the comments section for that offer shall be shown
    And each existing comment shall show the author name, author avatar, body, and timestamp

  Scenario: User publishes a comment
    Given an authenticated user has the comments section open for an offer
    When the user types a comment body and publishes it
    Then the comment shall be saved for that user and offer
    And the comment shall be shown in the comments list

  Scenario: User publishes an empty comment
    Given an authenticated user has the comments section open for an offer
    When the user publishes without entering a body
    Then the comment shall not be published
    And the comments section shall show a recoverable validation state

  Scenario: Offer has no comments
    Given an authenticated user opens the comments section for an offer without comments
    Then the comments section shall show a non-error empty state

  Scenario: Comments fail to load
    Given an authenticated user opens the comments section for an offer
    And comments cannot be loaded
    Then the comments section shall show a recoverable error state

  Scenario: Immersive comments action matches the classic view styling
    Given an authenticated user views an offer in the immersive feed
    When the user inspects the offer action panel
    Then the comments action shall use the same colors and button styling as the offer actions of the classic offers view

  Scenario: Comment body counter tracks typing and stops at 120
    Given an authenticated user has the comments section open for an offer
    When the user types 10 characters into the comment body
    Then the counter shows "10/120"
    When the body reaches 120 characters
    Then the input accepts no further characters
    And the counter shows "120/120"

  Scenario: The comments surface rises from the bottom to just below the top
    Given an authenticated user opens the comments section for an offer
    Then the comments surface enters from the bottom of the window with an animation
    And it stops just below the top of the window with rounded top corners
    And a grabber line is centered at its top edge
    And its top app bar shows the section title and a close action
    When the user activates the close action
    Then the surface leaves towards the bottom and the offer stays open

  Scenario: Dragging the top app bar down past the threshold dismisses the surface
    Given an authenticated user has the comments section open for an offer
    When the user drags the top app bar down past the dismissal threshold
    Then the surface follows the drag and leaves towards the bottom with an animation
    And the offer stays open

  Scenario: A short drag returns the surface to rest
    Given an authenticated user has the comments section open for an offer
    When the user drags the top app bar down and releases before the dismissal threshold
    Then the surface returns to its resting position
    And the comments section stays open

  Scenario: The empty state is centered
    Given an authenticated user opens the comments section for an offer without comments
    Then the empty state is centered in the comments list area

  Scenario: The composer grows and stays above the keyboard
    Given an authenticated user has the comments section open for an offer
    Then the composer presents the input on a coloured filled background with no avatar beside it
    And the live counter is at the left below the input
    When the user focuses the input and the keyboard opens
    Then the composer stays flush above the keyboard
    When the body wraps onto another line
    Then the input grows by that line
    And the keyboard offers a send action instead of a separate publish button
    When the user activates the keyboard send action with a non-empty body
    Then the comment is published

  Scenario: Owner actions appear only on the user's own comments
    Given an authenticated user opens the comments section
    And the list contains one comment by that user and one by another user
    Then only the user's own comment offers Edit and Remove
    And the other user's comment offers neither

  Scenario: The owner edits a comment
    Given the user's own comment is shown
    When the user selects Edit
    Then the comment body is loaded into the composer
    When the user changes the body and activates the keyboard send action
    Then the comment is replaced with the new body
    And no second comment is added
    When the user selects Edit again on that comment
    Then editing is cancelled and the composer is cleared

  Scenario: The owner removes a comment
    Given the user's own comment is shown
    When the user selects Remove
    Then the comment is deleted and dropped from the list

  Scenario: Comments loading, empty and failed states are presented in the sheet
    Given the user opens the comments of an offer
    When the comments are still loading
    Then skeleton rows preview the list and no blank band is presented
    When the load completes with no comments
    Then the illustrated empty state is presented
    When a load fails
    Then the failure is stated in the sheet with a retry action
    And activating retry loads the comments
