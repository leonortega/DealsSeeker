Feature: Report panel matching comments
  As a contributor reporting an offer
  I want the report panel to behave like the comments panel
  So that the overlay feels like one consistent system

  Scenario: Report opens as the same panel as comments
    Given an offer is visible
    When the user selects Report
    Then the same rising panel as the comments overlay opens over the offer
    And its top app bar carries the report title, a contextual help action and a close action
    And the offer name is shown above a multiline report input
    And its primary action is pinned in the panel footer

  Scenario: Submitting a report from the panel
    Given the report panel is open with a non-empty message
    When the user selects the primary action
    Then the payload includes the offer context per REPORTS.SUBMIT.001
    And confirmable feedback is shown
    And the report completion surface replaces the panel
    And its explicit return control goes back to Offers

  Scenario: Completion from the offer detail stays above it
    Given the offer detail sheet is open
    And the report sheet was opened from that detail
    When the report submission succeeds
    Then the report completion surface shall be shown above the offer detail
    And the offer detail shall not cover it
    And its explicit return control goes back to Offers

  Scenario: Dismissing the report panel
    Given the report panel is open with a partially written message
    When the user drags the panel's top app bar down, selects its close action or presses system Back
    Then the panel leaves with its exit animation, without submitting
    And the offer list remains unchanged

  Scenario: Contextual help is reachable from the report decision
    Given the user is preparing a report
    When the user asks why reporting matters
    Then the single help surface opens with the reporting topic first
    And the report draft remains unchanged
