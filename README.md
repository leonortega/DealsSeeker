# DealsSeeker (.NET 10 Option 1)

Implementation stack:
- `DealsSeeker.ReactNative`: Expo/React Native **Android** client (Material 3 Expressive, `@expo/ui` Jetpack Compose).
- `DealsSeeker.Api`: ASP.NET Core 10 Minimal API.
- `DealsSeeker.Shared`: shared contracts/models.

## Solution
- `DealsSeeker.sln`
- `src/DealsSeeker.ReactNative`
- `src/DealsSeeker.Api`
- `src/DealsSeeker.Shared`

## UI source of truth
Android draws the approved M3E Canvas design set in `m3e-build/design.json`
(51 frames) through one generic renderer:

- `src/DealsSeeker.ReactNative/src/m3e/design.json` — the frames the app renders.
- `src/DealsSeeker.ReactNative/src/m3e/frame.android.tsx` — the frame renderer (structure, geometry, bindings).
- `src/DealsSeeker.ReactNative/src/m3e/kit.android.tsx` — the Material 3 primitives (`Host`, buttons, fields, sheets, snackbars, dialogs, progress).
- `src/DealsSeeker.ReactNative/src/screens/*Bindings.ts` / `*.tsx` — the state → frame mapping per view, unit-tested without Compose or a device.

The design contract and the scenarios it must pass: `specs/features/application-shell/APP.M3E.001.md` and `specs/bdd/app-m3e-android.feature`. The set is assembled from the `m3e-build/` modules (`build.mjs`, `engine.mjs`, `screens-*.mjs`).

## Specs and BDD
Behavior is specified before code (`AGENTS.md` "Change Workflow"):

- `specs/features/<view-slug>/` — one atomic behavioral spec per file (`<VIEW>.<AREA>.<NNN>`).
- `specs/bdd/*.feature` — the Gherkin scenarios that must pass.
- `specs/contracts/json-schema/`, `specs/examples/` — data contracts and fixtures.
- `specs/traceability/TRACEABILITY.md` — spec → feature file → contract → examples.
- `specs/glossary.md`, `specs/decisions/` — shared terms and recorded decisions.

View groups: Application Shell, My Account, Offers, Add Offer, Suggestions, Reports, Favorites, Help.

## Run (React Native UI + API, two terminals)
The React Native client expects the API on port **5005**. Both scripts start the API and the client
in separate terminals; close each terminal with `Ctrl+C`.

| Command | Effect |
|---|---|
| `.\scripts\run-expo-go.ps1` | Start the API and Metro for a physical device running Expo Go (tunnel mode) |
| `.\scripts\run-expo-go.ps1 -Clear` | Same, clearing the Metro cache after dependency/config changes |
| `.\scripts\run-expo-go.ps1 -MetroHost lan` | Use the LAN address instead of the tunnel (port 8081 must be reachable from the device) |
| `.\scripts\run-reactnative-android.ps1` | Start the API and build/launch a local native Android app on an emulator or USB device |
| `.\scripts\run-reactnative-android.ps1 -Target api` | Run only the API, in the current terminal |

The API base URL handed to the client follows the chosen platform:

| Platform | API base URL |
|---|---|
| `android` emulator | `http://10.0.2.2:5005` — the emulator alias for the host |
| physical device | `http://<machine-lan-ip>:5005` |

Device setup, Expo Go requirements, and the note that EAS is reserved for future Play Store publishing
are in `src/DealsSeeker.ReactNative/README.md`.

## Map and Geocoding Configuration
One stack everywhere: native Google Maps for in-app rendering and external directions; Photon through the API for address search and reverse geocoding. There are no provider switches or fallback renderers.

API config (`src/DealsSeeker.Api/appsettings.json`):
- `Photon:BaseUrl`, `Photon:UserAgent`, `Photon:MaxResults` (Photon geocoding settings)
- `MapProviderResilience:*` (timeout, retry and circuit breaker for Photon)

React Native client config (environment variables, see `src/DealsSeeker.ReactNative/README.md`):
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` (required for native map tiles)
- `EXPO_PUBLIC_API_BASE_URL` (API base URL)

## Persistence (Dapper + PostgreSQL)
- API persistence uses `Dapper` with `PostgreSQL` (`APP.PERSISTENCE.001`): boolean flags are
  `BOOLEAN`, timestamps are `TIMESTAMPTZ`, offer geography is a PostGIS `geography(Point, 4326)`
  generated column with a GiST index, and offer search carries a `tsvector` (GIN) plus a
  trigram (`pg_trgm`) index on a trigger-maintained `search_text`. The in-memory
  exact/fuzzy/synonym matcher stays authoritative for scores and ranking.
- Search/tag synonyms come from a generated es/en lexicon subset of Open Multilingual
  WordNet (Princeton WordNet + Spanish MCR, CC BY 3.0 — attribution in the generated files);
  regenerate with `python scripts/build-lexicon.py` after editing its seed concepts.
- DB schema is created/updated from SQL migrations at app startup (`PostgresMigrationRunner`,
  advisory-locked so concurrent instances apply each migration exactly once).
- Migration files: `src/DealsSeeker.Api/Persistence/Migrations/*.sql`
  (consolidated `001_initial_schema.sql`; PostGIS creation requires a privileged role on a
  fresh database, after which the migration's `CREATE EXTENSION IF NOT EXISTS` is a no-op).
- Default connection string: `Host=localhost;Port=5432;Database=dealseeker;Username=dealseeker;Password=dealseeker`.
  Override per environment with `Database__ConnectionString`; do not commit credentials for
  non-local environments.

Local PostgreSQL on Windows (no admin rights): binaries + PostGIS are unpacked under
`%LOCALAPPDATA%\DealsSeeker\pgsql` with data in `pgsql-data`. Start/stop it with
`& "$env:LOCALAPPDATA\DealsSeeker\pgsql\bin\pg_ctl.exe" -D "$env:LOCALAPPDATA\DealsSeeker\pgsql-data" start|stop`.
`scripts/run-reactnative-android.ps1` and `scripts/run-expo-go.ps1` start PostgreSQL
automatically whenever they start the API (already-running instances are left alone).
For a disposable e2e/perf database, create it and the extensions (the latter needs the
`postgres` superuser) with the bundled `psql.exe`, e.g. `CREATE DATABASE dealseeker_e2e;`
against the `postgres` database, then `CREATE EXTENSION postgis; CREATE EXTENSION pg_trgm;`
inside the new database.

Session persistence:
- Auth sessions (tokens) are stored in the `auth_sessions` table.
- Expired or invalid sessions are rejected by API profile/token validation.

## Logging (Serilog)
- API logging uses `Serilog` with configurable minimum levels from configuration.
- Sinks:
  - rolling file logs: `Logs/dealseeker-*.log`
  - PostgreSQL logs table: `logs` in the same database (background batched writer)
- Configuration sections:
  - `Serilog` (global logging + file sink)
  - `LoggingPersistence` (database sink enable + minimum level)
