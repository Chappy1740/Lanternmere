# Weekly progress verification

All fixtures are synthetic. These tests do not accept hosted database URLs or credentials. Application dependencies are unchanged.

## Application checks

Run from the repository root:

```powershell
node tests/weekly-progress/check-progress.cjs
node tests/weekly-progress/check-access.cjs
node tests/weekly-progress/check-provider.cjs
node tests/weekly-progress/check-ui.cjs
node tests/weekly-progress/check-review-fixes.cjs
```

These cover calculation/reset boundaries, mocked action/loader/page access, optional provider outcomes and rendered UI. They are not hosted integration tests. `preview.mjs` serves a fictional-data UI; saves there explicitly persist nothing.

## October 28 review-fix draft

The independent v2 review has been received. The cloud review branch contains regressions for stale unmet filtering, safe save errors, missing/mismatched exact counts, lightweight snapshot projections and on-demand detail authorization. After the owner authorized local setup, all five weekly-progress fixture scripts passed, along with the tracker and affected Milestone 2/3 regressions (eight scripts total). Focused lint, route-type generation and TypeScript passed. Dependencies came from the unchanged lockfile with lifecycle scripts disabled. These are local/mocked checks, not real API, build or phone acceptance. See the review-fix receipt for exact results.

The new detail read must also pass real Auth/PostgREST checks for selected-Guild consent, membership departure, suspension and selected raid character. On a phone, open/close/reopen gear while a request is pending; late results must not reopen or repopulate a closed panel. Reopen after sharing or roster selection is revoked and confirm denial. The existing-fictional preview does not exercise a real Server Action.

## Approved in-memory database rehearsals

The owner approved PGlite 0.5.12 installed only in the task artifact folder with install scripts disabled. No additional installation is needed to repeat these tests on this computer. Both runners accept the local PGlite `dist/index.js` path as their sole argument:

```powershell
node tests/weekly-progress/rehearse.mjs C:/Users/wdani/.codex/visualizations/2026/10/23/01a16afd-180a-7300-a282-7e015e020dec/weekly-postgres-tool/node_modules/@electric-sql/pglite/dist/index.js
node tests/weekly-progress/rehearse-history.mjs C:/Users/wdani/.codex/visualizations/2026/10/23/01a16afd-180a-7300-a282-7e015e020dec/weekly-postgres-tool/node_modules/@electric-sql/pglite/dist/index.js
```

- `rehearse.mjs`: minimal dependency fixture with real authorization/consent functions and the exact pending migration.
- `rehearse-history.mjs`: replays all 65 repository migrations in filename order using the bundled real pgcrypto extension. Each original source hash is logged. The one `CREATE EXTENSION pg_cron` statement is replaced by an explicit fixture shim that only records four job definitions; no scheduled work runs. Auth's user table/identity helpers and Storage service tables are minimal shims, not the real platform services. Legacy broad default grants are modeled before the repository's revocations; hosted defaults were not inspected.
- The shared SQL fixture exercises real ownership, Guild/raid scope, leadership, numeric constraints, consent/revocation, membership departure, suspension and reset rules. In history mode it also creates matching synthetic character proof and forces deferred constraints immediately, before rollback.
- `check-database-actions.mjs` is imported by the history runner. It executes the real server actions through the installed Supabase SDK, replacing session resolution and fetch with narrow in-process adapters. The SDK serializes JSON and query filters; allowlisted parameterized SQL executes as `authenticated`, with the account-access hook. RPC argument names are compared against the actual database catalog. A forced failure in the existing sharing audit proves the preceding report and consent writes roll back together. Failed saves do not invalidate pages.

Both SQL fixtures roll back. The history runner asserts zero synthetic accounts, profiles, characters/claims, Guilds, reports, targets, Lodges, events and raid operations afterward, then closes the memory database. It never connects to a server, launches Docker, persists a database or reads private environment files.

## Limits and release gates

The fetch adapter is **not PostgREST** and implements only the action ownership lookup and the two save RPCs. Session resolution is synthetic; no real JWT/sign-in is tested. The real dashboard's nested relationship projections, hosted grants/settings, concurrent sessions, live Blizzard payloads and physical iPhone saves still require the explicitly approved isolated Supabase/API acceptance in the scope document. Repository-history replay does not prove parity with the hosted schema. A passing local rehearsal is not permission to apply SQL or release.

See `docs/milestones/guild-weekly-progress-reconciliation.md` for exact acceptance tests and rollback. Preserve historical results separately from current runs.
