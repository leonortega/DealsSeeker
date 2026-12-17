# Spec: `APP.PERSISTENCE.001`

## Metadata
- **Title**: Concurrent Client-Server Persistence with Exactly-Once Schema Evolution
- **Version**: `v1.0`
- **Status**: Approved
- **Context/View**: Application Shell (all persisted API data)
- **Priority**: High

## Purpose
Persist application data in a client-server relational store that serves concurrent writers without global lock failures, evolving its schema exactly once, while every externally visible behavior defined by the feature specs remains unchanged.

## Preconditions
- The API is configured with a reachable relational datastore that supports multiple simultaneous writers.
- No user-visible contract (endpoint, payload, message text, ranking, or ordering) depends on the storage engine.

## Trigger
- The API starts and applies pending schema changes.
- Users concurrently register, sign in, vote, favorite, report, comment, or submit offers and feedback.
- A search executes a radius and text match.

## Requirements
- `APP.PERSISTENCE.001-R1`: The system shall persist accounts, sessions, offers, tags, images, votes, favorites, reports, comments, promotions, suggestions, and persisted log records in a client-server relational datastore that admits concurrent writers, so independent write operations shall not fail merely because another write is in progress.
- `APP.PERSISTENCE.001-R2`: Schema changes shall be applied exactly once and in a stable order at startup; when two instances start against the same datastore concurrently, a pending change shall be applied by one instance and observed as already applied by the other, never applied twice concurrently.
- `APP.PERSISTENCE.001-R3`: Persisted timestamps shall be stored as time instants, so chronological comparison, ordering, expiry, and retention behave correctly across time zones and daylight-saving transitions.
- `APP.PERSISTENCE.001-R4`: Storing a duplicate account email, a duplicate vote, or a record referencing a missing parent shall be rejected with the same user-facing outcomes defined by the owning feature specs; no storage-engine error text or code shall be exposed in an API response.
- `APP.PERSISTENCE.001-R5`: Radius matching shall select exactly the active offers whose geographic distance from the search center is within the requested radius, using a geographic index rather than scanning every offer.
- `APP.PERSISTENCE.001-R6`: Text matching shall keep the exact, fuzzy, and synonym strategies, the product-defined similarity threshold, relevance scores, and ranking defined by `OFFERS.SEARCH.SMART.001`; any database-side text indexing shall be an accelerator whose candidate set does not exclude an offer those strategies would match.
- `APP.PERSISTENCE.001-R7`: The database log sink defined by `APP.LOGGING.001` shall persist log records to a table in the same datastore without performing database I/O on the request thread, and shall retain and prune records by instant.
- `APP.PERSISTENCE.001-R8`: Housekeeping that removes expired sessions and expired promotions shall compare instants and shall not depend on file-level mechanisms of a single-file store.
- `APP.PERSISTENCE.001-R9`: The datastore connection shall be supplied by configuration (environment value overriding committed defaults), and no credential shall be required to be committed to source control for non-local environments.

## Acceptance Criteria (BDD)
```gherkin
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

Scenario: Duplicate vote keeps the existing outcome
  Given a user has voted on an offer
  When the user votes on the same offer again
  Then the vote is rejected with the existing "already submitted" outcome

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
```

## Example Inputs/Outputs
- Example input: 20 concurrent vote requests on 20 different offers.
- Expected output: all 20 succeed; no lock-related failure.
- Example input: two instances start against an empty datastore.
- Expected output: the initial schema and seed offers exist exactly once.

## Edge Cases
- The datastore is unreachable at startup: startup fails visibly instead of silently serving from an empty local file.
- The configured datastore lacks a capability the schema requires: startup fails visibly, and provisioning guidance states the capability must be pre-enabled by a privileged role, after which startup proceeds.
- A radius boundary offer: geographic distance in the datastore and the response distance agree within rounding, and the strategies' ranking is unchanged.
- Daylight-saving transitions and non-UTC offsets in stored instants: expiry and ordering remain chronological.
- Empty candidate sets: accelerator indexes return no rows and the normal empty result is produced.

## Non-Functional Constraints
- This spec defines observable persistence behavior only; the storage engine, driver, and indexing mechanisms are implementation choices recorded in the architecture documentation, never in this spec set.
- No raw latitude or longitude shall be exposed by any offer-facing surface as a consequence of geographic storage.
- Connection pooling shall bound the number of open datastore connections.

## Related Specs
- `APP.HEALTH.001`
- `OFFERS.SEARCH.SMART.001`
- `OFFERS.SEARCH.001`
- `APP.LOGGING.001`
- `ACCOUNT.AUTH.REGISTER.001`
- `ACCOUNT.AUTH.LOGIN.001`
