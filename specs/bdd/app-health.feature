Feature: API liveness and datastore-aware readiness
  As an operator or orchestrator
  I want health signals that separate process liveness from datastore readiness
  So that a deployment is only reported ready when it can actually serve traffic

  Scenario: Liveness does not depend on the datastore
    Given the datastore is unreachable
    When the liveness endpoint is probed
    Then it reports healthy

  Scenario: Readiness reports the datastore when reachable
    Given the datastore accepts connections
    When the readiness endpoint is probed
    Then it reports healthy
    And the report names the datastore check

  Scenario: Readiness is unhealthy when the datastore is unreachable
    Given the datastore rejects connections
    When the readiness endpoint is probed
    Then it reports unhealthy
    And the response contains no credential or connection-string detail

  Scenario: A slow datastore is bounded
    Given the datastore accepts connections but never answers
    When the readiness endpoint is probed
    Then it reports unhealthy within the bounded probe time

  Scenario: Probe connection is released
    Given a readiness probe has completed
    When the next request needs a pooled connection
    Then a connection is available
