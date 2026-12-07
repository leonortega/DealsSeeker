Feature: Immersive feed responsive presentation
  As a user
  I want the immersive offers feed to adapt to my device size
  So that browsing feels natural on mobile and on desktop

  Scenario: Narrow viewport uses a bottom footer instead of the side panel
    Given the user is on the immersive offers view
    And the viewport is narrow
    When the view is rendered
    Then the fixed left side panel is not displayed
    And a bottom footer bar is displayed
    And the footer offers Offers, Favorites, Search, Suggestions and My Account in that order
    And the footer uses the same icons and visual style as the standard view footer

  Scenario: Narrow viewport footer spans the full screen width
    Given the user is on the immersive offers view
    And the viewport is narrow
    When the bottom footer bar is rendered
    Then it spans the full width of the screen
    And all five destinations are fully visible inside the footer
    And the destinations are evenly distributed across the footer
    And a long label wraps to at most two lines instead of pushing a destination outside the footer

  Scenario: Narrow viewport search is an icon that opens a search overlay
    Given the user is on the immersive offers view
    And the viewport is narrow
    When the user views the application header
    Then a search icon control is displayed
    And no inline search input is displayed
    When the user selects the search icon control
    Then a search overlay opens
    And the overlay contains the search input and the current coverage distance summary

  Scenario: Search overlay applies or cancels the search
    Given the user is on the immersive offers view
    And the search overlay is open
    When the user selects the search action
    Then the entered query is applied
    And the overlay closes
    When the user selects the cancel action
    Then the overlay closes without applying the entered query

  Scenario: Search overlay labels are localized
    Given the user is on the immersive offers view
    And the app language is English
    When the search overlay is opened
    Then the title reads `Search offers`
    And the search action reads `Search`
    And the radius label and cancel action show their localized strings
    When the app language is Spanish
    Then the title reads `Buscar ofertas`
    And the search action reads `Buscar`
    And no label displays a raw resource key

  Scenario: Bottom footer does not cover offer content
    Given the user is on the immersive offers view
    And the viewport is narrow
    When an offer page is displayed
    Then the offer description overlay is displayed above the bottom footer bar
    And the photo navigation control is displayed above the bottom footer bar
    And the offer action controls are displayed above the bottom footer bar

  Scenario: Offer action controls are icons on every viewport size
    Given the user is on the immersive offers view
    When an offer page is displayed
    Then the right side rail presents favorite, directions, availability voting, and report as icons
    And each icon control exposes an accessible text label
    And each availability vote icon displays its vote count

  Scenario: Wide viewport shows a text caption under each offer action icon
    Given the user is on the immersive offers view
    And the viewport is wide
    When an offer page is displayed
    Then each right side rail icon displays a text caption below it
    And the captions are `favorite` / `Favorito`, `directions` / `¿Cómo llegar?`, `available` / `Sí existe`, `removed` / `No existe`, and `report` / `Reportar`

  Scenario: Narrow viewport shows offer action icons without captions
    Given the user is on the immersive offers view
    And the viewport is narrow
    When an offer page is displayed
    Then the right side rail icons do not display text captions

  Scenario: Narrow viewport photo navigation sits above the offer title
    Given the user is on the immersive offers view
    And the viewport is narrow
    And the offer has more than one photo
    When the offer page is displayed
    Then the photo navigation control is displayed above the offer title
    And the control is horizontally centered within the offer panel
    And the control displays only the photo position indicators
    And no arrow controls are displayed

  Scenario: Wide viewport photo navigation shows arrows above the offer title
    Given the user is on the immersive offers view
    And the viewport is wide
    And the offer has more than one photo
    When the offer page is displayed
    Then the photo navigation control is displayed above the offer title
    And the control is horizontally centered within the offer panel
    And the control displays previous and next arrow controls

  Scenario: Narrow viewport renders a floating application header
    Given the user is on the immersive offers view
    And the viewport is narrow
    When the view is rendered
    Then an application header floats above the offer images
    And the header does not reduce the size of the offer page
    And the Feed/Map presentation switch, the search icon, and the inline coverage and Favorites-only filter row are displayed in that header
    And no application identity icon or name is displayed

  Scenario: Wide viewport keeps the application identity in the side panel
    Given the user is on the immersive offers view
    And the viewport is wide
    When the view is rendered
    Then the left side panel displays the application identity icon and the application name

  Scenario: Side action rail does not move while content loads
    Given the user is on the immersive offers view
    When offers and their images finish loading
    Then the side action rail keeps the same position
    And the offer image surface keeps the same position
    And caption visibility does not change because of a measured feed height

  Scenario: Horizontal swipe changes the photo on every viewport size
    Given the user is on the immersive offers view
    And the offer has more than one photo
    When the user swipes horizontally over the offer page
    Then the displayed photo changes to the adjacent photo
    And the direction of the swipe determines which photo is shown

  Scenario: Narrow viewport application header shows the presentation switch next to the search icon
    Given the user is on the immersive offers view
    And the viewport is narrow
    When the application header is rendered
    Then the Feed/Map presentation switch is displayed in the same row as the search icon control
    And exactly two options are shown with Feed selected by default
    And the coverage summary chip and the Favorites-only control are displayed together in one filter row directly below the switch

  Scenario: Favorites-only filter changes the immersive feed
    Given the user is on the immersive offers view
    When the user enables the Favorites-only control
    Then the feed displays only favorited offers
    When the user disables the Favorites-only control
    Then the feed displays all offers
    When the user selects the `View all` tab
    Then the feed displays all offers

  Scenario: Bottom footer bar includes the Favorites destination
    Given the user is on the immersive offers view
    And the viewport is narrow
    When the bottom footer bar is rendered
    Then the Favorites destination is displayed
    And the Favorites-only filter control remains in the top controls

  Scenario: Wide viewport navigation includes the Favorites destination
    Given the user is on the immersive offers view
    And the viewport is wide
    When the navigation rail or left side panel is rendered
    Then the Favorites destination is displayed
    And the Favorites-only filter control is displayed in the top controls

  Scenario: Offer text overlay reserves space for the promoted mark
    Given the user is on the immersive offers view
    And the offer is promoted
    When the offer page is displayed
    Then the promoted mark is visible and readable
    And the photo navigation control does not overlap it

  Scenario: Wide viewport keeps the side panel
    Given the user is on the immersive offers view
    And the viewport is wide
    When the view is rendered
    Then the fixed left side panel is displayed
    And the panel contains the search input, the current coverage distance summary, and the navigation options
