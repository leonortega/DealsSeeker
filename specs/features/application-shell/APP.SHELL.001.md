# Spec: `APP.SHELL.001`

## Metadata
- **Title**: Global Navigation and Session-Aware Landing View
- **Version**: `v2.21`
- **Status**: Approved
- **Context/View**: Application Shell
- **Priority**: High

## Material 3 app bars (Android phase)
The platform-native header exception for standard tab destinations is retired. Each standard tab destination shall present a titleless Material 3 app bar that exposes its actions; the destination name is announced to assistive technology and is not rendered as header text. The immersive presentation remains headerless as defined by `APP.SHELL.005`. This route-level app bar is distinct from the global application header retired in v2.1.

## Navigation restructure (v2.0)
Requirement R3 is superseded by `OFFERS.MODE.SWITCH.001`: the startup default is the `Feed` presentation selected in the Offers controls, and presentation switching is no longer a bottom-footer button. R1's section list remains authoritative for the shared bottom navigation; Add Offer is reached from a single floating action button per `OFFERS.NAV.ADD.001`.

## Header removal (v2.1)
The global application header is no longer rendered in any standard view. Requirements R15, R16, R20 and R29 are retired in favor of `APP.SHELL.005`; their BDD scenarios and header-specific edge cases are removed from this spec. The shared bottom footer remains the sole navigation surface as before.

## M3E canvas alignment (v2.11)
The shared footer now follows the M3E design source of truth: five destinations in the order `Offers`, `Favorites`, `Search`, `Suggestions`, `My Account`, with no `Create` destination and no presentation view button. `Favorites` is a primary full-screen destination; `Search` and `Suggestions` open their panels over the current view. The coverage-distance control lives on the `Search` panel, and the Offers header shows the current distance as a summary chip. The single create action remains a floating action button per `OFFERS.NAV.ADD.001`. The footer is rendered on every primary full-screen view and omitted on modal, sheet, confirmation and first-run surfaces.

## Guest discovery (v2.8)
Requirement R2 now offers a read-only `Browse nearby without an account` path alongside `Login` when no authenticated session exists. The guest session's scope, contribution gating and context-preserving sign-in are defined by `OFFERS.GUEST.001` and `ACCOUNT.AUTH.LOGIN.001`; the unfiltered no-offers guidance available to guests is defined by `OFFERS.EMPTY.001`.

## Purpose
Define global app sections and startup landing behavior based on session state.

## Preconditions
- The user launches the DealsSeeker mobile application.

## Trigger
- Application startup.

