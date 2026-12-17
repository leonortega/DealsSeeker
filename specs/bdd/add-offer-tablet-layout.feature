Feature: Tablet composition for Add Offer view
  As a community contributor on a tablet
  I want the form to keep its controls together at the available width
  So that I can search, place and describe an offer without stretching the form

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
