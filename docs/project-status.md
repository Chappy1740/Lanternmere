# Project status and handoff

## Documentation-phase baseline — September 15, 2026

- Repository: `Chappy1740/Lanternmere`.
- Local checkout: `C:\Users\wdani\EydrenProjects\Lanternmere`.
- Inspected branch: `milestone-3-the-hearth`.
- Both that branch and local `main` pointed to `f1069a9` at inspection; the working tree was clean.
- The user reports Milestones 0–2 complete and included in `main`.

These are historical baseline observations. Check Git for current branch and working-tree state in every new session.

## Milestones

| Milestone | Recorded state                                                                                                  | Evidence                                                                                                              |
| --------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 0         | Complete per user handoff; early history contains setup, formatting, environment validation, and design tokens. | Repository history; no separate acceptance checklist is preserved.                                                    |
| 1         | Front door and Lodge onboarding complete.                                                                       | Commit `82b4d70`.                                                                                                     |
| 2         | Travelers and Characters complete, with recorded verification and limitations.                                  | [Checkpoint](milestone-2-checkpoint.md), commit `f1069a9`, and [regression guidance](../tests/milestone-2/README.md). |
| 3         | The Hearth complete: welcome, Lodge context, Main character, roster, and activity summaries.                    | Hearth checkpoints below; implementation commit `2896833`.                                                            |

## Character-data enhancement checkpoint — September 16, 2026

- Requirements for Milestone 3 were supplied and approved in the task. The Hearth dashboard itself remains a placeholder.
- The user also approved item levels, character portraits, persisted refresh failures, and a 24-hour refresh suggestion as a bounded prerequisite.
- Implemented locally: optional equipped/average item levels and validated Blizzard avatar retrieval in the existing server import; reusable portrait/freshness presentation in Travelers; separate failure recording for the verified user's existing character. Successful snapshots, Main selection, and sharing are preserved.
- Migration `20260915211428_character_refresh_failures.sql` is prepared, **not applied**. It enables RLS, mirrors existing character read visibility, and permits failure inserts only through the trusted server. Missing status storage degrades to an explicit unavailable message without hiding the saved profile.
- Current-session checks: lint, `tsc --noEmit`, production build, 13 preserved Milestone 2 mocked checks, and 20 new enhancement checks passed. Build initially failed to fetch Google Fonts in the sandbox and passed with network access. Diff whitespace check passed.
- Not verified this session: live Blizzard responses, database migration/RLS execution, authenticated browser behavior, and responsive visual review. The connected Supabase account did not identify the Lanternmere project during inspection. No credentials were read, no live migration was applied, and no commit was made.
- Existing characters acquire item levels/portraits on their next successful import. Media failures use a portrait fallback and do not fail the profile import. Relative age means time since import, not proof of Blizzard data currency; historical refresh failures cannot be reconstructed.
- Next checkpoint: review this enhancement, verify the migration on an identified disposable database and then the intended project, and validate the Travelers UI. Continue to Hearth context/welcome after review under `CODEX_SESSION_RULES.md`.

Regression command: `node tests/milestone-3/check-character-enhancements.cjs` (mocked I/O, no credentials).

## Historical documentation work sequence

1. Create and review this permanent documentation set; preserve existing agent instructions.
2. Review the documentation-only Git diff with the user and commit it.
3. Obtain The Hearth's requirements and acceptance criteria before beginning product implementation.

Do not treat this documentation commit as Milestone 3 implementation or completion. No product code, dependencies, migrations, or live data belong in the documentation phase.

## Information needed for The Hearth

- Dashboard sections and what each should display or allow the user to do.
- Which Lodge's data to show, including behavior for multiple memberships.
- Required data sources, visibility rules, and loading, empty, and error states.
- Acceptance criteria and any visual reference the user wants followed.

## Maintaining the handoff

After a milestone, record the delivered scope, verification actually performed, known limitations, and next agreed step. Link detailed checkpoint evidence rather than rewriting historical results as fresh verification.

## Database verification checkpoint — September 16, 2026

