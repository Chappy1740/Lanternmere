/* eslint-disable no-console -- In-memory application/SDK/SQL integration assertions. */
// Imported only by rehearse-history.mjs. No server or network is used.
// The installed Supabase SDK serializes requests; a deliberately narrow fetch
// adapter executes allowlisted SQL under RLS. This is NOT the PostgREST service.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
import fixtureLoader from './load.cjs';

export async function checkDatabaseActions(db) {
  const fixture = await readFile('tests/weekly-progress/permissions-rehearsal.sql', 'utf8');
  const marker = '-- END COMMON SYNTHETIC SETUP';
  assert.equal(fixture.split(marker).length, 2, 'Unambiguous common fixture boundary');
  await db.exec(fixture.slice(0, fixture.indexOf(marker)));
  try {
    const settings = await db.query(`select
      current_setting('audit.weekly_leader') as leader,
      current_setting('audit.weekly_other') as other,
      current_setting('audit.weekly_member') as member,
      current_setting('audit.weekly_guild') as guild,
      current_setting('audit.weekly_other_guild') as other_guild,
      current_setting('audit.weekly_character') as character,
      current_setting('audit.weekly_reset') as reset,
      current_setting('audit.weekly_operation') as operation,
      current_setting('audit.weekly_other_operation') as other_operation`);
    const ids = settings.rows[0];
    let actor = ids.leader;
    let rpcRequests = 0;
    const revalidated = [];
    let queue = Promise.resolve();
    // PGlite is one connection. Serialize request-role changes, including failures.
    function asActor(callback) {
      const requestActor = actor;
      const task = queue.then(async () => {
        await db.exec('savepoint request_scope');
        try {
          await db.exec('set local role authenticated');
          await db.query(
            "select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claim.role','authenticated',true)",
            [requestActor ?? ''],
          );
          await db.query('select public.check_app_account_access()');
          const result = await callback();
          await db.exec('reset role; release savepoint request_scope');
          return result;
        } catch (error) {
          await db.exec(
            'rollback to savepoint request_scope; reset role; release savepoint request_scope',
          );
          throw error;
        }
      });
      queue = task.catch(() => {});
      return task;
    }
    const functions = new Map();
    for (const name of ['save_guild_weekly_requirement', 'save_weekly_raider_report']) {
      const meta = await db.query(
        `select proargnames from pg_proc p join pg_namespace n on n.oid=p.pronamespace
        where n.nspname='public' and p.proname=$1`,
        [name],
      );
      assert.equal(meta.rows.length, 1, `Single RPC signature: ${name}`);
      functions.set(name, meta.rows[0].proargnames);
    }
    const sdk = createClient(
      'https://weekly-fixture.invalid',
      'synthetic-placeholder-not-a-credential',
      {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: {
          fetch: async (input, init) => {
            const url = new URL(String(input));
            assert.equal(
              url.origin,
              'https://weekly-fixture.invalid',
              'No external origin allowed',
            );
            const table = url.pathname.replace('/rest/v1/', '');
            const json = (body, status = 200) =>
              new Response(JSON.stringify(body), {
                status,
                headers: { 'Content-Type': 'application/json' },
              });
            if (table.startsWith('rpc/')) {
              assert.equal(init.method, 'POST');
              const name = table.slice(4);
              assert.ok(functions.has(name), `Unexpected RPC: ${name}`);
              const args = JSON.parse(init.body);
              const names = functions.get(name);
              assert.deepEqual(
                Object.keys(args).sort(),
                [...names].sort(),
                'SDK keys match real SQL argument names',
              );
              rpcRequests++;
              try {
                const result = await asActor(() =>
                  db.query(
                    `select public.${name}(${names.map((key, i) => `${key} => $${i + 1}`).join(',')}) as result`,
                    names.map((key) => args[key]),
                  ),
                );
                return json(result.rows[0].result);
              } catch (error) {
                return json(
                  { code: error.code, message: error.message, details: null, hint: null },
                  400,
                );
              }
            }
            assert.equal(table, 'characters', 'Only the action ownership lookup is implemented');
            assert.equal(init.method, 'GET');
            assert.equal(url.searchParams.get('select'), 'id,region,games!inner(slug)');
            assert.equal(url.searchParams.get('games.slug'), 'eq.wow');
            const character = url.searchParams.get('id');
            const owner = url.searchParams.get('profile_id');
            assert.match(character, /^eq\.[0-9a-f-]{36}$/);
            assert.match(owner, /^eq\.[0-9a-f-]{36}$/);
            try {
              const result = await asActor(() =>
                db.query(
                  `select c.id,c.region,jsonb_build_object('slug',g.slug) as games
              from public.characters c join public.games g on g.id=c.game_id
              where c.id=$1 and c.profile_id=$2 and g.slug='wow'`,
                  [character.slice(3), owner.slice(3)],
                ),
              );
              return json(result.rows);
            } catch (error) {
              return json({ code: error.code, message: error.message }, 400);
            }
          },
        },
      },
    );
    const supabase = {
      auth: {
        getUser: async () => ({ data: { user: actor ? { id: actor } : null }, error: null }),
      },
      from: sdk.from.bind(sdk),
      rpc: sdk.rpc.bind(sdk),
    };
    const actions = fixtureLoader.load('src/app/(app)/guild-hall/progress/actions.ts', {
      'next/cache': { revalidatePath: (path) => revalidated.push(path) },
      '@/lib/supabase/server': { createClient: async () => supabase },
      '@/lib/guilds': {
        // Session resolution is synthetic; authorization data comes from real SQL.
        getGuildMemberships: async () => {
          if (!actor) return [];
          const result = await asActor(() =>
            db.query(`select gm.guild_id,
            exists(select 1 from public.guild_verified_claims c where c.guild_id=gm.guild_id and c.expires_at>now()) as verified,
            coalesce((select jsonb_agg(jsonb_build_object('role',r.role)) from public.guild_member_roles r
              where r.guild_member_id=gm.id), '[]'::jsonb) as guild_member_roles
            from public.guild_members gm where gm.profile_id=auth.uid()`),
          );
          return result.rows;
        },
        isGuildLeadership: (roles) =>
          roles.some((role) => ['guild_master', 'officer', 'raid_leader'].includes(role)),
      },
    });
    const form = (overrides = {}) => {
      const form = new FormData();
      for (const [key, value] of Object.entries({
        guildId: ids.guild,
        operationId: '',
        region: 'us',
        resetOn: ids.reset,
        runs: '8',
        minimumKey: '10',
        raidBosses: '',
        characterId: ids.character,
        runLevels: '10,10,10,10,10,10',
        bosses: '6',
        raidSlots: '2',
        dungeonSlots: '2',
        worldSlots: '',
        ...overrides,
      }))
        form.set(key, value);
      return form;
    };
    const target = (values) => actions.saveWeeklyRequirement({}, form(values));
    const report = (values) => actions.saveWeeklyReport({}, form(values));
    assert.equal((await target()).error, false, 'Real action + SDK + SQL saves Guild target');
    assert.equal(
      (await target({ operationId: ids.operation, runs: '4' })).error,
      false,
      'Raid target is independent',
    );
    assert.equal(
      (await target({ operationId: ids.other_operation })).error,
      true,
      'Database rejects foreign operation',
    );
    const targets = await db.query(
      'select scope_key,mythic_runs_required from public.guild_weekly_requirements',
    );
    assert.equal(targets.rows.length, 2);
    assert.equal(targets.rows.find((row) => row.scope_key === 'guild').mythic_runs_required, 8);
    assert.equal(
      targets.rows.find((row) => row.scope_key === ids.operation).mythic_runs_required,
      4,
    );

    actor = ids.member;
    assert.equal((await target()).error, true, 'Ordinary member cannot save target');
    assert.equal((await report()).error, false, 'Owner report saves through SDK');
    let saved = (await db.query('select * from public.weekly_vault_progress')).rows[0];
    assert.deepEqual(saved.mythic_run_levels, [10, 10, 10, 10, 10, 10]);
    assert.equal(saved.world_vault_slots, null, 'Blank remains unknown through JSON/SQL');
    actor = ids.leader;
    assert.equal(
      (await asActor(() => db.query('select id from public.weekly_vault_progress'))).rows.length,
      0,
      'Private report hidden',
    );
    const beforeForeign = rpcRequests;
    assert.equal((await report()).error, true, 'Foreign owner filtered by real RLS lookup');
    assert.equal(rpcRequests, beforeForeign, 'Foreign ownership stopped before RPC');
    actor = ids.member;
    assert.equal(
      (await report({ shared: 'on' })).error,
      false,
      'Explicit sharing passes SQL consent',
    );
    actor = ids.leader;
    assert.equal(
      (await asActor(() => db.query('select id from public.weekly_vault_progress'))).rows.length,
      1,
      'Consented leader sees report',
    );
    actor = ids.other;
    assert.equal(
      (await asActor(() => db.query('select id from public.weekly_vault_progress'))).rows.length,
      0,
      'Other Guild denied',
    );
    actor = ids.member;
    assert.equal((await report({ runLevels: 'none' })).error, false);
    saved = (await db.query('select * from public.weekly_vault_progress')).rows[0];
    assert.deepEqual(saved.mythic_run_levels, [], 'Explicit zero survives SDK/SQL');
    actor = ids.leader;
    assert.equal(
      (await asActor(() => db.query('select id from public.weekly_vault_progress'))).rows.length,
      0,
      'Save with unchecked sharing revokes access',
    );
    actor = ids.member;
    assert.equal((await report({ runLevels: '' })).error, false);
    saved = (await db.query('select * from public.weekly_vault_progress')).rows[0];
    assert.equal(saved.mythic_run_levels, null, 'Unknown runs survive SDK/SQL');
    // Fail after the report upsert, inside the existing sharing audit. The
    // complete RPC must roll back both its report and consent writes.
    await db.exec(`create function private.fixture_fail_vault_audit() returns trigger language plpgsql as $$
      begin raise check_violation using message='Synthetic audit failure'; end $$;
      create trigger fixture_fail_vault_audit before insert on public.guild_audit_events
      for each row when (new.action='guild.vault_context_shared')
      execute function private.fixture_fail_vault_audit()`);
    const beforeForcedFailure = revalidated.length;
    assert.equal((await report({ runLevels: '12,12', shared: 'on' })).error, true);
    saved = (await db.query('select * from public.weekly_vault_progress')).rows[0];
    assert.equal(saved.mythic_run_levels, null, 'Audit failure rolls back preceding report upsert');
    assert.equal(
      (await db.query('select count(*)::int as count from public.guild_vault_sharing')).rows[0]
        .count,
      0,
      'Audit failure rolls back preceding consent insert',
    );
    assert.equal(
      revalidated.length,
      beforeForcedFailure,
      'Failed atomic save does not invalidate pages',
    );
    await db.exec(
      'drop trigger fixture_fail_vault_audit on public.guild_audit_events; drop function private.fixture_fail_vault_audit()',
    );
    const beforeInvalid = rpcRequests;
    assert.equal((await report({ dungeonSlots: '4' })).error, true);
    assert.equal(rpcRequests, beforeInvalid, 'Invalid slots rejected before database call');
    await db.query('insert into public.app_account_access(profile_id,suspended) values($1,true)', [
      ids.member,
    ]);
    const beforeSuspended = revalidated.length;
    assert.equal(
      (await report({ shared: 'on' })).error,
      true,
      'Suspended report fails through adapter pre-request hook',
    );
    assert.equal(revalidated.length, beforeSuspended, 'Failed save does not invalidate pages');
    await assert.rejects(
      asActor(() => db.query('select id from public.weekly_vault_progress')),
      /suspended/,
    );
    await db.query('delete from public.app_account_access where profile_id=$1', [ids.member]);
    actor = null;
    const beforeSignedOut = rpcRequests;
    assert.equal((await report()).error, true);
    assert.equal(rpcRequests, beforeSignedOut, 'Signed-out action never reaches RPC');
    console.log(
      'PASS: real weekly server actions + installed Supabase SDK + migrated SQL, with isolated fetch/session adapters; scope, owner, consent, zero/unknown, invalid input and suspension checks.',
    );
  } finally {
    await db.exec('rollback');
  }
}
