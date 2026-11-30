# Lanternmere CR-030 preview continuation plan

October 28, 2026, America/Chicago. Status: exact source recovered and guarded deliveries locally verified; hosted execution awaits approval. Nothing in this packet authorizes execution.

## Execution receipt superseding the pending-approval text below

Owner approved the baseline 60 and separately disclosed four SELECT grants on October 28. Both exact pinned deliveries committed on the existing preview through SQL Editor. Fresh independent readback confirms 64 original migrations, source hashes for all 60 new records, four active retention jobs, the private media bucket and account-access hook. Four core authenticated reads are restored with RLS retained and anonymous/broad writes denied. No accounts/fixtures or application release were created. Final CR-030 SQL remains unapplied and separate. Security advisor warnings and real API/phone acceptance remain open. Do not rerun these completed deliveries.

## Current scope after source recovery

The pasted patch matches SHA-256 `af459ff5b9a1b029a5eb2cb43564b9af99344581f4a04ff6a8e685d71e5406cc` exactly after normalizing CRLF and removing only outer blank lines. Forward and reverse applicability checks passed at the exact base. Source is restored in isolated checkout `C:/Users/wdani/.codex/worktrees/lanternmere-cr030-continuation/lanternmere`; nothing was staged or committed. All 64 baseline migrations match the base; migration 65 still matches the reviewed v2 SQL hash. Original pasted bytes and normalized patch are preserved.

Review deliveries:

- `01-baseline-60-REVIEW.sql`: one guarded transaction for the 60 missing baseline migrations and original history versions. Leaves CR-030 unapplied.
- `03-four-read-grants-PROPOSAL.sql`: separately guarded authenticated SELECT only on profiles, games, characters and character_snapshots. The recovered loaders require these four measured missing reads. Existing private-schema usage and character-helper execution were verified as present; no helper grants are needed. No anonymous access, write permissions, RLS/default changes or service-role grants are proposed. This adjunct is outside the 60 original migration bodies, does not invent a migration-history version, and requires its own approval and receipt. It does not establish full-application permission parity.
- `02-cr030-only-REVIEW.sql`: separately reviewed final-feature transaction; retains the untouched original source in history while moving its outer BEGIN/COMMIT into the guarded delivery boundary. Keep it for later approval with unresolved reset/deletion decisions and acceptance gates visible.

`delivery-manifest.json` pins each file. New local delivery checks passed with the previously approved installed PGlite tool: forced failures restored schema/history together; success recorded exactly 64 then 65 versions; repeats stopped; the four SELECT grants changed no tested anonymous/write/RLS flags or original history. No accounts were created; memory closed. See `delivery-local-verification.json`. This tests delivery guards with explicit Auth/Storage/cron shims and modeled restrictive table defaults, not PostgreSQL 17.11, real PostgREST or phone behavior. An initial Windows encoding mismatch in the generator was corrected to explicit UTF-8 before these checks passed.

Recommended next approval: **baseline 60 plus the separately disclosed four SELECT grants, existing preview only**. Fresh readback is required after each transaction. Do not execute the final feature delivery, fixtures, provider configuration, production changes, new resources or release under that approval.

## Scope and source

Only existing preview `preview-weekly-progress`, project ref `txyerqptykeuogmmcrrs`, branch ID `1392a243-2a19-489c-b349-92cf59de39f4`, is a proposed write target. Production/default project `aiutndzjfrghffcgwkvn` is excluded. No production query, resource creation, reset, rebase, merge, provider configuration, credential access, fixture insertion, deployment, commit, push or messaging is included.

The candidate base is `d7d9ebe7ab4b2a6de8130cd9123a0406a557ad55`. The 34-file, 231,481-byte patch is now verified and restored locally as described above. The original feature worktree and unrelated unpublished security work remain unrecovered.

Current patch Library reference: https://chatgpt.com/library?file_id=libfile_a3b4084ddbe88191bc9dae2c9c499539&account_id=personal . The `/workspace/scratch/6be97653864e/` source path is not a Windows local path.

The original feature worktree remains unavailable. The primary checkout remains at `4d10fd4` with its unrelated workbook/workspace files untouched. This plan uses a read-only Git archive of the exact base in `base/`; it is not a replacement working application. Do not overlay recovered files onto the primary checkout.

