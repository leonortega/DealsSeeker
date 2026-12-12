# Spec: `ACCOUNT.AUTH.GOOGLE.001`

## Metadata
- **Title**: Sign in with Google
- **Version**: `v1.1`
- **Status**: Approved
- **Context/View**: Login view
- **Priority**: Medium

## Purpose
Let an existing or new user authenticate with a verified Google account, without a local password, through the same session as password sign-in.

## Preconditions
- For a successful sign-in, the Google client identifiers are configured for the running build.
- The user is on the `Login` view and is not authenticated.

## Trigger
- The user selects the Google sign-in action on `Login`.

## Requirements
- `ACCOUNT.AUTH.GOOGLE.001-R1`: The Google action shall always be displayed on `Login` below the divider of `ACCOUNT.AUTH.LOGIN.001-R14`, whether or not the Google client identifiers are configured; while they are absent, selecting the action shall report the failure of R7 without running a provider flow or starting a session.
- `ACCOUNT.AUTH.GOOGLE.001-R2`: Selecting the action shall run the platform Google account flow and obtain an identity token for the configured client.
- `ACCOUNT.AUTH.GOOGLE.001-R3`: The system shall verify the identity token with the identity provider before trusting it, including its audience and that the email is verified.
- `ACCOUNT.AUTH.GOOGLE.001-R4`: On a verified token, the system shall resolve the account by the provider subject, else by the verified email; when neither exists it shall create the account with the verified display name and email.
- `ACCOUNT.AUTH.GOOGLE.001-R5`: On success the system shall start the same authenticated session as password sign-in and follow `ACCOUNT.AUTH.LOGIN.001-R4` and `R7` for navigation.
- `ACCOUNT.AUTH.GOOGLE.001-R6`: When the user cancels the Google flow, the system shall keep the user on `Login` with no session change and no error noise.
- `ACCOUNT.AUTH.GOOGLE.001-R7`: When the token is rejected, the account is disabled, or the request fails, the system shall keep the user on `Login`, start no session, and show one localized error with a retry path.
- `ACCOUNT.AUTH.GOOGLE.001-R8`: The action shall be localized, follow the fixed reference appearance of the `Login` view, meet the touch-target floors of `APP.ACCESSIBILITY.UX.001`, and be announced with its purpose by assistive technology.
- `ACCOUNT.AUTH.GOOGLE.001-R9`: An account created through Google shall not gain a local password through this flow; password sign-in for it remains unavailable until a password recovery flow that supports it is defined.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Google action is always presented
  Given the Google client identifiers are not configured
  When Login is rendered
  Then the Google sign-in action is displayed below the divider
  When the user selects it
  Then the localized failure is shown
  And no provider flow runs and no session starts

Scenario: Verified Google account signs in
  Given the Google client identifiers are configured
  And a verified identity token for an existing Google account
  When the user completes the Google flow
  Then the token is verified and the account is resolved by provider subject
  And an authenticated session starts
  And the Offers view is displayed

Scenario: First Google sign-in creates the account
  Given no account exists for the verified Google email
  When the user completes the Google flow
  Then an account is created from the verified display name and email
  And an authenticated session starts

Scenario: Cancelled Google flow changes nothing
  Given the Google flow was opened from Login
  When the user cancels it
  Then the user stays on Login
  And no session is created or changed
  And no error is announced

Scenario: Rejected token or disabled account keeps the user on Login
  Given a verified-safe token is unavailable, or the account is disabled
  When the Google flow completes
  Then no session starts
  And the user stays on Login
  And one localized error with a retry path is shown

Scenario: Google account cannot use password sign-in
  Given an account was created through Google
  And no local password was set
  When the user submits any password for that email
  Then authentication is rejected
  And the invalid credentials error is shown
```

## Example Inputs/Outputs
- Example input: `POST /api/auth/google` with `{ "idToken": "<Google ID token>" }`.
- Expected output: the same session payload as password sign-in, or `401` when the token cannot be verified.
- Example input: Google flow cancelled by the user.
- Expected output: no request is sent and Login stays unchanged.

## Edge Cases
- The provider returns an email that is not verified; the sign-in is rejected.
- The token audience does not match the configured client; the sign-in is rejected.
- The provider subject is already linked to a different email than the token.
- Network failure during token verification keeps the user on Login with a retryable error.
- The Google action keeps its 48dp target and remains announced at 200 percent text scaling.
- While the client identifiers are absent, every selection reports the same failure and never starts a session.

## Non-Functional Constraints
- The identity token shall never be persisted, logged or rendered.
- Verification shall use the identity provider's own validation endpoint or an equivalent signature check, not client-provided claims alone.

## Related Specs
- `ACCOUNT.AUTH.LOGIN.001`
- `ACCOUNT.AUTH.PASSWORD.001`
- `ACCOUNT.PROFILE.001`
- `APP.ACCESSIBILITY.UX.001`
- `APP.LOCALIZATION.001`
