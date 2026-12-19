Feature: Application shell and session-aware landing
  As a user
  I want consistent app navigation on startup
  So that I can access all sections quickly

  Scenario: App starts with sign-in and guest-browse choices when no session exists
    Given the DealsSeeker mobile application is launchable
    And there is no active authenticated session
    When the user starts the application
    Then the main navigation shows My Account, Offers, and Suggestions
    And the first interactive view offers both Login and a read-only "Browse nearby without an account" entry point

  Scenario: App starts at Offers when session exists
    Given the DealsSeeker mobile application is launchable
    And there is an active authenticated session
    When the user starts the application
    Then Offers is the first visible view
    And the Feed presentation is selected in the Offers controls

  Scenario: Guest browse starts a read-only session at Offers
    Given the DealsSeeker mobile application is launchable
    And there is no active authenticated session
    When the user selects "Browse nearby without an account" at startup
    Then the read-only Offers view is the first visible view
    And no authenticated user session is created
    And the guest state is plainly indicated

  Scenario: Guest contribution prompts sign-in without losing context
    Given a guest is viewing Offers with an active query and coverage radius
    When the guest attempts to favorite, vote, comment, report or add an offer
    Then a sign-in prompt is shown
    And the query, coverage radius, presentation mode and open offer are preserved

  Scenario: Sign-in from a guest context returns to the prior context
    Given a guest was prompted to sign in from an Offers context with an active query
    When the guest signs in successfully
    Then the prior Offers context is restored

  Scenario: App starts with sign-in and guest-browse choices when persisted session is expired
    Given the DealsSeeker mobile application is launchable
    And there is a persisted authenticated session on device
    And the persisted session is expired
    When the user starts the application
    Then the persisted session is cleared
    And the first interactive view offers both Login and the read-only "Browse nearby without an account" entry point

  Scenario: Suggestions and offer report successful submit redirects to Offers
    Given the user is authenticated
    And the user is in Suggestions view or an offer-scoped report overlay
    When the user submits with valid data
    And the response is successful with no errors
    Then the success confirmation is perceivable before the redirect
    And the app redirects to Offers view

  Scenario: User leaves before the delayed success redirect
    Given a successful submission has produced a confirmation and a pending delayed redirect
    When the user navigates to another destination before that redirect occurs
    Then the pending redirect is cancelled
    And the user's chosen destination remains visible

  Scenario: No duplicate presentation control in the Offers hero
    Given the user is authenticated
    And the user is on the Offers view without an open overlay
    When the Offers hero area is rendered
    Then no presentation control is displayed in the hero area

  Scenario: Android back closes an open overlay first
    Given an overlay or bottom sheet is open on any view
    When the user invokes the system back gesture or back button
    Then the overlay or sheet is closed
    And the underlying view remains visible

  Scenario: Android back returns to Offers from another view
    Given the user is authenticated
    And the app is running on an Android device
    And the user is on a view other than Offers with no overlay open
    When the user invokes the system back gesture or back button
    Then the Offers view is visible
    And the application remains open

  Scenario: Android back from Offers asks for exit confirmation
    Given the user is on the Offers view with no overlay open
    When the user invokes the system back gesture or back button
    Then an exit confirmation is shown
    When the user confirms
    Then the application leaves the foreground
    When the user cancels
    Then the Offers view remains visible

  Scenario: Android back returns from a destination opened in the immersive feed
    Given the user is authenticated
    And the app is running on an Android device
    And the user is on the immersive offers feed
    When the user opens My Account or Suggestions from the shared navigation, an offer report overlay, or Add Offer from the create action
    And the user invokes the system back gesture or back button
    Then the immersive offers feed is visible again
    And the application remains open

  Scenario: All views share the same footer
    Given the user is authenticated
    And the user is on a standard view
    When the footer is rendered
    Then it displays Offers, Favorites, Search, Suggestions and My Account in that order
    And each destination uses an icon from the same authored monochrome set
    And the footer is present on every primary full-screen view
    And the footer is not rendered on a modal, sheet or confirmation surface
    And at most one destination is highlighted at a time
    And opening an overlay highlights only the option that opened it
    And selecting Offers opens the standard offers view
    And selecting Favorites opens the Favorites destination
    And selecting Search opens the Search panel over Offers with its title and close action
    And no create-offer destination is displayed in the footer
    And no presentation-switch destination is displayed in the footer
    And no back control is displayed in any view

  Scenario: Immersive view uses the same footer
    Given the user is authenticated
    And the user is on the immersive offers feed
    When the footer is rendered
    Then it displays the same five destinations as the standard view: Offers, Favorites, Search, Suggestions and My Account
    And selecting Offers keeps the current presentation selected
    And no presentation-switch destination is displayed in the footer

  Scenario: Mobile footer spans the full screen width
    Given the user is authenticated
    And the user is on a mobile viewport
    When the shared footer is rendered
    Then it spans the full width of the screen
    And all five destinations are fully visible inside the footer
    And the options are evenly distributed across the footer

  Scenario: Mobile footer labels wrap to two centered lines
    Given the user is authenticated
    And the user is on a mobile viewport
    And at least one footer option has a label too long for a single line
    When the shared footer is rendered
    Then the long label wraps to at most two lines
    And every label is centered beneath its icon
    And no label is truncated with an ellipsis

  Scenario: Selected presentation persists across other views
    Given the user is authenticated
    And the user has selected the Map presentation in the Offers controls
    When the user opens Suggestions and returns to Offers
    Then the Map presentation is still selected
    And the mode remains for the current session

  Scenario: Create action is a single floating action button
    Given the user is authenticated
    And the user is on any standard view
    When a create-offer action is rendered
    Then exactly one create-offer floating action button is available
    And selecting it opens the Add Offer view

  Scenario: My Account includes instant language and theme controls
    Given the user is authenticated
    When the user opens My Account
    Then a language-change control is visible
    And a theme-change control is visible
    And selecting a language or theme option applies immediately in the current view

  Scenario: Startup splash is displayed before first interactive view
    Given the DealsSeeker mobile application is launchable
    When the user starts the application
    Then a branded splash screen is shown for about 2 seconds
    And the splash screen uses startup animation and smooth exit transition
    And the first view becomes interactive after splash exit

  Scenario: Blocking loading overlay appears while required data is loading
    Given the user is on a view that is waiting for required data
    When a required request is in progress
    Then an animated loading overlay is visible
    And interaction with the underlying view is blocked
    And when loading finishes the overlay disappears

  Scenario: Startup shows loading before offers or the no-offers message
    Given the authenticated user has just left the splash screen
    When the Offers view performs its initial location resolution and search
    Then the blocking loading state is visible immediately
    And when it completes the offers are displayed or the no-offers message is shown

  Scenario: One stable loading indicator in the feed
    Given the immersive offers feed is loading
    When a blocking loading state is active
    Then only one loading indicator is visible at the shell's fixed root position
    And no second inline progress indicator runs after it
    And the indicator does not change position between loading stages

  Scenario: Standard tab destinations show a Material 3 app bar
    Given the user is authenticated on a standard tab destination
    When the shell chrome is rendered
    Then a Material 3 app bar is rendered without visible title text
    And the destination name is announced to assistive technology
    And the app bar exposes the destination's actions
    And no platform-native header exception applies

  Scenario: Immersive presentation stays headerless under the app bar policy
    Given the user is authenticated and switches to the immersive offers feed
    When the shell chrome is rendered
    Then no app bar is rendered for the immersive presentation
    And only the immersive top bar remains

  Scenario: Material 3 app bar preserves touch and reading-size floors
    Given the Android font scale is set to 200 percent
    And a standard tab destination has an action
    When the Material 3 app bar is rendered
    Then the action keeps a 48 by 48 dp target and its name, role and state
    And the announced destination name remains available without clipping

  Scenario: The first search never blocks another destination
    Given the user opens the app on the Offers destination
    When the initial search is still running
    Then the Offers destination shows a content skeleton
    And no blocking overlay covers the shared footer
    And moving to another destination is not blocked by the Offers search

  Scenario: A later search from an empty result set shows the skeleton
    Given the Offers destination shows the no-offers state
    When a new search is applied and is still running
    Then the Offers destination shows a content skeleton
    And the no-offers state is not presented until the search completes

  Scenario: The feed loading skeleton previews the offer photo
    Given the Offers destination is loading offers with no standing results
    And the immersive feed presentation is active
    When the loading presentation is shown
    Then the full-bleed photo area shows a skeleton placeholder
    And the action rail shows skeleton controls
    And the description area shows skeleton text lines
    And the Feed/Map switch, the filter pills and the create action keep their loaded positions

  Scenario: The map loading skeleton previews the map and the offer list
    Given the Offers destination is loading offers with no standing results
    And the standard map presentation is active
    When the loading presentation is shown
    Then the map slot shows a skeleton placeholder
    And the offer list area shows skeleton offer cards
    And the Feed/Map switch, the filter pills and the create action keep their loaded positions

  Scenario: Reopening the app revalidates the Offers result set
    Given the Offers destination shows a standing result set
    When the application returns to the foreground on the Offers destination
    Then the Offers destination re-runs the active search
    And the content skeleton is presented until the search completes
    And the query, coverage radius, filters and presentation mode are preserved
    And the fresh result set or the matching state is presented when it completes

  Scenario: Closing a footer destination presents the standing Offers result set
    Given the Offers destination shows a standing result set
    When the user opens Favorites, Search or Suggestions from the footer
    And the user closes it without applying a search
    Then no new offers search shall run
    And the standing result set, query, coverage radius, filters and presentation mode shall be preserved

  Scenario: Pulling down stretches the Offers surface and refreshes on release
    Given the Offers destination shows a standing result set in the Feed or Map presentation
    When the user holds a press and pulls down
    Then the presented surface shall stretch elastically, travelling less than the finger
    When the user releases beyond the pull distance threshold
    Then the surface shall spring back to rest and the offers shall refresh
    When the user releases below the threshold
    Then the surface shall spring back without refreshing

  Scenario: The pull-to-refresh starts from the top-middle zone
    Given the Offers destination shows a standing result set in the Feed or Map presentation
    When the user holds a press in the top-middle zone below the header controls and pulls down
    Then the presented surface shall stretch elastically even where the underlying photo, map, overlay or offer card would otherwise take the touch
    And releasing beyond the pull distance threshold shall refresh the offers

  Scenario: The create action belongs to the Offers destination
    Given the user is on the Offers destination
    When the shell chrome is rendered
    Then an extended create action is shown above the shared footer
    And no create action is shown on Favorites, Search, Suggestions or My Account

  Scenario: The shared footer is a floating pill with a transparent surround
    Given the user is signed in and any primary full-screen view is shown
    When the shared footer is rendered
    Then it is presented as a floating pill inset from the screen edges with fully rounded corners
    And a shadow surrounds it and the transparent surround shows the view behind
    And the five destinations, their labels and the active indicator are unchanged
