Feature: Read-only guest discovery in Offers
  As an unauthenticated visitor
  I want to browse nearby offers without an account
  So that I can discover deals before deciding to sign in

  Scenario: Guest browses the feed and the map
    Given there is no active authenticated session
    And the user chose to browse nearby without an account
    When the Offers view opens
    Then the offers feed is visible read-only
    And the offers map is reachable and viewable

  Scenario: Guest uses the standard feed and map presentations
    Given a guest has chosen to browse nearby without an account
    When the Offers view opens
    Then the immersive feed is displayed with the guest indication in its header row
    And no separate guest-only offers view is displayed
    When the guest switches to the map presentation
    Then the map is displayed with the guest indication in its header row

  Scenario: Guest searches and widens the coverage area
    Given a guest is on the Offers view
    When the guest enters a search query and changes the coverage radius
    Then the offer list and map markers update for the query and radius
    And the guest remains in the read-only session

  Scenario: Guest opens offer details and photos
    Given a guest is viewing an offer in the feed or map
    When the guest opens the offer details and swipes through its photos
    Then the details and photos are displayed
    And no sign-in is required to view them

  Scenario: Guest attempt to favorite shows a sign-in message without losing context
    Given a guest is viewing offers with query "coffee" and a 1000 meter radius
    When the guest attempts to favorite an offer
    Then no favorite change is made
    And a sign-in message is shown on the status surface without an undo action
    And the query, radius, presentation mode, and open offer are preserved

  Scenario: Guest vote or report shows a sign-in message
    Given a guest is on an offer detail view
    When the guest attempts a vote or a report
    Then the action does not take effect
    And a sign-in message is shown on the status surface without an undo action

  Scenario: Guest add-offer action shows the sign-in invitation without a subtitle
    Given a guest is on the Offers view
    When the guest selects the add-offer action
    Then a sign-in prompt is shown instead of the Add Offer view
    And the prompt carries no subtitle about the preserved context

  Scenario: Guest reads comments without a composer
    Given a guest is on an offer detail view with published comments
    When the guest opens the comments
    Then the comments are displayed without signing in
    And no comment composer is shown

  Scenario: Guest favorites destination and filter prompt sign-in without a subtitle
    Given a guest is on the Offers view
    When the guest selects the Favorites destination or the Favorites-only filter
    Then a sign-in prompt is shown instead of an empty saved or filtered state
    And the prompt carries no subtitle about the preserved context
    And no favorites data is accessed

  Scenario: Guest Account destination presents configuration instead of sign-in
    Given a guest is browsing offers
    When the guest opens the Account destination
    Then the configuration view is displayed with no leading settings button in its app bar
    And no sign-in form, profile, saved favorites, or owned offers are displayed

  Scenario: Guest signs in and returns to the prior context
    Given a guest was prompted to sign in while viewing offer "off-100" with query "coffee" and a 1000 meter radius in the immersive feed
    When the guest signs in successfully
    Then the guest session ends and an authenticated session begins
    And the immersive presentation is restored
    And the query "coffee", the 1000 meter radius, and offer "off-100" are restored

  Scenario: Guest cancels sign-in and keeps the discovery context
    Given a guest was prompted to sign in while viewing an offer with an active query
    When the guest cancels the prompt
    Then the guest session remains active
    And the query, radius, presentation mode, and open offer are unchanged

  Scenario: Guest fails sign-in and keeps the discovery context
    Given a guest was prompted to sign in while viewing an offer with an active query
    When the guest submits invalid credentials
    Then the guest session remains active
    And the query, radius, presentation mode, and open offer are unchanged

  Scenario: Guest state is plainly indicated in both presentations
    Given a guest is in the Offers view
    When the standard view or the immersive feed is rendered
    Then a plain indication shows that browsing is read-only
    And the indication is centered in the header row, aligned with the help control
    And no raw latitude or longitude value is displayed

  Scenario: Guest with no offers sees the unfiltered empty guidance
    Given a guest is on the Offers view with no query and no favorites filter active
    When a search completes with no offers
    Then the unfiltered empty-state guidance is displayed in the current presentation

  Scenario: Guest direct link opens an offer read-only
    Given there is no active authenticated session
    When the guest follows a link that opens an offer detail
    Then the offer detail is displayed read-only
    And no sign-in is required to view it

  Scenario: Guest does not get an authenticated session on relaunch
    Given a guest has browsed offers without an account
    When the app is relaunched
    Then no authenticated session is restored
    And contribution actions remain gated behind sign-in
