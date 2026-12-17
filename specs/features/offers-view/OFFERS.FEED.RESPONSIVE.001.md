# Spec: `OFFERS.FEED.RESPONSIVE.001`

## Metadata
- **Title**: Immersive Feed Responsive Presentation
- **Version**: `v1.7`
- **Status**: Approved
- **Context/View**: Offers View (Immersive)
- **Priority**: High

## Purpose
Define how the immersive offers feed adapts its presentation to the available viewport, so that on narrow (mobile) viewports the navigation options become a bottom footer, search becomes an icon that opens a search overlay, and the offer action controls become icons.

## Preconditions
- User is authenticated and the immersive offers view is open.
- The viewport width is either narrow (mobile) or wide (desktop/web).

## Trigger
- The immersive offers view is rendered or the viewport size changes.

## Requirements
- `OFFERS.FEED.RESPONSIVE.001-R1`: The immersive offers view shall adapt its presentation to the available viewport width.
- `OFFERS.FEED.RESPONSIVE.001-R2`: On a narrow viewport, the immersive offers view shall not render the fixed left side panel.
- `OFFERS.FEED.RESPONSIVE.001-R3`: On a narrow viewport, the navigation options shall be presented in a bottom footer bar.
- `OFFERS.FEED.RESPONSIVE.001-R4`: The bottom footer bar shall present the shared bottom navigation defined by `APP.SHELL.001` (Offers, Favorites, Search, Suggestions and My Account) using the same footer component, icons and visual style as the standard view; Add Offer remains a single floating action as defined by `OFFERS.NAV.ADD.001` and is not a footer option.
- `OFFERS.FEED.RESPONSIVE.001-R5`: On a narrow viewport, each footer option shall be presented as an icon with a short text label, and shall expose an accessible full label.
- `OFFERS.FEED.RESPONSIVE.001-R6`: On a narrow viewport, the search input shall not be displayed inline; a search icon control shall be displayed in the top bar.
- `OFFERS.FEED.RESPONSIVE.001-R7`: Selecting the search icon control shall open a search overlay containing the search input and its apply and cancel actions; the coverage and favorites controls remain in the top header row.
- `OFFERS.FEED.RESPONSIVE.001-R8`: The search overlay shall provide a search action that applies the entered query, and a cancel action that closes the overlay without applying the query.
- `OFFERS.FEED.RESPONSIVE.001-R9`: On a narrow viewport, the offer description overlay, the photo navigation control, and the offer action controls shall be displayed above the bottom footer bar and shall not be covered by it.
- `OFFERS.FEED.RESPONSIVE.001-R10`: The offer action controls in the right side rail shall be presented as icons on every viewport size.
- `OFFERS.FEED.RESPONSIVE.001-R11`: Every icon-only offer action control shall expose an accessible text label describing its action.
- `OFFERS.FEED.RESPONSIVE.001-R12`: The availability vote icon controls shall display the corresponding vote count below the icon.
- `OFFERS.FEED.RESPONSIVE.001-R13`: On a wide viewport, the left side panel shall continue to display the search input, the current coverage distance as a summary, and the navigation options.
- `OFFERS.FEED.RESPONSIVE.001-R14`: The responsive presentation shall not change the behavior of any navigation or offer action control.
- `OFFERS.FEED.RESPONSIVE.001-R15`: On a wide viewport, each offer action control in the right side rail shall display a text caption below its icon, using the labels `favorite` / `Favorito`, `directions` / `¿Cómo llegar?`, `available` / `Sí existe`, `removed` / `No existe`, and `report` / `Reportar`.
- `OFFERS.FEED.RESPONSIVE.001-R16`: On a narrow viewport, the offer action controls in the right side rail shall display icons only, without text captions.
- `OFFERS.FEED.RESPONSIVE.001-R17`: On every viewport size, the photo navigation control shall be displayed above the offer title, and shall be horizontally centered within the offer panel.
- `OFFERS.FEED.RESPONSIVE.001-R18`: On every viewport size, the offer text overlay shall reserve space for the promoted and reported marks, so that they remain readable.
- `OFFERS.FEED.RESPONSIVE.001-R19`: On every viewport size, the offer title shall use a reduced font size.
- `OFFERS.FEED.RESPONSIVE.001-R20`: On a wide viewport, the photo navigation control shall display previous and next arrow controls in addition to the photo position indicators.
- `OFFERS.FEED.RESPONSIVE.001-R21`: On a narrow viewport, the photo navigation control shall display only the photo position indicators, without arrow controls.
- `OFFERS.FEED.RESPONSIVE.001-R22`: On every viewport size, a horizontal swipe over the offer page shall change the displayed photo, and the swipe direction shall determine the adjacent photo.
- `OFFERS.FEED.RESPONSIVE.001-R23`: On a narrow viewport, the top bar shall display the Feed/Map presentation switch in the same row as the search icon control.
- `OFFERS.FEED.RESPONSIVE.001-R24`: The presentation switch shall show exactly two labelled options, `Feed` and `Map`.
- `OFFERS.FEED.RESPONSIVE.001-R25`: Below the switch, the current coverage distance as a toggle pill and the Favorites-only control shall be displayed together in one inline filter row; selecting the distance pill shall toggle the 5 km maximum inline, as defined by `OFFERS.FILTER.SIMPLIFICATION.001`.
- `OFFERS.FEED.RESPONSIVE.001-R26`: Enabling the Favorites-only control shall show only favorited offers in the feed, and disabling it shall show all offers; the coverage selection shall apply immediately.
- `OFFERS.FEED.RESPONSIVE.001-R27`: The bottom footer bar shall include the Favorites destination as defined by `APP.SHELL.001`; the Favorites-only filter control remains in the top controls and is distinct from the destination.
- `OFFERS.FEED.RESPONSIVE.001-R28`: On a wide viewport, the navigation rail or left panel shall include the Favorites destination as defined by `APP.SHELL.001`; the Favorites-only filter control remains in the top controls and is distinct from the destination.
- `OFFERS.FEED.RESPONSIVE.001-R29`: On a narrow viewport, the immersive offers view shall render an application header that floats above the offer images, without reducing the size of the offer page.
- `OFFERS.FEED.RESPONSIVE.001-R30`: On a narrow viewport, the floating application header shall display the Feed/Map presentation switch, the search icon control, and the inline coverage and Favorites-only filter row; no application identity icon or name shall be displayed in it.
- `OFFERS.FEED.RESPONSIVE.001-R31`: On a wide viewport, the application identity and application name shall remain in the left side panel.
- `OFFERS.FEED.RESPONSIVE.001-R32`: All user-facing labels of the search overlay, including its title, search action, radius label and cancel action, shall be rendered from the active language's localization resources and shall never display a raw resource key.
- `OFFERS.FEED.RESPONSIVE.001-R33`: The side action rail and the offer image surface shall keep a stable position while offers and their images load; caption visibility shall be derived from the viewport and text scale, not from a measured content height, and measured page geometry shall not change after the first layout.
- `OFFERS.FEED.RESPONSIVE.001-R34`: On a narrow viewport, the bottom footer bar shall span the full width of the screen, shall distribute all five destinations evenly across that width, and shall keep every destination fully inside the footer, wrapping long labels to at most two centered lines.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Narrow viewport uses a bottom footer instead of the side panel
  Given the user is on the immersive offers view
  And the viewport is narrow
  When the view is rendered
  Then the fixed left side panel shall not be displayed
  And a bottom footer bar shall be displayed
  And the footer shall offer the shared bottom navigation options (Offers, Favorites, Search, Suggestions and My Account)
  And Add Offer shall not be a footer option