## Requirements
- `APP.SHELL.001-R0`: The system shall be a mobile application named `DealsSeeker`.
- `APP.SHELL.001-R1`: The system shall provide the main navigation sections, in footer order: `Offers`, `Favorites`, `Search`, `Suggestions`, `My Account`.
- `APP.SHELL.001-R23`: Reporting shall be reachable only from an offer's Report action and shall open as an offer-scoped overlay; no `Reports` destination shall appear in the shared footer.
- `APP.SHELL.001-R2`: When there is no active authenticated session, the first interactive view at startup shall offer both a `Login` entry point and an explicit read-only `Browse nearby without an account` entry point; neither path shall be the only available option.
- `APP.SHELL.001-R3`: When there is an active authenticated session, the first view at startup shall be `Offers`, with the `Feed` presentation selected by default as defined in `OFFERS.MODE.SWITCH.001`.
- `APP.SHELL.001-R4`: After successful login or successful user creation, the system shall navigate to `Offers`, or shall return to the prior Offers context when sign-in was entered from a guest contribution prompt, as defined in `ACCOUNT.AUTH.LOGIN.001`.
- `APP.SHELL.001-R5`: The system shall persist authenticated session state on device so the user is not required to login again on every app launch.
- `APP.SHELL.001-R6`: On app access with a persisted session, the system shall validate session activity; if the session is expired/invalid, the session shall be cleared and startup shall offer the `Login` and `Browse nearby without an account` entry points defined in R2.
- `APP.SHELL.001-R7`: After successful submission in `Suggestions` or `Reports` view (no errors), the system shall present an explicit completion control that returns the user to `Offers` view; it shall not navigate on a timer.
- `APP.SHELL.001-R8`: The My Account view shall include quick controls to change app language and app theme.
- `APP.SHELL.001-R9`: Language/theme changes made in My Account shall apply instantly in the current view.
- `APP.SHELL.001-R10`: On application startup, the system shall display a branded splash screen for approximately 2 seconds before showing the first interactive view.
- `APP.SHELL.001-R11`: The splash screen shall include app identity visuals and a startup animation, then exit with a smooth transition.
- `APP.SHELL.001-R12`: When any active view is waiting for required data (for example, location resolution or search execution), the system shall display a blocking animated loading state.
- `APP.SHELL.001-R13`: While the blocking loading state is visible, user interaction with the underlying view shall be prevented.
- `APP.SHELL.001-R14`: The blocking loading state shall be dismissed automatically when all pending required operations complete.
- `APP.SHELL.001-R17`: On Android, the system back gesture or back button shall close an open overlay or sheet first; when no overlay is open and the active view is not Offers, it shall return to the Offers view.
- `APP.SHELL.001-R18`: When the Offers view is active and no overlay is open, the Android system back gesture or back button shall ask the user to confirm exiting; the application shall leave only after the user confirms. When unauthenticated, the startup entry view and the read-only guest Offers session shall use the same exit confirmation on Android.
- `APP.SHELL.001-R19`: Back navigation shall preserve view context that the destination view restores on entry, including the offers search query and radius when returning to the offers feed.
- `APP.SHELL.001-R21`: Every primary full-screen view shall present the same bottom footer navigation with `Offers`, `Favorites`, `Search`, `Suggestions` and `My Account` in that order. At most one footer destination shall be highlighted at a time, and only the active destination, or the one option that opened an overlay, shall be highlighted.
- `APP.SHELL.001-R22`: The footer shall not include a presentation view button; Feed/Map switching shall remain in the Offers header as defined by `OFFERS.MODE.SWITCH.001`.
- `APP.SHELL.001-R25`: The selected presentation mode shall persist while the user visits other views, including Add Offer. The Offers footer destination shall return to the offers view using the previously selected mode, and the mode shall change only through the Offers header switch defined by `OFFERS.MODE.SWITCH.001`.
- `APP.SHELL.001-R42`: The footer shall use a Material 3 navigation-bar surface that spans the full width of the screen, with a highlighted active destination. It shall be present on every primary full-screen view, including the immersive offers feed, Favorites, the account and settings views, the Add Offer steps, and the login and registration views; it shall not be rendered on modal, sheet or confirmation surfaces — including the Search, Suggestions and Reports panels, as defined by `APP.BOTTOM_SHEET.001` — nor on first-run onboarding, the Help surface, the sign-in guard or the detail-status overlay. Offer creation shall not be a footer destination; it is reached through the create action of `OFFERS.NAV.ADD.001`.
- `APP.SHELL.001-R24`: No view shall display a back control; navigation between views shall be performed through the shared footer.
- `APP.SHELL.001-R26`: On a mobile viewport, the shared footer shall span the full width of the screen and shall contain all five destinations — `Offers`, `Favorites`, `Search`, `Suggestions` and `My Account` — entirely within its bounds.
- `APP.SHELL.001-R27`: The five footer destinations shall be evenly distributed across the available width and shall shrink as needed so that every destination remains inside the footer.
- `APP.SHELL.001-R28`: On a mobile viewport, each footer option label shall wrap to at most two centered lines beneath its icon instead of being truncated with an ellipsis.
- `APP.SHELL.001-R30`: From the moment the Offers view becomes visible after startup, the Offers view shall show a content skeleton until the initial search completes; it shall then be replaced by offers or by the no-offers message. The initial search shall not present a blocking overlay, because the shared footer stays reachable and a destination the user moves to shall never be covered by another destination's loading state.
- `APP.SHELL.001-R31`: Only one loading indicator shall be visible at a time, rendered by the shell at a fixed root-level position; the Offers view shall not mount its own overlay, no inline progress indicator shall run, and the indicator shall not change position between loading stages.
- `APP.SHELL.001-R32`: Selecting `Browse nearby without an account` shall begin a read-only guest session scoped to the discovery behaviors of `OFFERS.GUEST.001`; no authenticated user session shall be created.
- `APP.SHELL.001-R33`: While in a guest session, contribution actions — adding an offer, favoriting, voting, commenting and reporting — shall be gated behind sign-in as defined in `OFFERS.GUEST.001`, and attempting one shall prompt sign-in without discarding the current query, coverage radius, presentation mode or open offer.
- `APP.SHELL.001-R34`: The guest session state shall be plainly indicated in the Offers view, shall not be restored as an authenticated session after relaunch, and shall not expose raw `lat` or `lng` values.
- `APP.SHELL.001-R35`: A guest shall have access to the unfiltered no-offers guidance of `OFFERS.EMPTY.001` in both the standard and immersive presentations.
- `APP.SHELL.001-R36`: Each standard tab destination shall present a Material 3 app bar that exposes the destination's actions and renders no visible title text; the destination name shall remain available to assistive technology and no platform-native header exception shall apply in the Android phase.
- `APP.SHELL.001-R37`: The immersive offers presentation shall remain headerless, keeping only its own top bar and controls as defined by `APP.SHELL.005`; the Material 3 app bar requirement of R36 shall not add a second top bar to it.
- `APP.SHELL.001-R38`: The Material 3 app bar shall preserve the name, role and state of each of its controls, the 48 by 48 dp touch floor and 200 percent font reflow, as defined by `APP.ACCESSIBILITY.UX.001` and `APP.ADAPTIVE.UX.002`.
- `APP.SHELL.001-R39`: The `Search` destination shall open the Search panel over the current view, carrying the single coverage-distance control, the save-filters action, recent searches and saved presets, as defined by `OFFERS.FILTER.SIMPLIFICATION.001` and `OFFERS.SEARCH.RECENTS.001`; the shared footer shall not be rendered on the panel.
- `APP.SHELL.001-R40`: The `Favorites` destination shall be a primary full-screen view reachable from the shared footer, presenting the saved offers list and its empty state with the shared footer and `Favorites` highlighted; it shall not be presented as an overlay and shall not show a back control.
- `APP.SHELL.001-R41`: At compact width the footer shall be a Material 3 navigation bar; at expanded width it shall be replaced by a Material 3 navigation rail or drawer as defined by `APP.SHELL.002`.
- `APP.SHELL.001-R43`: The single create action shall be offered on the `Offers` destination only, as an extended floating action button above the footer, and shall not be rendered on the `Favorites`, `Search`, `Suggestions` or `My Account` destinations, whose designs carry no create action.
- `APP.SHELL.001-R44`: The shared footer shall be presented as a floating pill surface inset from the screen edges on all sides, with fully rounded corners, a shadow around it, and a transparent surround that shows the view behind showing through; the pill surface and shadow shall use the active Material 3 shape and elevation roles, and the footer shall keep the five destinations, their labels and icons, and the active indicator required by R21 and R42.
- `APP.SHELL.001-R45`: When a later Offers search is in flight and no offers are standing in the result set, the Offers view shall present the content skeleton instead of an empty or no-results state until that search completes; standing offers shall remain visible while a later search is in flight, except during the foreground revalidation of R46.
- `APP.SHELL.001-R46`: When the application returns to the foreground with the Offers destination active, the Offers view shall re-run the active search and present the content skeleton until it completes, then present the fresh result set or the matching state. The query, coverage radius, filters and presentation mode shall be preserved, and reopening the app shall never present a stale result set as current without that revalidation.
- `APP.SHELL.001-R47`: Returning to Offers by closing a footer destination opened over it (`Favorites`, `Search` or `Suggestions`), or by switching back from another footer destination, shall present the standing result set without re-running the active search. Closing `Search` without applying a search shall not run one; a search applied while away shall still run on return. Explicit retry or refresh, the foreground revalidation of R46 and returning from `Add Offer` are unaffected.
- `APP.SHELL.001-R48`: While a held press is pulled down in either loaded Offers presentation (Feed or Map), the presented surface shall stretch elastically with the finger, travelling less than the finger with resistance that grows as the pull increases. On release the surface shall spring back to rest; releasing beyond the pull distance threshold shall refresh the offers, and releasing below it shall return without refreshing. The pull shall be available from the top-middle zone of the presented surface in both presentations, in addition to any other area where the surface itself accepts it, so it never depends on finding a specific spot such as an offer photo or an empty map backdrop. When the system remove-animations preference is on, the surface shall not stretch, while the pull-to-refresh gesture itself remains available.