- Identified the linked original project as `aiutndzjfrghffcgwkvn` (Lanternmere) and the existing disposable project as `itilooaltirhkliwtkkd` (lanternmere-security-test). CLI project discovery included both; the connector project list omitted them, although direct read queries worked.
- Ran the preserved Milestone 2 database regression body plus new refresh-failure access assertions in one rollback transaction on the disposable project. Result: `REFRESH SECURITY REHEARSAL PASSED AND ROLLED BACK`. Independent checks confirmed the failure table and temporary trusted-save function were absent, the original save function was restored, and zero fixture users remained.
- The live dry run listed only `20260915211428_character_refresh_failures.sql`. Applied that migration to Lanternmere with vault updates skipped; verified migration history, enabled RLS, authenticated read access through `private.can_read_character`, denied anonymous reads/ordinary-client writes, and permitted trusted-server inserts.
- Security advisors reported no finding for the new table. Existing objects/settings were flagged: intentionally policy-free `game_account_tokens`, three authenticated SECURITY DEFINER RPCs, and disabled leaked-password protection. These were not changed. See [RPC advisor guidance](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable), [policy-free table guidance](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy), and [password protection guidance](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
- The earlier “not applied” statement describes the previous checkpoint; the migration is now applied. Browser/live Blizzard validation is still pending. No product code changed in this database verification step; no commit or push was made.
- Next step: authenticated Travelers verification of item levels, portrait/fallback, and refresh status before continuing Hearth layout work.

## Browser verification checkpoint — September 16, 2026

- Verified the authenticated Travelers flow against the running local app and live Blizzard integration. Re-imported existing Wrenx (US/Stormrage); returned to the same character URL with equipped item level 319, average item level 320, a visibly loaded portrait, and a new successful-import timestamp. Main status and the previously selected Lodge-sharing checkbox remained unchanged.
- Verified existing snapshots without media/item levels display fallback content; older snapshots show the 24-hour refresh suggestion. After the verification pause, reloading Travelers correctly recalculated Wrenx's relative import age.
- Visually checked character detail at desktop and 390px phone width, and Travelers cards at 390px and 768px. Tablet content width matched the viewport without horizontal overflow. Verified the keyboard skip link reaches main content and the Add Character link receives visible focus. Restored the browser viewport after testing.
- Failed-refresh and recovery paths remain covered by mocked application checks and disposable database tests, not an intentionally induced live Blizzard/browser failure. Full mobile-navigation accessibility and exhaustive responsive testing remain outside this checkpoint.
- The automatic browser approval review initially stopped inspection because of an account usage limit; verification resumed after the user requested continuation. No product code changed, and no commit/push was made. The local dev server remains running for review.
- Next implementation checkpoint: Hearth personalized welcome and explicit Lodge context, using the agreed requirements and existing membership permissions.

## Hearth welcome and Lodge context checkpoint — September 16, 2026

- Replaced the Hearth placeholder with a real profile greeting, Lodge name/description, membership role, and Travelers link. Blank/unavailable profile names use “Welcome back.” without preventing Lodge rendering.
- Added server-render-scoped cached viewer/membership loading shared by the authenticated layout, Lodge gate, and Hearth. Queries use the ordinary cookie-based client and verified user ID. No schema or privilege changes.
- The default is the earliest joined membership (stable membership-ID tie-break). Multiple memberships expose explicit `/hearth?lodge=<id>` links; absent selection uses that default. Unknown, malformed, or repeated Lodge selections return 404. This is page-local context, not a new global active-Lodge setting.
- Current checks passed: lint, TypeScript, production build, 11 mocked Hearth context checks, and diff whitespace validation. Authenticated browser verification showed the actual profile greeting and Lodge context; a 390px viewport had no horizontal overflow, and an invalid Lodge query returned 404. Multiple-Lodge switching, missing profile, and authentication/membership failures were covered by mocks rather than altered live accounts.
- Remaining Hearth scope: Main character highlight, roster, event/achievement/Chronicle summaries, section failures, and broader accessibility/regression verification. Next checkpoint: Main character highlight and its no-character/error states.
- Changes remain uncommitted; no push performed.

## Hearth Main character checkpoint — September 16, 2026

- Added a Server Component highlight for the verified user's Main WoW character, independent of selected-Lodge sharing. Reuses the existing portrait and freshness components, validated snapshot fields, and ordinary Supabase client. Displays supported values only, with Travelers/detail links for selection and refresh.
- Added separate no-Main and safe query-error states. Snapshot or refresh-status failures preserve basic character content. Authentication remains outside the section's error handling. Main selection now revalidates `/hearth`.
- Current checks passed: lint, `tsc --noEmit`, production build, 9 new mocked Main-loader checks, 11 Hearth-context checks, 20 character-enhancement checks, 13 Milestone 2 profile checks, and `git diff --check`. Browser showed Wrenx's current saved Main data, portrait, race, equipped item level 321, and import age; 390px layout had no horizontal overflow. No-Main/error conditions were mocked, not induced on the live account. No live Main or sharing settings were changed.
- Next checkpoint: Lodge roster summary restricted to the currently displayed Lodge and its character-sharing selections. Changes remain uncommitted.

## Hearth roster checkpoint — September 16, 2026

- Added “Around the Hearth”: exact member count, deterministic preview of up to six members, profile display names, roles, current-user label, and single-member/empty/error messaging. No online presence is inferred.
- Shared Main WoW links are restricted by an explicit `character_lodges.lodge_id` inner join to the displayed Lodge and current roster profile IDs, in addition to existing RLS. Character/snapshot reads use the ordinary client; no schema, privilege, or live sharing changes were made. Shared-character query failures preserve member content. Sharing changes now revalidate the Hearth.
- Current-session checks: lint, TypeScript, production build, 8 mocked roster checks, 11 Hearth-context checks, and diff whitespace checks passed. Browser verified the real single-member roster, role, self label, shared Main link and import age; phone layout checked at 390px. Multi-member and failure cases were mocked; no extra live memberships were created.
- Added `node tests/milestone-3/check-roster.cjs` for membership scoping/count, preview limit, explicit Lodge-sharing/Main/WoW filters, absent profile, no shared Main, partial failure, and empty roster checks. These query-construction mocks complement existing database RLS rehearsals; they do not constitute a new multi-account browser privacy test.
- Next checkpoint: read-only upcoming events, recent achievements, and Chronicle summaries with per-section empty/error states. No commit or push performed.

## Hearth activity recovery checkpoint — September 17, 2026

- Resumed on `milestone-3-the-hearth` with the earlier product work uncommitted. The previous session had added the activity loader, component, page integration, and context-test stub, but had not added activity tests or recorded verification. Welcome, Main highlight, and roster were already checkpointed; they were not rebuilt.
- Merged remote documentation commits `a6b4095` and `651640b` in documentation-only merge `9ad0e3a`. Resolved guidance conflicts by adopting the remote session rules while preserving local project/security guidance. Existing product changes remained uncommitted; nothing was pushed.
- Reviewed the existing read-only activity summaries: each queries only the selected Lodge through the ordinary client, limits results to three, and has independent empty/error states. Events include today onward in UTC with recorded times; achievements and Chronicles show most recently recorded entries. Existing schema and membership read policies were inspected; no database changes were needed.
- Added 9 mocked loader/server-render checks and fixed the Chronicle empty-state apostrophe reported by ESLint. Current-session validation: activity checks (9), Hearth context checks (11), TypeScript, targeted ESLint, and diff whitespace checks passed.
- Live activity queries/RLS execution, authenticated browser rendering, and responsive/accessibility review were not run this session. Supabase documentation fetching was unavailable; review used the checked-in schema and existing query conventions. No production build was run for this test/documentation and JSX-escaping step.
- Next unfinished checkpoint: authenticated activity-summary browser verification and broader Hearth accessibility/regression review. Product work remains uncommitted.

## Hearth regression checkpoint — September 17, 2026

- Committed the completed Hearth dashboard and character-data enhancement work as `2896833` (`feat: build Hearth dashboard`). The branch is five commits ahead of `origin/milestone-3-the-hearth`.
- Current-session regression checks passed: 13 preserved Milestone 2 profile checks; 20 character-enhancement checks; 11 Hearth-context checks; 9 Main-character checks; 8 roster checks; 9 activity-summary checks; full lint; TypeScript through the production build; and diff whitespace validation.
- Browser verification could not run. The previous local dev server had stopped; after restarting it, the in-app browser had no authenticated session and its automation backend timed out while attaching to local tabs. The server received unauthenticated `/hearth` and `/sign-in` requests but logged Supabase authentication fetch failures, so no populated Hearth state was observed. No authentication attempt, account change, or live data change was made.
- The next concrete step is to restore a working authenticated browser/Supabase connection, then verify populated and empty activity summaries at desktop and 390px, keyboard navigation through all Hearth sections, and horizontal overflow. No product changes remain uncommitted.

## Hearth browser and connectivity checkpoint — September 17, 2026

- Fixed local Supabase connectivity by restarting the development server with network access. A local `/sign-in` request returned 200 and the session middleware completed in 146ms; the prior `AuthRetryableFetchError` messages did not recur. No environment files or credential values were read or changed.
- Recreated the local in-app browser tab after the server restart. It loaded the authenticated Hearth for the existing account: profile greeting, Lodge context, Main character, roster, and all three empty activity summaries rendered from live data. The prior Chrome/Edge browser providers are unavailable in this environment; the repaired in-app browser was used instead.
- Phone-width validation at a 390px viewport measured equal document client and scroll widths (375px). The viewport was reset after testing.
- Fixed the shell skip link so its fragment target receives focus by adding `tabIndex={-1}` to `main#main-content`. Browser verification confirmed the skip link focuses the main landmark, and Tab then reaches the Travelers link. No events, achievements, Chronicles, memberships, characters, or other live data were changed.
- Current-session checks passed: targeted ESLint, TypeScript, diff whitespace validation, and the authenticated browser checks above. Next step: populated activity-summary browser coverage if representative live Lodge data becomes available; empty-state, desktop/phone layout, and keyboard entry are verified.

## Hearth populated-activity checkpoint — September 17, 2026

- Rechecked the authenticated live Hearth with repaired Supabase connectivity. The current Lodge has no upcoming events, recorded achievements, or Chronicle entries; all three activity sections correctly rendered their empty states.
- The repository has no authoring route or server action for events, achievements, or Chronicles. No test records were inserted into the shared database, and no live Lodge data was changed.
- Populated activity-summary browser verification remains pending representative live data or explicit authorization to create and later remove scoped test records. Existing mocked activity checks cover populated rows, nullable-field fallbacks, ordering, output escaping, and isolated failures.

## Hearth populated-activity browser checkpoint — September 17, 2026

- With explicit authorization, inserted one uniquely marked event, achievement, and Chronicle for the current verified Lodge/profile pair through the linked Lanternmere project. The insert guard required exactly one matching Lodge membership; the database confirmed one row in each table.
- Authenticated browser verification confirmed populated event title/date/time/type/difficulty, achievement title/description/achievement date, and Chronicle title/body/date. At a 390px viewport, all three summary titles remained present and document client/scroll width both measured 375px.
- Deleted only those three uniquely marked records using the same Lodge/profile guard; the database confirmed one deletion from each table. Reloading the browser restored all three empty states. No persistent test data remains.
- This closes populated and empty activity-summary browser coverage. The Hearth now has recorded desktop/phone, keyboard-entry, populated/empty, mocked failure, lint, TypeScript, and production-build evidence. Broader multi-member/multi-Lodge browser privacy coverage remains represented by mocks and prior query/RLS checks rather than altered live accounts.

## Milestone 3 completion checkpoint — September 17, 2026

- The approved Hearth scope is complete on `milestone-3-the-hearth`: personalized welcome, verified page-local Lodge context, Main character highlight, Lodge-scoped roster, and read-only events, achievements, and Chronicle summaries with empty/error states.
- Current final regression run passed all 70 preserved and Milestone 3 mocked checks: 13 profile, 20 character-enhancement, 11 Hearth-context, 9 Main-character, 8 roster, and 9 activity checks. Full lint and production build passed in the preceding checkpoint.
- The former 30-file formatting baseline was corrected in maintenance commit `a7a9fc3`; `npm run format:check` now passes.
- The working tree is clean. The local branch contains the implementation, verification handoffs, and skip-link fix; it has not been pushed in this session.

## Milestone 4 Quest Board checkpoint — September 17, 2026

- Started `codex/milestone-4-quest-board` from `main` at `dabd84d` after inspecting the existing event and attendee schema, RLS policies, helper functions, and Hearth activity summary.
- Added the Lodge-scoped Quest Board with upcoming and recent-past lists, event detail and participant views, create/edit/delete controls, and self-RSVP for confirmed, tentative, or declined attendance. Existing permissions are preserved: all verified Lodge members can create, while the event creator or an owner/caretaker can edit or remove it.
- Added and applied `20260917165942_harden_event_boundaries.sql`, which prevents changing an event's Lodge or creator and rechecks the event, profile, and optional character ownership on RSVP inserts and updates. Migration history, deployed policy definitions, and its trigger were verified on Lanternmere.
- Hearth upcoming-event titles and a Quest Board link now retain the selected Lodge context. The Quest Board uses its own verified Lodge selection and returns 404 for absent, repeated, malformed, or foreign selections.
- Current-session checks passed: all 75 mocked regression checks (including the 9 activity checks), lint, TypeScript, production build, and diff whitespace validation. `npm run format:check` still reports pre-existing formatting differences across unrelated files.
- Authenticated browser checks verified empty and populated Quest Board states; authorized event creation, edit, confirmed RSVP, participant rendering, and deletion; and the corresponding populated and restored-empty Hearth summaries. The event, RSVP, uniquely labelled temporary Lodge, and confirmed temporary account were removed through the Supabase dashboard. A read-only database check confirmed zero matching Lodges, memberships, events, and users.

## Pre-Milestone-5 consolidation — September 18, 2026

- Consolidated the approved visual direction into docs/design/README.md; permanent production raster assets are under public/brand/, while visual-reference boards remain under docs/design/references/.
- Archived the recovered original Claude MVP requirements at docs/archive/claude-migration/original-mvp-roadmap.md and preserved the Lodge/RLS decision record at docs/adr/ADR-001-rls-policy-boundaries.md.
- Milestones 0–4 remain implemented; no application, database, migration, RLS, or authentication behavior changed in this pass.
- Before declaring the original MVP complete, address or deliberately defer: secure Lodge invites and role-management flows; Quest Board participant role selection and group-composition summary; and Milestone 5 memory media/captions plus search/filtering.
- Next planned checkpoint: UI/design alignment against the approved reference set, then Milestone 5.

## Milestone 5 Hall of Legends and Chronicles checkpoint — September 17, 2026

Recovered historical checkpoint from the laptop stash; the database and verification claims below were not independently rerun during recovery.

- Started `codex/milestone-5-legends-chronicles` from updated `main`. Added Lodge-scoped Hall of Legends and Chronicles listing/detail routes plus create, edit, and delete actions. The Hearth now links its canonical achievement and Chronicle summaries to their detail pages.
- Manual accomplishments are explicitly labelled as Lodge-recorded. The existing `blizzard` source remains reserved for a future trusted importer; no Blizzard achievement import or unsupported event/character relationship was invented.
- Applied `20260917200241_harden-legends-and-chronicles.sql` to Lanternmere. It normalizes legacy null sources to `manual`, constrains sources to `manual`/`blizzard`, freezes achievement Lodge/creator and Chronicle Lodge/author identities, and rejects achievement character references not explicitly shared to the selected Lodge.
- Current-session checks passed: lint, TypeScript, production build, diff whitespace, remote migration history, and all 75 preserved mocked regressions. Browser verification and a disposable-database RLS rehearsal remain pending; no live achievements or Chronicle entries were created during this work.

## Milestone 5 recovery and review — September 19, 2026

- Recovered the 15 saved Milestone 5 files on `codex/milestone-5-recovery`, based on `main` at `1ad1291`. The original stash remains intact. Resolved the handoff conflict by retaining both checkpoints; retained current Hearth panels, icons, and layout while restoring accomplishment and Chronicle detail links.
- Repaired existing regression harness mocks for the new icon and image imports. Added a rendered-link regression for selected-Lodge context and current Hearth panel styling.
- Verification run in this recovery session: full lint, TypeScript, all 77 mocked checks (13 profile, 21 character enhancement, 11 Hearth context, 9 Main character, 8 roster, 10 activity, 5 Quest Board), and production build passed. The first build could not fetch Google Fonts in the sandbox; the network-enabled retry passed. Targeted lint after test edits and diff whitespace checks passed.
- Review found unfinished behavior: update/delete actions can report success for zero affected rows, and the accomplishment edit form submits an empty character ID that can clear an existing relationship. Address these with focused mutation tests before treating the recovered feature as ready.
- Authenticated browser testing, a disposable-database RLS rehearsal, and current remote migration verification were not run. No database changes were applied. The restored migration's previously recorded deployment is historical evidence only.
- Recovery is complete; Milestone 5 remains in progress. Next step: fix and test the recovered mutation behavior, then verify authorization and browser flows. Media/captions, search/filtering, and the other original-MVP gaps remain outstanding. Changes are uncommitted and not pushed.

## Milestone 5 mutation regression checkpoint — September 19, 2026

- Fixed the recovered mutation behavior: accomplishment and Chronicle updates/deletes now treat zero affected rows as failures, and accomplishment edits do not submit or overwrite the existing character relationship.
- Added five focused mocked mutation checks covering retained achievement character relationships and zero-row update/delete results. Current-session validation also passed full lint, TypeScript, and diff whitespace checks.
- Started the local development server and confirmed the protected Hall route redirects an unauthenticated request to `/sign-in`. No authenticated browser session is available in this environment, so listing/detail/form behavior, responsive layout, and authorization UI remain unverified in the browser. No live records or database state were changed.
- Next step: authenticate an existing local browser session, then verify the Hall and Chronicle empty/list/detail/edit flows at desktop and 390px. Obtain explicit authorization before creating and later deleting temporary browser-test records.

## Milestone 5 authenticated browser checkpoint — September 19, 2026

- Restored local Supabase connectivity by restarting the development server with network access. The sign-in route recovered from repeated 25-second authentication timeouts to a normal response, and the authenticated Hearth, Hall of Legends, and Chronicles routes rendered successfully.
- With explicit authorization, created uniquely labelled temporary Chronicle and accomplishment entries in the verified Lodge. Verified their Lodge-scoped list, detail, and edit routes, then removed both entries. The Hall list rendered after accomplishment cleanup; no temporary entries remain.
- Browser verification exposed and fixed two mutation UX defects: successful edits now redirect to their Lodge-scoped detail page, while successful deletions redirect to their Lodge-scoped list. Deletes now also require and query by the selected Lodge ID. A stale development client safely rejected the first deletion attempt without its Lodge ID; after refresh, the scoped deletion succeeded.
- Expanded `tests/milestone-5/check-legends-actions.cjs` to eight mocked mutation checks, covering retained achievement-character relationships, scoped successful redirects, and zero-row failures. Current-session lint, TypeScript, and diff whitespace checks passed.
- Desktop authenticated flows are verified. Phone-width layout, keyboard navigation, error-state browser coverage, disposable-database RLS rehearsal, and current remote migration verification remain outstanding. Changes are uncommitted and not pushed.

## Milestone 5 disposable-database security checkpoint — September 19, 2026

- Verified the documented disposable project contains the Hall/Chronicle base tables but has no migration history and no Milestone 5 hardening triggers. The linked Lanternmere production project was inspected read-only only; its migration history includes `20260917200241` plus later remote migrations and was not changed.
- Added and ran `tests/milestone-5/legends-security-rehearsal.sql` against the disposable project. It applied the exact recovered Milestone 5 migration inside a transaction, asserted the source constraint and both identity/boundary triggers, then rolled back. The result was `MILESTONE 5 SECURITY REHEARSAL PASSED AND ROLLED BACK`.
- A final read-only query confirmed zero Milestone 5 triggers remained after rollback. No persistent disposable or production database records/schema changes were made.
- Current remote migration verification remains outstanding because the recovery branch has not been reconciled with production's three later migrations. Phone-width, keyboard, and error-state browser coverage also remain outstanding.

## Milestone 5 keyboard checkpoint — September 19, 2026

- Authenticated browser keyboard checks on Chronicles confirmed a visible focus indicator from the page and visible focus on the `Write a Chronicle` control. Phone-width behavior and browser error-state coverage remain unverified in this session.
