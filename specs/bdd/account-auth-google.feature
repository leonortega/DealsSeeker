Feature: Sign in with Google
  As a user with a Google account
  I want to sign in without a local password
  So that I can reach the same session as password sign-in

  Scenario: Google action is always presented
    Given the Google client identifiers are not configured
    When Login is rendered
    Then the Google sign-in action is displayed below the divider
    And selecting it shows the localized failure without starting a session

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