## Fresh preview evidence

- Migration history is exactly `0001`, `0002`, `20260912143857`, `20260913024228`, each once. Splitting stored SQL and ignoring comments/whitespace matches the first four base migrations. The extra stored entry in `0001` is a trailing comment, not an extra schema operation. Migration 4 is recorded as one whole-file entry containing 14 executable statements. Do not rerun its repair.
- PostgreSQL is 17.11. Auth users, profiles, characters and Storage objects are zero. Aggregate rows across all 14 current non-game public tables are zero. There are no Storage buckets.
- `pgcrypto` is installed. `pg_cron` 1.6.4 is available but not installed; `cron.job` does not yet exist. Availability does not prove that the later extension installation will succeed for this role.
- The SQL connection executes as `postgres`, which is not a superuser. The expected anon/authenticated/authenticator/service_role roles exist. No authenticator role-level `pgrst.db_pre_request` setting was found.
- The private schema exists. No database/role `pgrst.db_schemas` override was returned; that does not prove the hosted exposed-schema list. Confirm the preview Data API excludes `private` before acceptance.
- The project-details endpoint returned “Project not found” for this branch ref, while migration and SQL reads succeeded. Platform status was not freshly established. `MIGRATIONS_FAILED` is the last recorded cloud status; a repaired history or successful SQL connection does not establish a healthy platform deployment.

Raw nonsecret SQL readbacks are in `preview-history-readback.json`, `migrationPrep2-readback.json`, `previewPreflight0-readback.json` and `platform-readiness-readback.json`. These are catalog/schema data and aggregate counts; no account details or credential values were requested.

## Permission gap: resolve before finalizing hosted scope

Fresh catalog checks show authenticated SELECT/INSERT/UPDATE are false for every one of the 15 existing public tables, including profiles, games, characters and character_snapshots. Table RLS being enabled does not provide missing table privileges. Current postgres-owned public default table grants also omit SELECT/INSERT/UPDATE for anon, authenticated and service_role; function/sequence defaults differ from the earlier local legacy-grant model.

Many later migrations explicitly grant access, including Guild foundation, weekly reports and Vault sharing. Replaying them does not by itself demonstrate that core profile/character reads or server clients become usable. Do not apply blanket grants or change default privileges to mimic the old rehearsal. After source recovery, map its actual reads/writes to the final per-table/per-column grants and RLS policies, and propose only the exact missing grants. Any corrective SQL outside the 61 candidate files must be separately listed and reviewed before approval. No correction is authorized or executed here.

## Baseline inventory and dependencies

The exact base contains 64 migrations. Four are already recorded, leaving 60 baseline migrations, followed by the separate candidate CR-030 migration as number 65. The recovered current patch confirms this set without modifying any earlier migration.

`baseline-migration-inventory.json` records every base file, exact SHA-256, statement count, created objects, top-level data effects and environment controls. `BASELINE-ORDER.md` gives the exact 60-file order. Static inspection identifies 841 executable baseline statements. The statement scanner preserves quoted function bodies and is an inspection aid, not a PostgreSQL compiler or security proof.

Dependency sequence:

| Ordinals in full history | Purpose and dependency |
| --- | --- |
| 5–17 | Existing characters/Lodges → sharing/write restrictions → refresh records, events/media, invitation safety, event plans and consented provider records. |
| 18–37 | Guild membership/roles → official roster/settings → Guild consent → raid operations/attendance/encounters/loot → verified claims → weekly records → per-Guild Vault sharing. |
| 38–50 | Account-access hook and restrictive policies → login/identity/import guards → consent cleanup → Lodge/Guild/raid audit hardening. |
| 51–64 | Recruitment/crafting/Mythic+/history/budget → retention/privacy fixes → later-table suspension → verified Traveler claims and cleanup → identity acknowledgment → Signal Fire. |
| 65, separate | Structured weekly reports/targets/RPCs; requires existing Guild, raid, ownership, suspension, weekly report and sharing objects. |

Do not cherry-pick around intermediate migrations merely because their UI is unrelated to CR-030. Later definitions replace earlier helpers and revoke earlier permissions. Keep the published source order.

