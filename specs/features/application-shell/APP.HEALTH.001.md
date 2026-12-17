# Spec: `APP.HEALTH.001`

## Metadata
- **Title**: API Liveness and Datastore-Aware Readiness
- **Version**: `v1.0`
- **Status**: Approved
- **Context/View**: Application Shell (API health signals)
- **Priority**: High

## Purpose
Let an operator or orchestrator tell whether the API process is alive and whether it can actually serve traffic, which requires the configured datastore to be reachable.

## Preconditions
- The API is running.
- A datastore connection is configured.

## Trigger
- An operator, deployment pipeline, or monitoring system probes a health endpoint.

## Requirements
- `APP.HEALTH.001-R1`: The API shall expose a liveness signal that reports healthy while the process can serve requests, independently of the datastore.
- `APP.HEALTH.001-R2`: The API shall expose a readiness signal that reports healthy only when the process can serve requests and the configured datastore answers a probe query on a connection taken from the pool.
- `APP.HEALTH.001-R3`: When the datastore is unreachable, rejects the connection, or does not answer within a bounded probe time, the readiness signal shall report unhealthy while the liveness signal remains healthy.
- `APP.HEALTH.001-R4`: A readiness probe shall release its datastore connection when it completes, whether it succeeded, failed, or timed out.
- `APP.HEALTH.001-R5`: Health responses shall identify each check by a stable name and its status, and shall not expose credentials, connection strings, or datastore error text.

## Acceptance Criteria (BDD)
```gherkin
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
```

## Example Inputs/Outputs
- Example input: `GET /health/live` while PostgreSQL is stopped.
- Expected output: HTTP 200 with a healthy liveness report.
- Example input: `GET /health/ready` with the datastore reachable.
- Expected output: HTTP 200 with a healthy report naming `self` and the datastore check.
- Example input: `GET /health/ready` with the datastore unreachable.
- Expected output: HTTP 503 with an unhealthy report and no connection details.

## Edge Cases
- The connection pool is exhausted: the probe waits no longer than the bounded probe time and reports unhealthy.
- Authentication to the datastore fails: readiness is unhealthy; no credential appears in the response.
- Concurrent probes: each probe uses and releases its own connection.

## Non-Functional Constraints
- Probe time shall be bounded so readiness fails fast instead of hanging on a stalled datastore.
- The probe shall not perform data changes.

## Related Specs
- `APP.PERSISTENCE.001`