Scenario: Narrow viewport search is an icon that opens a search overlay
  Given the user is on the immersive offers view
  And the viewport is narrow
  When the user views the top bar
  Then a search icon control shall be displayed
  And no inline search input shall be displayed
  When the user selects the search icon control
  Then a search overlay shall open
  And the overlay shall contain the search input and the current coverage distance summary

Scenario: Search overlay applies or cancels the search
  Given the user is on the immersive offers view
  And the search overlay is open
  When the user selects the search action
  Then the entered query shall be applied
  And the overlay shall close
  When the user selects the cancel action
  Then the overlay shall close without applying the entered query

Scenario: Search overlay labels are localized
  Given the user is on the immersive offers view
  And the app language is English
  When the search overlay is opened
  Then the title shall read `Search offers`
  And the search action shall read `Search`
  And the radius label and cancel action shall show their localized strings
  When the app language is Spanish
  Then the title shall read `Buscar ofertas`
  And the search action shall read `Buscar`
  And no label shall display a raw resource key

Scenario: Bottom footer does not cover offer content
  Given the user is on the immersive offers view
  And the viewport is narrow
  When an offer page is displayed
  Then the offer description overlay shall be displayed above the bottom footer bar
  And the photo navigation control shall be displayed above the bottom footer bar

Scenario: Offer action controls are icons on every viewport size
  Given the user is on the immersive offers view
  When an offer page is displayed
  Then the right side rail shall present favorite, directions, availability voting, and report as icons
  And each icon control shall expose an accessible text label
  And each availability vote icon shall display its vote count

Scenario: Wide viewport shows a text caption under each offer action icon
  Given the user is on the immersive offers view
  And the viewport is wide
  When an offer page is displayed
  Then each right side rail icon shall display a text caption below it
  And the captions shall be `favorite` / `Favorito`, `directions` / `¿Cómo llegar?`, `available` / `Sí existe`, `removed` / `No existe`, and `report` / `Reportar`

Scenario: Narrow viewport shows offer action icons without captions
  Given the user is on the immersive offers view
  And the viewport is narrow
  When an offer page is displayed
  Then the right side rail icons shall not display text captions