## Material effects included in a baseline approval

| Migration | Effect |
| --- | --- |
| `20260917200241` | Backfills null achievement source to manual. |
| `20260918185955` | Upserts private `chronicle-media` Storage bucket, 5 MiB image limits, and Storage object policies. No objects are uploaded. |
| `20260921101922` | Backfills Raider.IO snapshot character identity. |
| `20261002092258` | Adds account-access tables/functions, sets authenticator `pgrst.db_pre_request`, notifies PostgREST to reload config, and adds restrictive active-account policies to existing public/Storage tables. Stops if an existing role-level pre-request hook is present. |
| `20261002190815` | Deletes orphaned ordinary character sharing, Raider.IO sharing and Raidbots reports. |
| `20261002221007`, `20261003205720` | Backfill refresh-attempt and provider-history rows from existing snapshots. |
| `20261003134154`, `20261004000044` | Backfill loot candidate labels and cap active application retention. |
| `20261003150017` | Installs pg_cron and schedules `lanternmere-muster-retention`, `15 4 * * *`. |
| `20261003193733` | Schedules `lanternmere-mythic-retention`, `35 4 * * *`. |
| `20261003222701` | Schedules `lanternmere-lanternkeeper-retention`, `35 4 * * *`. |
| `20261005140617` | Deletes characters without matching ownership claims, with dependent cleanup; adds deferred claim constraints. |
| `20261010155555` | Schedules `signal-fire-closed-retention`, `0 4 * * *`. |

The four schedules run database-local retention functions, not external HTTP/provider calls. They are real scheduled effects, not inert definitions. The observed preview is empty, so the known backfills/deletes should affect zero existing user records; emptiness must be rechecked immediately before execution. No seed script, synthetic data or provider/AI call belongs in this migration run.

## Exact proposed execution method

Use two separately reviewed SQL Editor deliveries on the explicitly selected preview, as postgres, through the existing authorized dashboard session. This avoids restarting token setup and allows the original migration versions to be preserved. Standard automatic migration tools must not silently assign replacement timestamps. A different transport or role requires a fresh method review, not a new assumption about approval.

### Stage A: 60 baseline files, one transaction

1. Obtain the actual patch; verify its SHA-256, create/reuse a suitable isolated checkout at the exact base, run `git apply --check`, and apply once. Preserve unrelated work. Compare the complete migration set against the archived baseline and regenerate the manifest only from that reconciled candidate. Do not request hosted approval with an unverified source attachment.
2. Generate a deterministic SQL Editor file containing only ordinals 5–64 in `BASELINE-ORDER.md`. Preserve each original migration's source, version and name. There are no top-level BEGIN/COMMIT, VACUUM or concurrent-index operations in those 60 inspected files. Dynamic SQL inside migration bodies still needs review; `baseline-effects-review.txt` exposes top-level DO blocks and data effects.
3. Display target name/ref in the delivery and require the selected dashboard URL to be the exact preview. `current_database()` is `postgres`, so it cannot identify a Supabase project. Keep the external target fence, exact history guard, existing-table identity checks and zero-data guards together; do not claim a generic database-name check excludes production.
4. Begin one outer transaction. Set local lock timeout to 5 seconds and statement timeout to 120 seconds; take a transaction-scoped advisory lock for this continuation. Any timeout or lock conflict is a stop, not permission to increase limits automatically.
5. Under the lock, require the exact four-version/name history prefix and captured normalized stored-source hashes; no duplicates, later versions or unknown files. Recheck zero Auth users, zero current non-game app rows, zero Storage objects/buckets, expected RLS tables, no pre-request hook conflict and the required platform roles/extensions. Stop on drift. No concurrent runner or automatic migration process may be active.
6. Execute each baseline migration in order and insert its original version/name/full source into `supabase_migrations.schema_migrations` in the same transaction. The history table has exactly version text, statements text[] and nullable name text. A full original file in a one-element statements array is already the verified migration-4 convention. Do not mark history applied before executing schema, skip bodies with `IF NOT EXISTS` scaffolding, or run `migration repair` to invent success.
7. Before COMMIT, force deferred constraints, require the exact 64-version history and source manifest, zero fixture/user rows, expected tables/columns/FKs, valid indexes, enabled triggers, RLS and intended explicit grants. Confirm the new Storage bucket stays private, the account-access hook is exactly the reviewed function, and exactly the four reviewed jobs have the expected commands/schedules/database/user. Stop rather than disabling cron or rewriting source to make assertions pass.
8. Commit once only if every baseline assertion passes. Notifications and scheduled-job definitions become visible at commit. Then read back the same history/catalog/permissions using a fresh request, capture sanitized evidence and inspect database security advisories. Baseline completion is not API/feature acceptance. The separate current-grant gap must be addressed through its reviewed scope before authenticated success is claimed.

