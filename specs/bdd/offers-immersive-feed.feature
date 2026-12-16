Feature: Immersive vertical full-screen main page feed
  As a user
  I want the main page to present offers as a vertical full-screen feed
  So that I can browse offers one at a time with left discovery controls and right action controls

  Scenario: Main page renders as vertical full-screen feed
    Given the user is on the Offers main page
    And offers are available
    When the view loads
    Then each offer occupies one full-screen page
    And the user can move vertically between offers
    And the previous grid layout is not used

  Scenario: Top bar exposes the shared Offers discovery controls
    Given the main page is displayed
    When the user views the top bar
    Then the Feed/Map presentation switch and the search control are visible
    And the distance pill and the Favorites-only control are visible in one filter row below the switch
    And entry points for the main navigation destinations are available in the shared bottom navigation

  Scenario: Offer controls remain available in side rail
    Given an offer page is displayed
    When the user views the offer
    Then favorite, directions, availability voting, and report controls are available in a vertical side rail on the right
    And the open detail control is not available
    And their existing behavior and state are preserved
    And each control uses a Material 3 button or icon-button component
    And no authored-view exception keeps a control as a custom pressable

  Scenario: Description and tags use more control
    Given an offer page with a long description and tags
    When the page is displayed
    Then the description is truncated to two lines by default
    And a more control reveals the full description, the address line and all tags
    And after expansion the more control disappears
    And a less control folds the text back to the two-line preview
    And expanded tags are displayed as inline text prefixed with #
    And a vertical drag over the expanded text scrolls it instead of changing the offer page
    And the expanded text stays clear of the Create action

  Scenario: Holding the offer photo clears the page
    Given an offer page is displayed in the immersive feed
    When the user presses and holds the offer photo
    Then every control and label, including the shared footer, disappears
    And only the offer image remains
    When the user releases
    Then the page is restored exactly as it was
    And the offer and displayed photo do not change
    And a short tap on the photo toggles the chrome as defined by OFFERS.FEED.IMMERSIVE.001-R64

  Scenario: Tapping the offer photo hides and restores the controls
    Given an offer page is displayed in the immersive feed
    When the user taps the offer photo
    Then every control and label, including the shared footer, disappears
    And only the offer image remains
    When the user taps the photo again
    Then the full page is restored exactly as it was
    And the offer and displayed photo do not change

  Scenario: A short press with slight finger drift still toggles the controls
    Given an offer page is displayed in the immersive feed
    When the user presses the offer photo briefly with slight finger movement and releases
    Then every control and label, including the shared footer, disappears
    And only the offer image remains
    When the user presses the photo briefly again and releases
    Then the full page is restored exactly as it was
    And taps landing on the rail controls keep their own actions without toggling the chrome

  Scenario: Offer with multiple photos supports photo navigation
    Given an offer page with more than one photo
    When the user presses the left or right arrow keys or swipes horizontally over the page or uses the photo navigation control
    Then the displayed photo changes
    And a navigation control with one point per photo is available above the offer title, horizontally centered within the visible offer page area
    And no scrollbar is displayed

  Scenario: Horizontal swipe changes the photo
    Given an offer page with more than one photo
    When the user swipes horizontally over the page
    Then the displayed photo changes to the adjacent photo
    And the active position indicator moves accordingly

  Scenario: Vertical swipe still scrolls between offers
    Given the user is on the immersive offers view
    When the user swipes vertically over an offer page
    Then the feed moves to the adjacent offer page

  Scenario: Multi-photo offer still allows vertical feed scrolling
    Given an offer page with more than one photo
    And the photo navigation control is displayed
    When the user swipes vertically over that offer page
    Then the feed moves to the adjacent offer page
    And the displayed photo remains unchanged

  Scenario: Immersive top bar clears the device status area
    Given the user is on the immersive offers view on a mobile device
    When the top bar is rendered
    Then it is positioned below the device system status area
    And its filter tabs and search control do not overlap the system indicators

  Scenario: A short swipe does not change the photo
    Given an offer page with more than one photo
    When the user swipes horizontally over the page by less than the swipe distance threshold
    Then the displayed photo remains unchanged

  Scenario: Offer with one photo hides photo navigation
    Given an offer page with one photo
    When the page is displayed
    Then photo navigation affordances are not available

  Scenario: Offer with multiple photos renders each photo as a full-page background
    Given an offer page with more than one photo
    When the page is displayed
    Then each photo is rendered as a full-page background occupying the whole page area
    And the displayed photo is not an empty or collapsed visual

  Scenario: Create offer is available from a single floating action button
    Given the user is in the immersive feed
    When the user views the available actions
    Then a single create-offer floating action button is available
    And selecting it opens the Add Offer view
    And no create-offer item is presented as a bottom navigation destination

  Scenario: Immersive view omits the application menu and back controls
    Given the user is in the immersive feed
    When the user views the available controls
    Then an application-menu control is not available
    And a back control is not available

  Scenario: Map option in the header mode control opens the standard offers view
    Given the user is in the immersive feed
    When the user selects the Map option in the Offers header mode control
    Then the standard offers view is displayed
    And the map is displayed for the current offers and location context

  Scenario: Feed is the default presentation on a cold start
    Given the application starts with an authenticated session
    When the first view is displayed
    Then the Feed presentation is selected

  Scenario: Presentation is chosen in the Offers header
    Given the user is on the standard Offers view
    When the user selects the Feed option in the header mode control
    Then the immersive feed view opens
    And no mode control is presented as a bottom navigation destination

  Scenario: Immersive view uses the classic application styling
    Given the user is on the immersive offers view
    When the view is rendered
    Then its text uses the same font family, sizes and weights as the standard application UI
    And its top bar, footer, controls, status banners and search sheet use the same colors and surfaces as the standard application UI
    And the offer text overlay sits on a translucent gray surface with rounded corners rather than an opaque box, and stays readable over bright and dark images

  Scenario: Offer image fills the feed page
    Given the user is on the immersive offers view
    When an offer image finishes loading
    Then the image fills the page from 25 dp below the top edge to the bottom of the window as a full-bleed background
    And the band above the photo shows the immersive chrome, not a light strip
    And the photo continues behind the shared footer, whose transparent surround reveals it
    And no empty band appears below the photo

  Scenario: Immersive view follows the active theme
    Given the user is on the immersive offers view
    And the active theme is dark
    When the view is rendered
    Then its surfaces and text use the dark theme colors of the standard application UI
    When the active theme changes to light
    Then its surfaces and text update to the light theme colors of the standard application UI

  Scenario: Unified bottom navigation remains available in immersive
    Given the user is on the immersive feed
    When the view loads
    Then the same bottom navigation as the standard view is displayed
    And main navigation destinations are reachable from that bottom navigation
    And no separate left navigation panel is rendered
    And preference options remain available in the Account destination

  Scenario: Navigation icons use one consistent authored set
    Given the user is on the immersive offers view
    When navigation options are rendered in the bottom navigation
    Then each option uses an icon from the same authored monochrome set
    And no emoji glyph is used as a navigation icon

  Scenario: Immersive chrome stays readable in the light theme
    Given the light theme is active
    And the immersive offers feed is displayed
    When the top-bar controls, filter labels and action captions are rendered over the fixed plum backdrop
    Then each uses a light foreground color with sufficient contrast
    And no text is rendered in dark ink over that backdrop

  Scenario: Presentation control stays compact on a wide screen
    Given the app is running on a tablet-sized screen
    When the immersive top bar is rendered
    Then the presentation control keeps a compact width
    And it does not stretch across the full screen

  Scenario: Offer actions stay reachable at large text size
    Given the system text size is set to 200 percent
    And the immersive offers feed is displayed on a wide screen
    When the side action rail is rendered
    Then every action remains visible and independently tappable
    And no action label overlaps another action
    And no action control is clipped by the screen edge

  Scenario: Immersive feed has no light safe-area band in either theme
    Given the immersive offers feed is displayed
    And the light theme is active
    When the safe areas and status bar are rendered
    Then the safe-area background uses the fixed plum presentation
    And the status-bar icons stay visible against it
    When the dark theme is active
    Then the same forest presentation is applied

  Scenario: Empty feed state
    Given no offers are available
    When the main page loads
    Then no empty-state message is displayed

  Scenario: Rail actions keep canonical semantics through Material 3 components
    Given an offer page with favorite and availability actions is displayed
    When assistive technology traverses the action rail
    Then each action announces its canonical name, role and selected state
    And no announced value differs from the same action on another surface

  Scenario: Rail actions stay tappable at 200 percent font scale
    Given the Android font scale is set to 200 percent
    And the immersive rail is displayed on a wide screen
    When assistive technology reads the rail
    Then every action remains visible and independently tappable
    And each keeps a 48 by 48 dp target and its canonical state
