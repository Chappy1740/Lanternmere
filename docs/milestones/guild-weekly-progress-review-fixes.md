# CR-030 independent-review fixes — draft

Prepared October 28, 2026, America/Chicago. Focused local checks passed; not published or accepted.

## Exact source

New isolated branch `codex/cr030-review-fixes` starts from GitHub main `d7d9ebe7ab4b2a6de8130cd9123a0406a557ad55`. The 28 v2 files were individually checked against their manifest and corresponding baseline before restoration. The v2 ZIP hash remains `a3bb05057e69879afac98665f16574ffe62913761a61023146e5999c2330b5ad`. The missing original feature worktree and unrelated unpublished security work have not been recovered. No existing checkout was overwritten.

## Prepared changes

- Keep known unmet stale reports in Work remaining and its summary. Owner decision October 28 supersedes the earlier stale-completion rule: current-week reports meeting every configured goal stay Met regardless of age. Report timestamps remain visible; unknown is not zero. A new reset week starts Unknown until reported.
- Fail closed when an exact RLS-filtered count is missing, exceeds the bounded supported size or differs from the returned row count. This detects an API cap below a requested sentinel. Weekly-page members and raid selection opt into strict completeness checks; other existing consumers keep their normal loader mode.
- Load only the latest nonfuture Blizzard snapshot's item level on the list. A selected raid filters characters and reports before loading; Guild-wide views no longer fetch unrelated raid assignments/attendance. The new queries require real PostgREST acceptance.
- Load gear and partial observed activity on opening details. The Server Action validates UUIDs, region/current week and fresh verified leadership. The data access layer separately checks selected-Guild character sharing, current owner membership and the selected raid's explicit character. It uses only the cookie client and returns a narrow details object. Closing clears details and invalidates pending responses; reopening performs a new read.
- Distinguish reset/input errors, access changes, range errors and removed references from an unknown save failure. Never return database messages or private identifiers in errors.
- Focused regressions now pass after the owner authorized local dependency setup and verification.

EYD-ARCH-001: reuse the existing roles, cookie client, Guild/raid loaders and snapshot parser. A small exact-count guard and details action fill the missing behavior. No new runtime dependency, external service, lockfile change or database migration is introduced by the review fixes.

## Explicitly unresolved

- US reset timing: code still uses 08:00 Pacific. Static arithmetic confirms 16:00 UTC in winter. A fixed 15:00 UTC convention is supported by an archived Blizzard announcement, but the original/current official statement was not retrieved. Do not describe the timing defect as resolved or waive boundary acceptance.
- The target's `updated_by` foreign key is unchanged. Its NO ACTION deletion behavior is confirmed, but the broader account-deletion/attribution policy must be reconciled before choosing nulling, retention or cleanup. Do not delete Guild targets automatically.
- UTC timestamps remain explicit. Local-time presentation is queued as a usability improvement.
- Exact counts and field projections are new unaccepted real API paths. Counts establish completeness for one response, not a transactionally consistent snapshot across independent requests. Concurrent revocation/update races remain an acceptance gate.

## Verification and limits

After Will authorized the bounded local verification, `npm ci --ignore-scripts --no-audit --no-fund` installed 523 locked packages using empty task-specific user/global npm configuration. No lifecycle scripts ran. Node 24.22.1 and npm 11.9.0 were used. The dependency manifest, lockfile and pending SQL hash remain unchanged. The installed pinned Next.js guides were checked before verification.

Fresh passes:

- Weekly calculation/reset fixture: 21 groups, including stale unmet filtering. Its US boundary test verifies the current implementation, not the live game's reset policy.
- Mocked action/access fixture: 16 groups, including safe save errors, exact-count failures, small snapshot projection and selected-Guild consent filters.
- Optional provider fixture: four synthetic outcomes; no real upstream request.
- Rendered board fixture: mobile/desktop markup, escaping, labels, unknown values and closed-detail behavior.
- Review-fix fixture: count truncation/missing-count rejection, verified leadership/current-week validation and on-demand consent/member/raid-selection denial.
- Tracker regression and the affected Milestone 2 (13 cases) and Milestone 3 (25 cases) character/profile regressions.
- Focused ESLint, pinned Prettier formatting, Next route-type generation and TypeScript `--noEmit --incremental false`.
- Source/integrity inspection, whitespace and prepared-patch applicability checks.

All eight targeted regression scripts passed. Existing October 26 database/build evidence remains historical. This session did not execute SQL, builds, the application server, real Auth/PostgREST, provider API requests or a browser. No credentials, hosted services, commits, pushes, merges or deployments were involved. The cloud workspace now supports the verified local checks; application startup and hosted parity are not established.

## Owner-approved completion follow-up — October 28

Current-week Met now takes precedence over report age, while week and recording-date validation still run first. The new regression checks aged completion through the end of its week, an unmet or unknown raid goal, stale work filtering and the next week returning Unknown. All 22 calculation groups, board render, tracker regression, focused ESLint, Prettier and TypeScript passed. No hosted execution, commit or release occurred. Earlier 21-group results above describe the previous candidate.

## Next acceptance

The local verification gate is complete for this patch. Do not repeat these checks without a new source change or concrete concern. US reset evidence and author-deletion policy remain open; the owner-approved same-week Met rule is implemented; hosted acceptance remains open.

Next, prepare the exact isolated real Auth/PostgREST acceptance scope for owner approval: one owner, two Guilds and one leader of both; share only with A, verify six qualifying runs/two remaining, no values in B, persisted reload and revocation/unrelated-account denial. Include the new count/projection paths and on-demand gear denial after consent or raid-selection revocation. Follow with owner iPhone save/refresh/reopen. Concurrent-session acceptance remains open. Do not provision or contact a hosted environment until that exact scope is authorized; no hosted migration or release is authorized here.