Scenario: Narrow viewport photo navigation sits above the offer title
  Given the user is on the immersive offers view
  And the viewport is narrow
  And the offer has more than one photo
  When the offer page is displayed
  Then the photo navigation control shall be displayed above the offer title
  And the control shall be horizontally centered within the offer panel
  And the control shall display only the photo position indicators
  And no arrow controls shall be displayed

Scenario: Wide viewport photo navigation shows arrows above the offer title
  Given the user is on the immersive offers view
  And the viewport is wide
  And the offer has more than one photo
  When the offer page is displayed
  Then the photo navigation control shall be displayed above the offer title
  And the control shall be horizontally centered within the offer panel
  And the control shall display previous and next arrow controls

Scenario: Narrow viewport renders a floating application header
  Given the user is on the immersive offers view
  And the viewport is narrow
  When the view is rendered
  Then an application header shall float above the offer images
  And the header shall not reduce the size of the offer page
  And the Feed/Map presentation switch, the search icon, and the inline coverage and Favorites-only filter row shall be displayed in that header
  And no application identity icon or name shall be displayed

Scenario: Wide viewport keeps the application identity in the side panel
  Given the user is on the immersive offers view
  And the viewport is wide
  When the view is rendered
  Then the left side panel shall display the application identity icon and the application name

Scenario: Horizontal swipe changes the photo on every viewport size
  Given the user is on the immersive offers view
  And the offer has more than one photo
  When the user swipes horizontally over the offer page
  Then the displayed photo shall change to the adjacent photo
  And the direction of the swipe shall determine which photo is shown

Scenario: Narrow viewport top bar shows the presentation switch next to the search icon
  Given the user is on the immersive offers view
  And the viewport is narrow
  When the top bar is rendered
  Then the Feed/Map presentation switch shall be displayed in the same row as the search icon control
  And exactly two options shall be shown with Feed selected by default
  And the coverage summary chip and the Favorites-only control shall be displayed together in one filter row directly below the switch

Scenario: Favorites-only filter changes the immersive feed
  Given the user is on the immersive offers view
  When the user enables the Favorites-only control
  Then the feed shall display only favorited offers
  When the user disables the Favorites-only control
  Then the feed shall display all offers

Scenario: Bottom footer bar includes the Favorites destination
  Given the user is on the immersive offers view
  And the viewport is narrow
  When the bottom footer bar is rendered
  Then the Favorites destination shall be displayed
  And the Favorites-only filter control shall remain in the top controls

Scenario: Wide viewport navigation includes the Favorites destination
  Given the user is on the immersive offers view
  And the viewport is wide
  When the navigation rail or left side panel is rendered
  Then the Favorites destination shall be displayed
  And the Favorites-only filter control shall be displayed in the top controls

Scenario: Offer text overlay reserves space for the promoted mark
  Given the user is on the immersive offers view
  And the offer is promoted
  When the offer page is displayed
  Then the promoted mark shall be visible and readable
  And the photo navigation control shall not overlap it

Scenario: Wide viewport keeps the side panel
  Given the user is on the immersive offers view
  And the viewport is wide
  When the view is rendered
  Then the fixed left side panel shall be displayed
  And the panel shall contain the search input, the current coverage distance summary, and the navigation options
```

## Example Inputs/Outputs
- Example input: Immersive feed rendered at a `390px` viewport width.
- Expected output: A floating header over the feed with the Feed/Map switch, search icon and the coverage and Favorites-only filter row, the full-screen feed without a side panel, a bottom footer with the navigation options, and icon-based offer action controls.
- Example input: Immersive feed rendered at a `1280px` viewport width.
- Expected output: Full-screen feed with the fixed black side panel and icon-based offer action controls.

## Edge Cases
- Rotating or resizing the device switches between the narrow and wide presentations without losing the current search, radius, or feed position.
- The search overlay remains usable when the feed has no offers to show.
- A long footer label is truncated to one line instead of wrapping.
- The footer bar does not intercept vertical feed swipes performed outside the option controls.
- Every supported language provides the search overlay labels, so the overlay never falls back to displaying raw resource keys.

## Non-Functional Constraints
- The responsive presentation shall remain smooth on small mobile screens.
- Icon controls shall remain reachable with a comfortable touch target size.

## Related Specs
- `APP.SYMBOL.VOCABULARY.001`
- `APP.ADAPTIVE.LANDSCAPE.001`
- `APP.BRAND.001`
- `APP.SHELL.005`
- `OFFERS.FEED.IMMERSIVE.001`
- `OFFERS.IMMERSIVE.001`
- `OFFERS.LAYOUT.001`
- `OFFERS.SEARCH.001`
- `OFFERS.LIST.ACTIONS.001`
- `APP.SHELL.001`
- `APP.LOCALIZATION.001`
- `APP.ADAPTIVE.UX.002`
- `APP.ADAPTIVE.UX.001`