A failed Stage A transaction must leave the original four migrations and schema in place. On disconnect, do not assume rollback or success: read history/catalog again. If any committed partial state exists, stop and reconcile it before generating a narrower resume packet. Do not reset, delete/recreate the branch, rebase or merge to clear platform metadata. Do not extend this transaction with synthetic acceptance fixtures.

### Stage B: final CR-030 migration, separately reviewed

1. Only after a verified baseline readback and approved permission reconciliation, prepare the exact candidate `20261026184612_guild_weekly_raider_progress.sql` with its current hash. The recovered current file matches the October 26 v2 hash; use the pinned current delivery.
2. The preserved v2 file contains its own BEGIN/COMMIT. Inspect the current file before packaging. It must have one effective outer transaction that includes guards, feature DDL, original-version history insertion and postconditions before COMMIT. If packaging removes only the outer transaction delimiters, retain the untouched source/hash in the manifest/history and document that delivery transformation. Never nest a wrapper around an early COMMIT that would separate schema from history.
3. Require exact 64-version baseline/history hashes and the absence of migration 65 and its target table/new columns/functions. Apply the final file once; insert its original history entry atomically. Check the report columns/check constraints, target uniqueness/FKs/RLS, authenticated-only RPC execution, denied broad writes to new report fields, active-account restriction and no fixture rows before commit. Fresh readback must show exactly 65 migrations, each once.
4. US reset policy (currently 08:00 Pacific) and target-author account-deletion behavior remain unresolved. Preserve the owner's implemented “Met for the reset week” decision. Do not resolve those product/data decisions by silently editing the migration or waiving a gate.

Stage B is not authorized merely because Stage A is approved. The final approval request should explicitly distinguish “60 baseline only” from “60 baseline plus the separately reviewed final feature migration,” with no inferred permission for grant fixes, fixture tests or deployment.

## Evidence reuse and remaining limits

All 64 exact-base migration byte hashes match the October 26 65-migration replay log. That source comparison passed locally today; the SQL rehearsal itself was not rerun. Its engine was PostgreSQL 18.6 with Auth/Storage/cron shims and modeled broad legacy grants. The preview is PostgreSQL 17.11 with actual managed services and different observed default privileges. No application build, lint, TypeScript or hosted SQL write ran. Since source recovery, new delivery-specific in-memory checks passed as recorded at the top of this plan.

The cloud's newer 22 calculation groups, board checks, tracker, lint, Prettier and TypeScript are dated cloud receipts. No completed independent sign-off or real Auth/PostgREST/nested-projection/concurrency/iPhone acceptance is inferred. Platform `MIGRATIONS_FAILED` and healthy schema/API/feature acceptance must remain separate records.

## First next action

Review the completed baseline delivery and separately disclosed four-table read correction, then approve only that exact preview scope if desired. Source recovery and local delivery checks are complete. Do not request a repeat migration-4 approval or a new token for that completed repair. Do not request approval for hosted writes until the source and additional-grant scope are concrete.

## References used for the method

- Supabase migration ordering/history workflow: https://supabase.com/docs/guides/local-development/database-migrations
- Supabase CLI migration/history commands: https://supabase.com/docs/reference/cli/supabase-db-push
- Supabase pg_cron: https://supabase.com/docs/guides/database/extensions/pg_cron
- Supabase branching failure guidance: https://supabase.com/docs/guides/deployment/branching/troubleshooting

These references describe platform behavior; they do not expand this task's authorization. The prior changelog markdown fetch was unavailable; no version upgrade or new Supabase API implementation is proposed.