## Acceptance Criteria (BDD)
```gherkin
Scenario: App starts with sign-in and guest-browse choices without active session
  Given the application is installed and launchable
  And there is no active authenticated session
  When the user opens the application
  Then the app identity shall be DealsSeeker mobile application
  And the main navigation shall display Offers, Favorites, Search, Suggestions and My Account
  And the first interactive view shall offer both a Login entry point and a read-only "Browse nearby without an account" entry point

Scenario: App starts on Offers with active session
  Given the application is installed and launchable
  And there is an active authenticated session
  When the user opens the application
  Then the Offers section shall be the first visible view
  And the immersive full-screen offers feed shall be presented

Scenario: Guest browse starts a read-only session at Offers
  Given the application is installed and launchable
  And there is no active authenticated session
  When the user selects "Browse nearby without an account" at startup
  Then the read-only Offers view shall be the first visible view
  And no authenticated user session shall be created
  And the guest state shall be plainly indicated

Scenario: Guest contribution prompts sign-in without losing context
  Given a guest is viewing Offers with an active query and coverage radius
  When the guest attempts to favorite, vote, comment, report or add an offer
  Then a sign-in prompt shall be shown
  And the query, coverage radius, presentation mode and open offer shall be preserved

Scenario: Sign-in from a guest context returns to the prior context
  Given a guest was prompted to sign in from an Offers context with an active query
  When the guest signs in successfully
  Then the prior Offers context shall be restored as defined in `ACCOUNT.AUTH.LOGIN.001`

Scenario: App starts with sign-in and guest-browse choices when persisted session is expired
  Given the application is installed and launchable
  And there is a persisted authenticated session on device
  And that persisted session is expired or invalid
  When the user opens the application
  Then the persisted session shall be cleared
  And the first interactive view shall offer both the Login and the read-only "Browse nearby without an account" entry points

Scenario: Suggestions and offer report success offer explicit completion
  Given the authenticated user is in Suggestions view or in an offer-scoped Reports overlay
  When the user submits the form
  And the submit response is successful with no errors
  Then the success confirmation shall remain perceivable
  And an explicit completion control shall return the user to Offers view

Scenario: Success confirmation is not dismissed by a timer
  Given a successful submission has produced a confirmation
  When the user waits without taking an action
  Then the confirmation shall remain visible
  And no automatic navigation shall occur

Scenario: Offers header carries only the Feed/Map switch
  Given the authenticated user is on the Offers view without an open overlay
  When the Offers header is rendered
  Then the Feed/Map switch shall be presented in the header as defined by OFFERS.MODE.SWITCH.001
  And no view button shall be displayed in the footer
  And no duplicate mode control shall be rendered in the hero area

Scenario: Android back closes an open overlay first
  Given an overlay or bottom sheet is open on any view
  When the user invokes the system back gesture or back button
  Then the overlay or sheet shall close
  And the underlying view shall remain visible

Scenario: Android back returns to Offers from another view
  Given the authenticated user is on a view other than Offers with no overlay open
  And the app is running on an Android device
  When the user invokes the system back gesture or back button
  Then the Offers view shall become visible
  And the application shall remain open

Scenario: Android back from Offers asks for exit confirmation
  Given the user is on the Offers view with no overlay open
  When the user invokes the system back gesture or back button
  Then an exit confirmation shall be shown
  When the user confirms
  Then the application shall leave the foreground
  When the user cancels
  Then the Offers view shall remain visible

Scenario: Android back returns from a destination opened in the immersive feed
  Given the authenticated user is on the immersive offers feed
  When the user opens `My Account`, `Suggestions`, an offer's Report action, or `Add Offer` from the immersive feed navigation
  And the user invokes the system back gesture or back button
  Then the immersive offers feed shall become visible again
  And the application shall remain open

Scenario: All primary full-screen views share the same footer
  Given the authenticated user is on a primary full-screen view
  When the footer is rendered
  Then it shall display Offers, Favorites, Search, Suggestions and My Account in that order
  And the footer shall be present on the immersive offers feed, Favorites, the account and settings views, the Add Offer steps, and the login and registration views
  And the footer shall not be rendered on a modal, sheet or confirmation surface
  And at most one destination shall be highlighted at a time
  And no back control shall be displayed in any footer view

Scenario: Favorites and Search are footer destinations
  Given the authenticated user is on the Offers view
  When the user selects Favorites in the footer
  Then the Favorites view shall be displayed with Favorites highlighted
  When the user selects Search in the footer
  Then the Search panel shall open over Offers with its title and close action
  And neither destination shall be presented with a back control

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

Scenario: Immersive feed keeps the same footer
  Given the authenticated user is on the immersive offers feed
  When the footer is rendered
  Then it shall display Offers, Favorites, Search, Suggestions and My Account in that order
  And Offers shall be highlighted
  And no presentation view button shall be present in the footer

Scenario: Mobile footer spans the full screen width
  Given the authenticated user is on a mobile viewport
  When the shared footer is rendered
  Then it shall span the full width of the screen
  And all five destinations — Offers, Favorites, Search, Suggestions and My Account — shall be fully visible inside the footer
  And the options shall be evenly distributed across the footer

Scenario: Mobile footer labels wrap to two centered lines
  Given the authenticated user is on a mobile viewport
  And at least one footer option has a label too long for a single line
  When the shared footer is rendered
  Then the long label shall wrap to at most two lines
  And every label shall be centered beneath its icon
  And no label shall be truncated with an ellipsis

Scenario: Selected presentation mode persists across other views
  Given the authenticated user has selected the immersive presentation
  When the user opens Suggestions and then returns to Offers from the footer
  Then the immersive offers feed shall be displayed with the previously selected mode
  And the mode shall change only through the Offers header switch defined by OFFERS.MODE.SWITCH.001

Scenario: My Account includes quick language and theme controls
  Given the authenticated user opens My Account
  When the settings area is rendered
  Then language-change and theme-change controls shall be visible
  And selecting either control shall apply the change immediately

Scenario: Startup splash screen is shown before first interactive view
  Given the application is installed and launchable
  When the user opens the application
  Then a branded splash screen shall be shown for about 2 seconds
  And the splash screen shall animate in and out
  And after splash exit the first view shall become interactive

Scenario: Blocking loading state appears during required data waits
  Given the user is on any view that is waiting for required data
  When the data request is in progress
  Then an animated loading overlay shall be visible
  And interaction with the underlying view shall be blocked
  And when the request completes the loading overlay shall be removed

Scenario: Startup shows loading before offers or the no-offers message
  Given the authenticated user has just left the splash screen
  When the Offers view performs its initial location resolution and search
  Then the blocking loading state shall be visible immediately
  And when it completes the offers shall be displayed or the no-offers message shall be shown

Scenario: One stable loading indicator in the feed
  Given the immersive offers feed is loading
  When a blocking loading state is active
  Then only one loading indicator shall be visible
  And no second inline progress indicator shall run after it
  And showing or hiding the indicator shall not move the feed controls

Scenario: Standard views show a titleless Material 3 app bar
  Given the authenticated user is on a standard tab destination
  When the shell chrome is rendered
  Then a Material 3 app bar shall be rendered without visible title text
  And the destination name shall still be announced to assistive technology
  And the app bar shall expose the destination's actions
  And no platform-native header exception shall apply

Scenario: Immersive presentation stays headerless under the app bar policy
  Given the authenticated user switches to the immersive offers feed
  When the shell chrome is rendered
  Then no app bar shall be rendered for the immersive presentation
  And only the immersive top bar shall remain

Scenario: Material 3 app bar preserves touch and reading-size floors
  Given the Android font scale is set to 200 percent
  And a standard tab destination has an action
  When the Material 3 app bar is rendered
  Then each action shall keep a 48 by 48 dp target and its name, role and state
  And the announced destination name shall remain available without clipping
```

