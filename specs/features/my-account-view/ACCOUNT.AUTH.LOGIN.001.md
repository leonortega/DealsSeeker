# Spec: `ACCOUNT.AUTH.LOGIN.001`

## Metadata
- **Title**: Login View and Authentication
- **Version**: `v1.13`
- **Status**: Approved
- **Context/View**: Login View
- **Priority**: High

## Purpose
Allow an existing user to authenticate from Login view and enter the app flow.

## Preconditions
- User account already exists.
- User is not authenticated.

## Trigger
- User opens `Login` view or submits login credentials.

## Requirements
- `ACCOUNT.AUTH.LOGIN.001-R1`: The system shall provide a dedicated `Login` view with user/email and password inputs.
- `ACCOUNT.AUTH.LOGIN.001-R2`: The `Login` view shall provide a link to the `Create User` view.
- `ACCOUNT.AUTH.LOGIN.001-R3`: The system shall authenticate valid credentials and start a user session.
- `ACCOUNT.AUTH.LOGIN.001-R4`: After successful login, the system shall navigate to `Offers`, or shall return to the prior Offers context when R7 applies.
- `ACCOUNT.AUTH.LOGIN.001-R5`: The system shall reject invalid credentials with a clear error shown in place on the same `Login` view and keep the user on `Login` with the entered credentials preserved, as defined in R16.
- `ACCOUNT.AUTH.LOGIN.001-R6`: The `Login` view shall provide an explicit `Browse nearby without an account` entry point, presented as a button immediately after the brand lockup as defined in R14, that starts the read-only guest session defined in `OFFERS.GUEST.001` without creating an authenticated session.
- `ACCOUNT.AUTH.LOGIN.001-R7`: When sign-in was entered from a guest contribution prompt, successful login shall return the user to the prior Offers context, restoring the search query, coverage radius, presentation mode and any open offer as defined in `OFFERS.GUEST.001`.
- `ACCOUNT.AUTH.LOGIN.001-R8`: If sign-in from that prompt is cancelled or fails, the system shall keep the guest session active and restore the preserved context.
- `ACCOUNT.AUTH.LOGIN.001-R9`: The sign-in guard for a gated contribution shall offer a contextual help affordance that opens the same help surface with the topic for that action first, as defined in `APP.HELP.CONTEXTUAL.001`, without leaving the sign-in prompt or losing the preserved Offers context.
- `ACCOUNT.AUTH.LOGIN.001-R10`: The `Login` view shall not present the application footer navigation; as a pre-session surface it shall expose only the sign-in form, its secondary sign-in actions, the account links, the guest entry and the help control.
- `ACCOUNT.AUTH.LOGIN.001-R11`: The `Login` view shall present a trailing help control in the header action slot — the same position the help control holds on every other view — that opens the single help surface defined in `APP.HELP.001` with the `why an account is needed` topic shown first, without navigating away from `Login`.
- `ACCOUNT.AUTH.LOGIN.001-R12`: The `Login` view shall expose a `Forgot password` entry that starts the password recovery request flow defined in `ACCOUNT.AUTH.PASSWORD.001` without leaving `Login`.
- `ACCOUNT.AUTH.LOGIN.001-R13`: `Login` shall always expose the Google sign-in action defined in `ACCOUNT.AUTH.GOOGLE.001` as a secondary sign-in action below the divider, whether or not its client identifiers are configured.
- `ACCOUNT.AUTH.LOGIN.001-R14`: `Login` shall present its controls in one fixed order: the brand lockup, the guest entry presented as a button, a localized line introducing the sign-in form (in the default presentation, `or if you already have one`), the email and password fields, `Forgot password`, the primary sign-in action, a localized `or continue with` divider, the Google action, and last the create-account link.
- `ACCOUNT.AUTH.LOGIN.001-R15`: `Login` shall present the approved reference design of `APP.THEME.001-R21`, `APP.BRAND.001-R11` and `APP.M3E.001-R11` as its true appearance — authored backdrop and lockup, filled fields and authored action colors — with its light authored colors in light appearance and its dark authored counterpart (`APP.THEME.001-R23`) in dark appearance; the trailing help control of R11 remains available over that backdrop.
- `ACCOUNT.AUTH.LOGIN.001-R16`: A failed sign-in shall not replace the `Login` view or present a separate validation view: the fields shall carry the error styling in place, the failure message shall be shown on `Login` beside the password field, and correcting either field shall clear the error in place, as defined by `APP.VALIDATION.001-R12` through `R14`. A sign-in rejected with invalid credentials shall not be reported as an expired session: the failure message shall stay until corrected or dismissed, never swapped for a session-expired notice.
- `ACCOUNT.AUTH.LOGIN.001-R17`: Consecutive failed sign-in attempts for one account shall be counted server-side: the third failure shall warn that one attempt remains, and the fourth failure shall block sign-in for that account for 15 minutes, during which every sign-in attempt — even with the correct password — shall be refused with an error stating the remaining block time and pointing to password recovery. A successful sign-in shall clear the count, and the count shall reset when the block expires.

