Feature: Password recovery request from Login
  As a user who cannot sign in
  I want to request password recovery without revealing whether my account exists
  So that I can start recovering access without exposing account membership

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
