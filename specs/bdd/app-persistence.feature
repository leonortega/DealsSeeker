Feature: Concurrent client-server persistence
  As the system
  I want every persisted behavior to survive the move to a concurrent relational store
  So that users see identical outcomes while writers no longer lock each other out

  Scenario: Concurrent writers do not lock each other out
    Given offers exist for two different users
    When both users vote, favorite, and comment at the same time
    Then every operation completes with its normal success outcome
    And no operation fails with a datastore lock error

  Scenario: Two instances starting together apply a migration once
    Given a pending schema change exists
    When two API instances start against the same datastore at the same time
    Then the change is applied exactly once
    And both instances become ready and serve requests

  Scenario: Duplicate email keeps the existing outcome
    Given an account exists for an email address
    When a second registration uses the same email address
    Then registration is rejected with the existing "already exists" outcome
    And the response contains no storage-engine error text

  Scenario: Expired session is rejected by instant comparison
    Given a session whose expiry instant is in the past in another time zone
    When its token is presented
    Then the profile is not resolved

  Scenario: Radius search uses geographic matching
    Given active offers inside and outside the requested radius
    When a search executes with that radius and an empty query
    Then exactly the inside offers are returned
    And map markers represent the same set

  Scenario: Smart search semantics survive the storage change
    Given an offer tagged "coffee"
    When the user searches for "coffe"
    Then the offer is returned through fuzzy matching with its existing relevance score and strategy
    And results remain ordered by relevance before distance

  Scenario: Database log sink persists without blocking requests
    Given the database log sink is enabled
    When runtime log events are emitted during requests
    Then the events are written to the logs table by the background writer
    And request handling does not wait on log writes

  Scenario: Expired rows are swept by instant
    Given expired sessions and expired promotions exist
    When the housekeeping sweep runs
    Then those rows are removed and unexpired rows remain
