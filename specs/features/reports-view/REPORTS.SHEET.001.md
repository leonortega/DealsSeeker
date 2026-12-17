# Spec: `REPORTS.SHEET.001`

## Metadata
- **Title**: Report Panel Matching Comments
- **Version**: `v1.4`
- **Status**: Approved
- **Context/View**: Reports, Offers overlays
- **Priority**: Medium

## Purpose
Give report submission the same look, feel and interaction model as the offer comments overlay.

## Preconditions
- An offer is visible in the standard or immersive Offers presentation.
- The user is authenticated.

## Trigger
- The user selects Report on an offer.

## Requirements
- `REPORTS.SHEET.001-R1`: The report overlay shall be presented on the same rising panel as the comments overlay (`APP.BOTTOM_SHEET.001`): it shall rise from the bottom of the window, stop just below the top with rounded top corners and a grabber line centered at its top edge, and show its title and a close action in its top app bar; the close action, a downward drag of that bar and system Back shall dismiss it the same way.
- `REPORTS.SHEET.001-R2`: The report panel shall use the same surface, corner radii, title typography, offer name treatment, multiline input, status line and primary action placement as the comments panel, including its contextual help action in the panel's top app bar.
- `REPORTS.SHEET.001-R3`: The report sheet shall not expose raw user or offer identifiers as user input.
- `REPORTS.SHEET.001-R4`: A successful submission shall show confirmable feedback, then replace the panel with the report completion surface, whose explicit return control goes back to Offers as defined in `APP.SHELL.001-R7`.
- `REPORTS.SHEET.001-R5`: Dismissing the sheet shall not change the offer or its report state.
- `REPORTS.SHEET.001-R6`: The behavior shall be identical in both presentations, themes and supported languages.
- `REPORTS.SHEET.001-R7`: The report surface shall offer a contextual help affordance that opens the same help surface with the reporting topic first, as defined in `APP.HELP.CONTEXTUAL.001`, without closing the report surface, submitting the draft, or leaving the Offers view.
- `REPORTS.SHEET.001-R8`: The report completion surface shall be presented as the active surface above the context from which the report was opened, including the offer detail sheet, without requiring that context to be dismissed first; its explicit return control still returns to Offers.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Report opens as the same panel as comments
  Given an offer is visible
  When the user selects Report
  Then the same rising panel as the comments overlay opens over the offer
  And its top app bar carries the report title, a contextual help action and a close action
  And the offer name is shown above a multiline report input
  And its primary action is pinned in the panel footer

Scenario: Submitting a report from the sheet
  Given the report sheet is open with a non-empty message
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

Scenario: Contextual help opens from the report sheet
  Given the report sheet is open with a partially written message
  When the user selects its contextual help affordance
  Then the same help surface opens with reporting an offer shown first
  And the report sheet and its message remain open
  And dismissing help returns focus to the affordance
```

## Example Inputs/Outputs
- Example input: select Report on an offer, type a reason, tap Send Report.
- Expected output: feedback appears, the completion surface replaces the panel, and Offers is displayed once the explicit return control is used.

## Edge Cases
- Empty message submission.
- Failed submission while the sheet stays open.
- Sheet dismissed while the submit request is in flight.
- Large text and long localized labels.
- Contextual help opened while the report draft is partially written.

## Non-Functional Constraints
- No new visual component library shall be added; reuse the comments sheet styling pattern.

- `REPORTS.REASONS.001`

## Related Specs
- `REPORTS.SUBMIT.001`
- `REPORTS.OFFER.PREFILL.001`
- `APP.BOTTOM_SHEET.001`
- `OFFERS.DETAIL.ACTIONS.001`
- `APP.HELP.CONTEXTUAL.001`
- `APP.HELP.001`
