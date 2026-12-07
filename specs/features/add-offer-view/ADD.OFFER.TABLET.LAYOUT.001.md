# Spec: `ADD.OFFER.TABLET.LAYOUT.001`

## Metadata
- **Title**: Tablet composition for the Add Offer view
- **Version**: `v1.1`
- **Status**: Approved
- **Context/View**: Add Offer View
- **Priority**: Medium

## Purpose
Use the extra width of a tablet without changing the Add Offer controls, their behavior, or the phone-first composition.

## Preconditions
- The user is on the Add Offer view in create or edit mode.

## Trigger
- The view renders on a surface whose available width meets the tablet breakpoint used by the rest of the app.

## Requirements
- `ADD.OFFER.TABLET.LAYOUT.001-R1`: On native tablet-width surfaces, the Place step shall use the tablet presentation of its own controls: the address search, the mini map, the location label and the `Confirm Location` / `Edit Location` pair shall stay reachable together with the progress and `Back`/`Next` controls.
- `ADD.OFFER.TABLET.LAYOUT.001-R2`: On phone-width surfaces, the system shall keep the existing single-column composition in the same reading order.
- `ADD.OFFER.TABLET.LAYOUT.001-R3`: The tablet composition shall expose the same controls, labels, state, and behavior as the phone composition, with no control present twice.
- `ADD.OFFER.TABLET.LAYOUT.001-R4`: The breakpoint shall match the one used by other adaptive layouts in the application.
- `ADD.OFFER.TABLET.LAYOUT.001-R5`: Touch targets, palette roles, typing, and validation shall be unchanged by the tablet arrangement.
- `ADD.OFFER.TABLET.LAYOUT.001-R6`: A step without a tablet composition of its own shall keep one bounded form column at tablet width instead of stretching its controls across the whole surface, and shall keep the phone reading order.
- `ADD.OFFER.TABLET.LAYOUT.001-R7`: Navigation on tablet-width surfaces shall remain the app's own chrome; the view shall not draw a second navigation control of its own.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Phone width keeps one column
  Given the Add Offer view is displayed on a phone-width surface
  When the form renders
  Then image, location, description, and submit controls appear in one vertical column
  And their reading order is unchanged

Scenario: Tablet width keeps the place controls together
  Given the Add Offer view is displayed on a native tablet-width surface
  And the Place step is active
  When the step renders
  Then the address search, the mini map, the location label and the Confirm and Edit pair appear together
  And the progress and Back and Next controls remain available
  And no control appears twice

Scenario: Tablet width bounds the form column
  Given the Add Offer view is displayed on a native tablet-width surface
  And a step without a tablet composition is active
  When the step renders
  Then one bounded form column presents the step's controls in the phone order
  And the controls are not stretched across the whole surface

Scenario: Tablet composition preserves behavior
  Given the Add Offer view is in the tablet composition
  When the user confirms a location, types a description, and submits
  Then the same validation, feedback, and navigation rules apply as on a phone
```

## Example Inputs/Outputs
- Example input: 390-unit-wide phone viewport.
- Expected output: single scrolling column, identical to today.
- Example input: 1024-unit-wide tablet viewport on the Place step.
- Expected output: the place controls in one bounded column with the mini map, the location label and the Confirm/Edit pair, plus progress and Back/Next.
- Example input: 1024-unit-wide tablet viewport on the Details step.
- Expected output: the same bounded form column, controls unchanged.

## Edge Cases
- Width exactly at the tablet breakpoint.
- Landscape phone that meets the width breakpoint.
- A prefilled edit draft in either composition.
- Long localized labels wrapping in the bounded column.

## Non-Functional Constraints
- The tablet arrangement shall not add a second scaffold or duplicate any control instance.

## Related Specs
- `APP.SHELL.002`
- `ADD.OFFER.LAYOUT.001`
- `ADD.OFFER.LOCATION.001`
- `APP.ADAPTIVE.UX.001`
- `APP.ADAPTIVE.UX.002`
- `APP.M3E.001`
