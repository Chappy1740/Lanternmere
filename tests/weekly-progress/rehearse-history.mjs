/* eslint-disable no-console -- Disposable in-memory migration-history rehearsal. */
// No URL, credentials, server, Docker or persistent database is accepted here.
// Supabase Auth/Storage service tables and pg_cron are explicitly limited shims.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkDatabaseActions } from './check-database-actions.mjs';

const modulePath = process.argv[2];
if (!modulePath || !modulePath.endsWith('/dist/index.js'))
  throw new Error('Pass the LOCAL PGlite /dist/index.js path. No database URLs accepted.');
const { PGlite } = await import(pathToFileURL(resolve(modulePath)).href);
const { pgcrypto } = await import(
  pathToFileURL(resolve(dirname(modulePath), 'contrib/pgcrypto.js')).href
);
const db = new PGlite({ extensions: { pgcrypto } });
let currentMigration = 'platform fixture';
try {
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role authenticator nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create schema storage;
    create schema cron;
    grant usage on schema public, auth, storage to anon, authenticated, service_role;
    -- Explicit legacy-default-grants test model, not a claim about hosted settings.
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create function auth.role() returns text language sql stable as $$
      select nullif(current_setting('request.jwt.claim.role', true), '')
    $$;
    create table auth.users (id uuid primary key, instance_id uuid, aud text, role text, email text,
      encrypted_password text, email_confirmed_at timestamptz, created_at timestamptz,
      updated_at timestamptz, last_sign_in_at timestamptz, raw_user_meta_data jsonb);
    create table storage.buckets (id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets,
      name text, owner_id text);
    alter table storage.objects enable row level security;
    create table cron.job (jobid bigint generated always as identity primary key,
      jobname text unique, schedule text, command text);
    -- Record schedule definitions without running any background jobs.
    create function cron.schedule(text, text, text) returns bigint language sql as $$
      insert into cron.job(jobname,schedule,command) values ($1,$2,$3)
      on conflict(jobname) do update set schedule=excluded.schedule, command=excluded.command
      returning jobid
    $$;
  `);
  const migrations = (await readdir('supabase/migrations'))
    .filter((name) => name.endsWith('.sql'))
    .sort();
  let cronExtensionSubstitutions = 0;
  for (const name of migrations) {
    currentMigration = name;
    const original = await readFile(resolve('supabase/migrations', name), 'utf8');
    let source = original;
    if (name === '20261003150017_milestone_10_muster.sql') {
      assert.equal(source.match(/create extension if not exists pg_cron;/g)?.length, 1);
      source = source.replace(
        'create extension if not exists pg_cron;',
        '-- pg_cron unavailable: fixture records schedules only.',
      );
      cronExtensionSubstitutions++;
    }
    await db.exec(source);
    console.log(`APPLIED ${name} SHA256 ${createHash('sha256').update(original).digest('hex')}`);
  }
  assert.equal(cronExtensionSubstitutions, 1);
  currentMigration = 'weekly permission assertions';
  const result = await db.exec(
    await readFile('tests/weekly-progress/permissions-rehearsal.sql', 'utf8'),
  );
  assert.match(JSON.stringify(result.at(-1).rows), /PASSED AND ROLLED BACK/);
  currentMigration = 'application/SDK/SQL integration assertions';
  await checkDatabaseActions(db);
  for (const table of [
    'auth.users',
    'public.profiles',
    'public.characters',
    'public.wow_character_claims',
    'public.guilds',
    'public.weekly_vault_progress',
    'public.guild_weekly_requirements',
    'public.lodges',
    'public.events',
    'public.guild_raid_operations',
  ]) {
    const result = await db.query(`select count(*)::int as total from ${table}`);
    assert.equal(result.rows[0].total, 0, `Fixture rollback: ${table}`);
  }
  const jobs = await db.query('select count(*)::int as total from cron.job');
  assert.equal(jobs.rows[0].total, 4, 'All four schedule definitions recorded, none executed');
  console.log(
    `PASS: ${migrations.length} repository migrations, weekly permission assertions and fixture rollback.`,
  );
  console.log(
    'LIMIT: repository-history replay with Auth/Storage/cron shims and legacy default grants; not hosted schema parity, PostgREST, concurrent sessions or release acceptance.',
  );
} catch (error) {
  try {
    await db.exec('rollback');
  } catch {
    /* Memory is discarded on close. */
  }
  console.error(`FAIL at ${currentMigration}: ${error.message}`);
  if (error.detail) console.error(error.detail);
  if (error.where) console.error(error.where);
  process.exitCode = 1;
} finally {
  await db.close();
}
