Feature: Offer favorites and My Favorites section
  As an authenticated user
  I want to save offers and review them later
  So that I can quickly return to preferred deals

  Scenario: Favorite toggle updates saved state
    Given an authenticated user sees an offer card
    When the user taps the favorite toggle
    Then the offer is marked as saved for that user
    And saved state persists after app relaunch

  Scenario: My Favorites lists only saved offers
    Given an authenticated user has saved at least one offer
    When the user opens My Favorites
    Then all saved offers are listed
    And unsaved offers are not listed

  Scenario: My Favorites does not flash the empty state while loading
    Given an authenticated user has saved at least one offer
    When the user opens My Favorites and the saved set is still loading
    Then a loading state is presented
    And the empty state is not presented
    When the load completes
    Then the saved offers are listed

  Scenario: User removes a saved offer from My Favorites
    Given an authenticated user is on My Favorites
    And a saved offer is listed
    When the user taps remove favorite for that offer
    Then the offer is removed from the saved set
    And the offer no longer appears in My Favorites

  Scenario: User opens directions and detail from My Favorites
    Given an authenticated user is on My Favorites
    And a saved offer has a valid location
    When the user taps directions on that offer's card
    Then directions shall open for the offer location using the configured travel mode
    When the user taps the view-detail button under directions
    Then the offer detail shall be displayed

  Scenario: Unauthenticated user opens My Favorites
    Given the user is not authenticated
    When the user opens My Favorites
    Then the Login view is shown

  Scenario: My Favorites never searches with a fabricated coordinate
    Given the user opens My Favorites
    And device location is unavailable and no explicit override exists
    When the favorites list loads
    Then no offer search is executed with a substitute coordinate
    And the location-unavailable state is displayed

  Scenario: Removing a favorite offers undo in My Favorites
    Given an authenticated user is on My Favorites
    And a saved offer is listed
    When the user taps remove favorite for that offer
    Then the success message shall present one undo action
    And selecting undo shall restore the offer to the saved set and to its previous position

  Scenario: Removal without undo stands after the dwell
    Given a removal success message with an undo action is displayed
    When the dwell elapses without undo being selected
    Then the undo action shall disappear with the message
    And the offer shall remain removed

  Scenario: My Favorites actions expose canonical labels and states
    Given a saved offer is listed in My Favorites
    When assistive technology traverses that item
    Then the removal action shall announce the canonical names, roles and states
    And no surface-specific announced value shall be used

  Scenario: Favorite state is announced consistently after undo
    Given a favorite removal was undone from My Favorites
    When the restored offer is rendered on a card and in My Favorites
    Then the favorite action shall announce the same saved state on both surfaces

  Scenario: Favorite cards and list rows use Material 3 patterns
    Given an authenticated user sees an offer card and opens My Favorites
    When the card and the favorites list are rendered
    Then they shall follow Material 3 card and list-row patterns with a consistent structure
    And each action shall keep its announced name, role and state

  Scenario: Favorite suggestion chips follow a chip pattern without blocking browsing
    Given favorite suggestions are shown as chips
    When the user browses or searches the offers feed
    Then the chips shall follow a Material 3 chip pattern
    And they shall not block browsing or search flows

  Scenario: Long localized action labels keep card and row actions usable
    Given a saved offer has localized action labels longer than one word at large text scaling
    When the card and the favorites row are rendered
    Then the actions shall stay within their Material 3 patterns and remain tappable
    And no raw coordinate value shall be shown
  Scenario: Empty favorites presents the reference design
    Given the saved set is empty and the Favorites panel is open
    When the empty state is rendered in either system appearance
    Then the authored backdrop and heart illustration are presented with the empty title and hint
    And the orange browse action and the keep-exploring divider follow below
    And the bag illustration with its encouragement text closes the state
    And the panel keeps its title and close action
  Scenario: Saved list uses the standard card design with scroll indicators
    Given the saved set has more offers than the visible band shows
    When the Favorites list is rendered
    Then each saved offer is presented as a photo card with position indicator, address, distance, tags and availability
    And the authored backdrop colors show around the cards without the empty-state illustrations`n    And a scroll-edge indicator pill shows at the band edge toward the hidden offers
    And selecting a row keeps its checked indicator until another row is selected
  Scenario: A failed favorites load presents the illustrated error state
    Given an authenticated user opens My Favorites
    When loading the saved set fails
    Then the illustrated error state is presented over the authored backdrop with a retry action
    And the empty state is not presented
    When the user retries and the load completes
    Then the saved offers are listed
