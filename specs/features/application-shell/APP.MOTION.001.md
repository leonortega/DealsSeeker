# Spec: `APP.MOTION.001`

## Metadata
- **Title**: Unified Material 3 Expressive Motion for Every Animation
- **Version**: `v1.0`
- **Status**: Approved
- **Context/View**: Application Shell (all screens)
- **Priority**: High

## Purpose
Every animation in the app — view transitions, open/close, value and selection changes, color changes, layout changes and gesture motion — follows one Material 3 Expressive motion system driven by shared tokens, with the system Remove animations setting honored everywhere.

## Preconditions
- Application shell is available on Android.
- The system Remove animations (reduced motion) preference may be on or off.

## Trigger
- App startup, a route or view change, a control state change, a theme/appearance change, a sheet open/close or drag, or a layout change.

## Requirements
- `APP.MOTION.001-R1`: One shared motion token set shall govern every animation in the app: named spring presets for spatial tokens (standard and expressive, plus a surface/sheet preset) and named durations with an emphasized easing curve for effect tokens (opacity and color). No view shall hard-code its own spring physics, duration or easing curve; spatial tokens may spring with a slight overshoot only in the expressive preset, while effect tokens shall not overshoot.
- `APP.MOTION.001-R2`: Transitions between views shall animate and shall never be an unanimated cut: destination changes cross-fade, the sign-in/create-account pair slides directionally with navigation direction, a modal destination rises from the bottom, and tab destination changes cross-fade with the shared standard spring, as defined by `APP.M3E.001-R13`.
- `APP.MOTION.001-R3`: Within-view content replacements — the Feed/Map presentation, the feed offer, the Add Offer step and the account destination — shall cross-fade with the shared effect duration and emphasized easing.
- `APP.MOTION.001-R4`: Sheets and rising panels shall enter with a spring rise from below, follow a header drag one-to-one with the finger, spring back on release below the dismiss threshold, and exit with the shared medium effect duration when dismissed by drag past the threshold, fast flick, close action, system Back or an external close request; the exit shall complete before the panel unmounts.
- `APP.MOTION.001-R5`: Control state and value changes shall animate: segmented and pill selection backgrounds shall tween their container color with the emphasized easing, switches, radios, sliders and native Material buttons shall keep their platform state animation, favorite and similar toggles shall change state visibly at once with the control's own feedback, and press feedback shall be present on every tappable surface.
- `APP.MOTION.001-R6`: Layout changes shall animate with the standard spring (position and size together): photo-grid reordering and resizing, tile drag lift and snap-back with spring physics handed off from the finger velocity.
- `APP.MOTION.001-R7`: Color changes shall animate where a surface's color changes by state (selection, emphasis) through the shared color tween; an appearance (light/dark) change shall recolor every surface immediately to the new scheme without remounting content, losing typed state, or restarting the view, and surfaces using the animated color treatment shall cross-tween to the new scheme colors.
- `APP.MOTION.001-R8`: When the system Remove animations setting is enabled, every animation in R2–R7 shall resolve to its final state immediately or through a non-animated crossfade: springs become instant, sheet entry/exit snap without travel, layout animation is disabled, and tab transitions complete without spring travel; feedback and state meaning shall not be removed, as defined by `APP.ADAPTIVE.UX.002-R4/R6`.
- `APP.MOTION.001-R9`: Animations shall run on transform, opacity and color only; no animation shall change settled layout geometry after first presentation, resize a control by animating layout properties in a way that shifts siblings, or drop frames by running animation work on the script thread.

## Acceptance Criteria (BDD)
```gherkin
Scenario: View and destination changes animate
  Given the app is running with animations enabled
  When the user switches tab destination, opens the modal destination, or moves between sign-in and create-account
  Then tabs cross-fade with the standard spring
  And the modal destination rises from the bottom
  And sign-in/create-account slide in the navigation direction
  And no change is an unanimated cut

Scenario: Within-view replacements cross-fade
  Given the user is on Offers, Add Offer or My Account
  When the Feed/Map presentation, the feed offer, the Add Offer step or the account destination changes
  Then the new content cross-fades in with the shared emphasized fade

Scenario: Rising panel opens, drags and closes with spring motion
  Given a rising panel is opened
  When it enters, is dragged by its header and released, then dismissed
  Then it rises with the sheet spring
  And it follows the finger one-to-one while dragging
  And it springs back below the dismiss threshold or exits and unmounts above it

Scenario: Selection and value changes animate
  Given a segmented switch, filter pill, switch or favorite toggle is shown
  When its selection or value changes
  Then its container color tweens with the emphasized easing
  And the switch, chip or button state animates with its platform motion
  And press feedback is visible on the control

Scenario: Layout changes spring
  Given photos are being reordered in the Add Offer photo grid
  When a tile is lifted, moved and released
  Then the tile lifts with spring physics
  And siblings animate to their new positions with the standard spring
  And the tile snaps back with the spring handoff

Scenario: Appearance change recolors without remounting
  Given the user is mid-entry in a form in light appearance
  When the appearance changes to dark
  Then every surface recolors to the dark scheme at once
  And typed values and scroll position are preserved
  And animated surfaces cross-tween their colors

Scenario: Reduced motion replaces every animation
  Given the system Remove animations setting is enabled
  When a view change, sheet open/close, selection change or layout change would occur
  Then each resolves immediately or as a non-animated crossfade
  And no spring travel, sheet rise or layout animation occurs
  And the same final state and controls are presented

Scenario: Motion comes only from the shared tokens
  Given the motion audit is performed
  When every animation site in the app is inspected
  Then each uses the shared spring presets or the shared durations and easing
  And no view hard-codes its own spring physics or duration
```

## Example Inputs/Outputs
- Example input: tab switch Offers → Account with animations on.
- Expected output: outgoing scene fades while incoming fades in on the standard spring progress; no cut.
- Example input: drag the comments panel header halfway and release.
- Expected output: panel follows the finger, then springs back to rest.
- Example input: Remove animations on, open the comments panel.
- Expected output: panel is present immediately at rest; close action and content unchanged.

## Edge Cases
- Reduced motion toggled while a sheet is mid-drag: the release resolves immediately to rest or dismissal.
- Appearance change while a sheet exit is running: the exit completes and the panel unmounts once.
- Rapid repeated selection changes: the color tween retargets from the current color without restarting from the origin.
- A drag that begins before the sheet has finished entering: the drag takes over from the current position.

## Non-Functional Constraints
- Animations shall not block input beyond the sheet exit that precedes unmount, and shall not delay the first presentation of a view's settled geometry (`APP.M3E.001-R12`).
- Motion token values shall live in the single theme module; durations and spring physics shall not be duplicated per view.

## Related Specs
- `APP.M3E.001`
- `APP.PLATFORM.CHROME.001`
- `APP.SHELL.002`
- `APP.ADAPTIVE.UX.002`
- `OFFERS.UX.003`