## Example Inputs/Outputs
- Example input: App launch with no active session.
- Expected output: a first interactive view offering both `Login` and `Browse nearby without an account`.
- Example input: App launch with active session.
- Expected output: `Offers` view rendered first.
- Example input: Unauthenticated user selects `Browse nearby without an account`.
- Expected output: read-only Offers view rendered with a plain guest indication and no authenticated session.
- Example input: standard Offers view with a search action on Android.
- Expected output: a titleless Material 3 app bar with the search action tappable and announced, the destination name announced to assistive technology, and no platform-native header.

## Edge Cases
- Persisted session token is invalid or expired at startup; startup shall offer `Login` and `Browse nearby without an account`.
- A guest dismisses a sign-in prompt; the read-only session and the prior Offers context shall remain intact.
- A guest signs in later from `My Account`; return-context behavior shall follow `ACCOUNT.AUTH.LOGIN.001`.
- Multiple concurrent required requests shall keep the blocking loading state visible until all complete.
- If a request fails, the blocking loading state shall still be dismissed and the error state shall remain interactive.
- Repeated back invocations shall walk back through visited views and shall not close the application while a previous in-app view remains.
- Back invoked while a view is briefly replacing its content shall still resolve to the previous visited view rather than closing the application.
- A very long localized footer label shall still fit within two lines and inside the footer bounds without an ellipsis.
- A long localized destination name at 200 percent font scale shall remain fully announced while the app bar's actions stay visible and tappable; no title text is rendered.

