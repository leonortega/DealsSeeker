# Spec: `ACCOUNT.AUTH.PASSWORD.001`

## Metadata
- **Title**: Password recovery request from Login
- **Version**: `v1.2`
- **Status**: Approved
- **Context/View**: Login view
- **Priority**: Medium

## Purpose
Let a user who cannot sign in request password recovery without revealing whether an account exists.

## Preconditions
- The user is on the `Login` view and is not authenticated.

## Trigger
- The user selects the `Forgot password` entry on `Login`.

## Requirements
- `ACCOUNT.AUTH.PASSWORD.001-R1`: The `Login` view shall present a `Forgot password` entry as a secondary action of the sign-in form.
- `ACCOUNT.AUTH.PASSWORD.001-R2`: Selecting the entry shall open a recovery request surface with one email field, prefilled with the email typed on `Login` when it is a syntactically valid address.
- `ACCOUNT.AUTH.PASSWORD.001-R3`: Submitting a syntactically valid email shall send one recovery request and show one neutral confirmation stating that instructions were sent when an account exists, without revealing whether the account exists; the request preamble shall not be shown alongside the confirmation, so the account-existence sentence appears only once.
- `ACCOUNT.AUTH.PASSWORD.001-R4`: An empty or malformed email shall be rejected in place without sending a request and without dismissing the recovery surface.
- `ACCOUNT.AUTH.PASSWORD.001-R5`: The recovery request shall not create, change, extend or end any session, and shall not reveal account existence through status code, response copy or the number of requests the client sends.
- `ACCOUNT.AUTH.PASSWORD.001-R6`: The confirmation and the recovery surface shall be dismissible; dismissing shall return to `Login` with the typed email and password preserved.
- `ACCOUNT.AUTH.PASSWORD.001-R7`: A failed request shall show a retryable error that keeps the entered email and does not claim that instructions were sent.
- `ACCOUNT.AUTH.PASSWORD.001-R8`: The entry, surface, confirmation and errors shall be localized, present the Login reference design of `APP.THEME.001-R21` (filled field with leading icon chip and authored action colors over the Login surface), meet the touch-target floors of `APP.ACCESSIBILITY.UX.001`, and be announced by assistive technology.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Forgot password opens a prefilled request
  Given the user is on Login with the email "name@example.com"
  When the user selects "Forgot password"
  Then the recovery request surface opens with "name@example.com" prefilled
  And the user remains on Login underneath

Scenario: Request shows a neutral confirmation
  Given the recovery request surface is open with a valid email
  When the user submits it successfully
  Then one neutral confirmation is shown
  And the request instructions are not repeated above it
  And it does not state whether an account exists
  And no session is created, changed or ended

Scenario: Invalid email is rejected in place
  Given the recovery request surface is open
  When the user submits an empty or malformed email
  Then the request is not sent
  And an inline error is shown beside the email field
  And the surface stays open

Scenario: Failed request keeps the email and offers retry
  Given the recovery request surface is open with a valid email
  When the request fails
  Then a retryable error is shown
  And the entered email is preserved
  And no "instructions sent" confirmation is shown

Scenario: Dismissal returns to Login with credentials preserved
  Given the recovery request surface or its confirmation is open
  When the user dismisses it
  Then Login is displayed again
  And the typed email and password are unchanged
```

## Example Inputs/Outputs
- Example input: `POST /api/auth/password/forgot` with `{ "email": "name@example.com" }`.
- Expected output: `202 Accepted` with no body that reveals whether the account exists.
- Example input: Login email `name@example.com`, then `Forgot password`.
- Expected output: the recovery surface opens with `name@example.com` prefilled.

## Edge Cases
- Email with surrounding whitespace is trimmed before validation and submission.
- Request submitted while offline shows the retryable error, not the confirmation.
- Recovery opened, dismissed, then reopened keeps the last entered email.
- 200 percent text scaling keeps the surface dismissible without clipping.
- Long localized confirmation text wraps without hiding the dismiss control.

## Non-Functional Constraints
- Requests shall be idempotent from the user's point of view: submitting twice produces at most the same neutral outcome.
- No account identifier, token or reset code shall be shown in the client confirmation.

## Related Specs
- `ACCOUNT.AUTH.LOGIN.001`
- `ACCOUNT.AUTH.INPUT.001`
- `APP.HELP.001`
- `APP.ACCESSIBILITY.UX.001`
- `APP.LOCALIZATION.001`
