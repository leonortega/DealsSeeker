# Spec: `APP.SHELL.003`

## Metadata
- **Title**: Native Route Behavior for Overlay Destinations
- **Version**: `v1.6`
- **Status**: Approved
- **Context/View**: Application Shell
- **Priority**: High

## Material 3 route headers (Android phase)
The platform-native header exception is retired. Overlay destinations and standard tab destinations shall present a titleless Material 3 app bar with a back affordance where the route supports back and the route's actions; the route name is announced to assistive technology rather than rendered as header text. The immersive presentation remains headerless as defined by `APP.SHELL.005`. Modal presentation, dismissal safeguards and view-state preservation are unchanged.

## Purpose
Define that overlay destinations use platform-native modal behavior while their header is a Material 3 app bar and their content and dismissal safeguards remain behavior-preserving.

## Preconditions
- The authenticated user is on any standard view.
- An overlay destination (`Add Offer`) or a top-level destination (`Favorites`, `Search`) can be opened from the shell.

## Trigger
- The user opens or dismisses an overlay destination.

## Requirements
- `APP.SHELL.003-R1`: The Add Offer view shall be presented with platform-native modal behavior: sheet-style semantics on iOS and full-screen modal semantics on Android.
- `APP.SHELL.003-R2`: The modal content shall use the brand visual system unchanged; no platform-native visual adaptation shall be applied.
- `APP.SHELL.003-R3`: Platform-initiated dismissal (system back, edge swipe or swipe-down gesture, as available on the platform) shall be routed through the same cancel path as the in-app Cancel action.
- `APP.SHELL.003-R4`: When the Add Offer draft has unsaved edits, platform-initiated dismissal shall show the existing discard confirmation and shall not discard data silently.
- `APP.SHELL.003-R5`: Cancelling a modal shall return the user to the underlying view with its state preserved; this includes the offers search query and radius.
- `APP.SHELL.003-R6`: The `Favorites` and `Search` destinations shall be top-level footer destinations presented without a back control or overlay behavior as defined by `APP.SHELL.001`; only `Add Offer` and offer-scoped surfaces use overlay behavior.
- `APP.SHELL.003-R7`: No platform-native close control shall be added inside the brand UI beyond what the operating system itself provides.
- `APP.SHELL.003-R8`: Overlay destinations shall present a titleless Material 3 app bar with a standard back affordance, as defined by `APP.PLATFORM.CHROME.001`; the route name shall be announced to assistive technology and no platform-native header exception shall apply in the Android phase.
- `APP.SHELL.003-R9`: Standard tab destinations shall present a titleless Material 3 app bar that exposes the route's actions; no platform-native header shall be substituted for it in the Android phase.
- `APP.SHELL.003-R10`: The Material 3 app bar shall keep its back affordance reachable where one applies and its actions independently tappable with their names, roles and states unchanged, including at 200 percent font scale.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Add Offer opens with native modal behavior
  Given the authenticated user is on a standard view
  When the user opens Add Offer
  Then platform-native modal behavior shall be used
  And the Add Offer content shall render with unchanged brand styling

Scenario: Platform dismissal with no unsaved edits
  Given the Add Offer draft has no unsaved edits
  When the user invokes a platform dismissal gesture
  Then the modal shall close and the previous view shall be shown
  And the previous view state shall be preserved

Scenario: Platform dismissal with unsaved edits
  Given the Add Offer draft has unsaved edits
  When the user invokes a platform dismissal gesture or system back
  Then the discard confirmation shall be shown
  And no draft data shall be discarded before confirmation

Scenario: Favorites and Search are top-level destinations
  Given the authenticated user opens Favorites or Search from the shared footer
  When the destination is rendered
  Then brand-styled content shall be visible
  And the shared footer shall highlight that destination
  And no back affordance or overlay presentation shall be used

Scenario: No foreign close control appears in the brand UI
  Given an overlay destination is open
  When the modal content is rendered
  Then no platform-native close button shall be drawn inside the brand-styled content

Scenario: Overlay destinations use a Material 3 app bar
  Given the authenticated user opens an overlay destination
  When the app bar is rendered
  Then a titleless Material 3 app bar shall show a back affordance
  And the destination name shall be announced to assistive technology
  And no platform-native header shall be rendered for that destination

Scenario: Standard tab destinations show a Material 3 app bar
  Given the authenticated user is on a standard tab destination
  When the app bar is rendered
  Then it shall be a titleless Material 3 app bar
  And it shall expose the route's actions
  And no platform-native header exception shall apply

Scenario: App bar stays usable at 200 percent font scale
  Given the Android font scale is set to 200 percent
  And a standard tab destination has an action
  When the Material 3 app bar is rendered
  Then the action shall remain independently tappable with its name, role and state unchanged
  And the announced destination name shall remain available without clipping
```

## Example Inputs/Outputs
- Example input: Open Add Offer, type a description, then invoke the platform back gesture.
- Expected output: Discard confirmation appears; draft remains until confirmed.
- Example input: Open Favorites from the shared footer, then select another footer destination.
- Expected output: The new destination is shown with its footer destination highlighted and no back control.

## Edge Cases
- Dismissal is invoked while a save is in progress; the modal shall not close until the save resolves, then follow its result.
- The device rotates while a modal is open; the modal shall remain open and brand-styled.
- A platform cannot provide swipe-down dismissal; system back shall still follow the cancel path.
- A low-memory event recreates the underlying view; returning from a modal shall not lose the specified view state.
- A long localized route name at 200 percent font scale shall remain fully announced while the app bar's actions stay visible and tappable; no title text is rendered.

## Non-Functional Constraints
- Modal transitions shall respect the OS animation setting without changing brand visuals.
- No new dependency shall be added solely to render modal visuals.

## Related Specs
- `APP.MODALITY.UNIFICATION.001`
- `APP.SHELL.001`
- `APP.PLATFORM.CHROME.001`
- `APP.SHELL.005`
- `APP.SHELL.002`
- `APP.SHELL.004`
- `ADD.OFFER.EXIT.001`
- `ADD.OFFER.UX.001`
- `APP.LIFECYCLE.001`
- `APP.ACCESSIBILITY.UX.004`
- `APP.BOTTOM_SHEET.001`
- `APP.ACCESSIBILITY.UX.002`