## Non-Functional Constraints
- First visible shell and startup view should render without blocking on network responses.
- Splash display duration target is ~2 seconds with smooth animation on supported devices.
- Blocking loading animation should be lightweight and consistent across light/dark themes.

## Related Specs
- `APP.PLATFORM.CHROME.001`
- `APP.TYPOGRAPHY.001`
- `APP.HELP.CONTEXTUAL.001`
- `APP.BRAND.001`
- `APP.SHELL.005`
- `APP.API.CONNECTIVITY.001`
- `APP.CONFIG.MAPS.001`
- `APP.LOCALIZATION.001`
- `APP.THEME.001`
- `OFFERS.FEED.RESPONSIVE.001`
- `OFFERS.LAYOUT.001`
- `ACCOUNT.AUTH.LOGIN.001`
- `ACCOUNT.AUTH.REGISTER.001`
- `ACCOUNT.PROFILE.001`
- `SUGGESTIONS.SUBMIT.001`
- `REPORTS.SUBMIT.001`
- `APP.SEARCH.INTERACTION.001`
- `APP.HELP.001`
- `APP.LOCATION.FALLBACK.001`
- `APP.ONBOARD.001`
- `APP.ADAPTIVE.UX.001`
- `APP.SHELL.002`
- `APP.SHELL.003`
- `APP.SHELL.004`
- `OFFERS.GUEST.001`
- `OFFERS.EMPTY.001`
- `OFFERS.FEED.IMMERSIVE.001`
- `APP.ACCESSIBILITY.UX.001`