## Acceptance Criteria (BDD)
```gherkin
Scenario: Successful login
  Given a registered user exists
  And the user is on Login view
  When the user submits valid credentials
  Then the user shall be authenticated
  And a session shall be established
  And the Offers view shall be displayed

Scenario: Invalid login
  Given a registered user exists
  And the user is on Login view
  When the user submits invalid credentials
  Then authentication shall fail
  And an error message shall be shown on the same Login view
  And Login view shall remain displayed with the entered credentials preserved
  And correcting a field shall clear the error in place
  And the error shall not be replaced by a session-expired notice

Scenario: Repeated failed sign-ins warn then block the account
  Given the user is on Login view
  When the user submits a wrong password three times
  Then the third failure shall warn that one attempt remains before a block
  When the user submits a wrong password a fourth time
  Then the account shall be blocked for 15 minutes
  And the error shall say so and point to password recovery
  When the user submits again while blocked, even with the correct password
  Then sign-in shall still be refused until the block expires

Scenario: Login view links to Create User
  Given the user is on Login view
  When the user selects the Create User link
  Then the Create User view shall be displayed

Scenario: Login view offers a read-only guest browse entry point
  Given the user is not authenticated and is on Login view
  When the user selects "Browse nearby without an account"
  Then the read-only Offers view shall be displayed
  And no authenticated session shall be created

Scenario: Successful login from a guest prompt returns to the prior context
  Given a guest was prompted to sign in from Offers with query "coffee", a 1000 meter radius, the immersive presentation and offer "off-100" open
  When the user submits valid credentials
  Then the guest session shall end and an authenticated session shall begin
  And the immersive presentation, the query, the radius and offer "off-100" shall be restored

Scenario: Cancelled or failed login from a guest prompt preserves the guest context
  Given a guest was prompted to sign in from Offers with an active query
  When the user cancels the prompt or submits invalid credentials
  Then the guest session shall remain active
  And the query, radius, presentation mode and open offer shall be unchanged

Scenario: Sign-in guard offers contextual help
  Given a sign-in guard is shown for a gated contribution action
  When the user selects its contextual help affordance
  Then the same help surface opens with the topic for that action shown first
  And the sign-in prompt and preserved Offers context remain unchanged
  And dismissing help returns focus to the affordance

Scenario: Login is a pre-session surface without the footer navigation
  Given the user is not authenticated and is on Login view
  When the view is rendered
  Then no footer navigation is displayed
  And the sign-in form, its secondary sign-in actions, the account links, the guest entry and the help control remain available

Scenario: Login explains why an account is needed
  Given the user is on Login view
  When the user selects the trailing help control
  Then the same help surface opens with the "why an account is needed" topic shown first
  And the user remains on Login with the entered credentials preserved

Scenario: Login offers password recovery
  Given the user is on Login view
  And the user has entered an email address
  When the user selects "Forgot password"
  Then the recovery request flow opens with that email prefilled
  And no session is created or changed

Scenario: Google entry is always presented
  Given the Google sign-in entry point is not configured
  When Login is rendered
  Then the Google sign-in action is displayed below the divider
  And selecting it reports the localized failure without starting a session

Scenario: Login presents the reference composition in one order
  Given the user is not authenticated and is on Login view
  When the view is rendered in either system appearance
  Then the approved reference design is presented identically in both
  And the controls appear in the order lockup, guest button, account line, email, password, Forgot password, Sign in, divider, Google, Create an account
  And the guest entry is presented as a button, not a text link
  And the guest button is followed by the localized line "or if you already have one" introducing the sign-in form
  And the trailing help control remains available
```

## Example Inputs/Outputs
- Example input: valid email and password.
- Expected output: authenticated session state and navigation to `Offers`.
- Example input: an unauthenticated user selects `Browse nearby without an account` on Login.
- Expected output: read-only Offers view with no authenticated session.
- Example input: an unauthenticated user selects the trailing help control or `Forgot password` on Login.
- Expected output: the help surface opens on why an account is needed, or the recovery request opens with the entered email; Login stays mounted.
- Example input: a guest prompted from an offer with query `coffee` signs in successfully.
- Expected output: the prior Offers view, query, radius, presentation and open offer are restored.

## Edge Cases
- Empty credentials should be rejected.
- Locked or disabled accounts should not be authenticated.
- A guest sign-in prompt dismissed with the back gesture shall leave the guest context unchanged.
- Sign-in entered directly from Login (not from a guest prompt) shall still navigate to `Offers`.
- Contextual help opened from the sign-in guard leaves the preserved Offers context unchanged on dismissal.
- The trailing help control keeps its 48dp target and stays reachable at 200 percent text scaling and when the keyboard is open.
- Password recovery opened from Login keeps the typed email and password when it is dismissed.
- The approved reference design keeps every control and its text legible at 200 percent scaling; the guest button and the account line under it remain reachable above the fields and are not clipped when the keyboard is open.

## Non-Functional Constraints
- Login outcome should be returned promptly and not block the UI.

## Related Specs
- `ACCOUNT.AUTH.REGISTER.001`
- `ACCOUNT.AUTH.INPUT.001`
- `APP.SHELL.001`
- `ACCOUNT.PROFILE.001`
- `APP.ACCESSIBILITY.UX.002`
- `APP.ACCESSIBILITY.UX.003`
- `ACCOUNT.AUTH.KEYBOARD.001`
- `OFFERS.GUEST.001`
- `OFFERS.EMPTY.001`
- `APP.HELP.CONTEXTUAL.001`
- `APP.HELP.001`
- `ACCOUNT.AUTH.PASSWORD.001`
- `ACCOUNT.AUTH.GOOGLE.001`
- `APP.PERSISTENCE.001`
