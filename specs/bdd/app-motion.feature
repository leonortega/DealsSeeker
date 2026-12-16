Feature: Unified Material 3 Expressive motion
  As a user
  I want every transition, selection, open/close and layout change to move with one spring-and-easing system
  So that the app feels coherent and calm, and honors my Remove animations setting everywhere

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
