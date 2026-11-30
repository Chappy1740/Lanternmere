/* eslint-disable @typescript-eslint/no-require-imports, no-console -- Credential-free review regression fixtures. */
const assert = require('node:assert/strict');
const { load } = require('./load.cjs');
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NOW = Date.parse('2026-10-26T18:00:00Z');
class Clock extends Date {
  constructor(...args) {
    super(...(args.length ? args : [NOW]));
  }
  static now() {
    return NOW;
  }
}
const { hasCompleteRows } = load('src/lib/query-completeness.ts');
assert.equal(hasCompleteRows({ data: [], count: 0, error: null }, 1000), true);
assert.equal(hasCompleteRows({ data: [1, 2], count: 2, error: null }, 2), true);
for (const result of [
  { data: [1, 2], count: 3, error: null },
  { data: [1, 2], count: null, error: null },
  { data: [1, 2, 3], count: 3, error: null },
  { data: null, count: 0, error: null },
  { data: [], count: 0, error: { message: 'denied' } },
])
  assert.equal(hasCompleteRows(result, 2), false);

let leadership = true,
  verified = true,
  guildId = id(2),
  detailCalls = 0;
const scope = { guildId: id(2), operationId: id(4), region: 'us', resetOn: '2026-10-27' };
const details = {
  snapshotAt: null,
  snapshotStale: true,
  equipment: [],
  observedRuns: [],
  observedBosses: [],
};
const action = load(
  'src/app/(app)/guild-hall/progress/details-actions.ts',
  {
    '@/lib/guilds': {
      getGuildMemberships: async () => [
        {
          guild_id: guildId,
          verified,
          guild_member_roles: leadership ? [{ role: 'officer' }] : [],
        },
      ],
      isGuildLeadership: (roles) => roles.includes('officer'),
    },
    '@/lib/guild-weekly-progress': {
      loadSharedWeeklyRaiderDetails: async (input) => {
        detailCalls++;
        assert.equal(input.guildId, scope.guildId);
        assert.equal(input.characterId, id(3));
        assert.equal(input.operationId, scope.operationId);
        assert.equal(input.weekEndsAt, '2026-10-27T15:00:00.000Z');
        return details;
      },
    },
  },
  { Date: Clock },
).loadWeeklyRaiderDetails;

(async () => {
  for (const changes of [{ leadership: false }, { verified: false }, { guildId: id(9) }]) {
    leadership = changes.leadership ?? true;
    verified = changes.verified ?? true;
    guildId = changes.guildId ?? id(2);
    assert.equal((await action(scope, id(3))).ok, false);
  }
  assert.equal(detailCalls, 0, 'Unauthorized requests must not load details');
  leadership = true;
  verified = true;
  guildId = id(2);
  for (const invalid of [
    { ...scope, resetOn: '2026-10-20' },
    { ...scope, region: 'kr' },
    { ...scope, guildId: 'bad' },
  ])
    assert.equal((await action(invalid, id(3))).ok, false);
  assert.equal((await action(scope, 'bad')).ok, false);
  assert.equal(detailCalls, 0);
  assert.equal((await action(scope, id(3))).ok, true);
  assert.equal(detailCalls, 1);

  function chainResult(result) {
    let chain;
    chain = new Proxy(
      {},
      {
        get(_target, name) {
          if (name === 'then') return (resolve) => Promise.resolve(result).then(resolve);
          return () => chain;
        },
      },
    );
    return chain;
  }
  const strictGuilds = load(
    'src/lib/guilds.ts',
    {
      '@/lib/hearth/context': {
        getViewer: async () => ({
          supabase: {
            from: () => chainResult({ data: [], count: 1, error: null }),
            rpc: () => chainResult({ data: [], count: 1, error: null }),
          },
        }),
      },
    },
    { Date: Clock },
  );
  assert.equal(await strictGuilds.loadGuildMembers(id(2), true), null);
  assert.equal(await strictGuilds.loadGuildRaidOperations(id(2), true, null), null);

  let consent = true,
    member = true,
    operation = true,
    selected = true;
  const queries = [];
  function query(table) {
    const data =
      table === 'characters'
        ? consent
          ? {
              id: id(3),
              profile_id: id(1),
              character_name: 'Example',
              realm_slug: 'realm',
              region: 'us',
              class: null,
              character_snapshots: [
                {
                  source: 'blizzard',
                  last_refreshed_at: '2026-10-26T17:00:00Z',
                  snapshot_data: { equipped_item_level: 328, equipment: [] },
                },
              ],
            }
          : null
        : table === 'guild_members'
          ? member
            ? { id: id(5) }
            : null
          : table === 'guild_raid_operations'
            ? operation
              ? { id: id(4) }
              : null
            : selected
              ? { id: id(6) }
              : null;
    const record = { table, calls: [] };
    queries.push(record);
    let chain;
    chain = new Proxy(
      {},
      {
        get(_target, name) {
          if (name === 'then')
            return (resolve) => Promise.resolve({ data, error: null }).then(resolve);
          return (...args) => {
            record.calls.push([name, ...args]);
            return chain;
          };
        },
      },
    );
    return chain;
  }
  const loader = load(
    'src/lib/guild-weekly-progress.ts',
    {
      '@/lib/hearth/context': { getViewer: async () => ({ supabase: { from: query } }) },
    },
    { Date: Clock },
  );
  const input = {
    ...scope,
    characterId: id(3),
    weekStartsAt: '2026-10-20T15:00:00Z',
    weekEndsAt: '2026-10-27T15:00:00Z',
  };
  assert.notEqual(await loader.loadSharedWeeklyRaiderDetails(input), null);
  assert.ok(
    queries
      .find((q) => q.table === 'characters')
      .calls.some(
        ([method, column, value]) =>
          method === 'eq' && column === 'character_guild_sharing.guild_id' && value === id(2),
      ),
  );
  assert.ok(
    queries
      .find((q) => q.table === 'guild_raid_operation_members')
      .calls.some(
        ([method, column, value]) =>
          method === 'eq' && column === 'character_id' && value === id(3),
      ),
  );
  for (const failure of ['consent', 'member', 'operation', 'selection']) {
    consent = failure !== 'consent';
    member = failure !== 'member';
    operation = failure !== 'operation';
    selected = failure !== 'selection';
    assert.equal(await loader.loadSharedWeeklyRaiderDetails(input), null);
  }
  const signedOut = load(
    'src/app/(app)/guild-hall/progress/details-actions.ts',
    {
      '@/lib/guilds': {
        getGuildMemberships: async () => {
          throw new Error('PRIVATE_AUTH_FAILURE');
        },
        isGuildLeadership: () => true,
      },
      '@/lib/guild-weekly-progress': {
        loadSharedWeeklyRaiderDetails: async () => {
          throw new Error('MUST_NOT_READ');
        },
      },
    },
    { Date: Clock },
  ).loadWeeklyRaiderDetails;
  const denied = await signedOut(scope, id(3));
  assert.equal(denied.ok, false);
  assert.ok(!JSON.stringify(denied).includes('PRIVATE_AUTH_FAILURE'));
  console.log(
    'Review completeness and on-demand authorization fixtures passed. No real API or browser exercised.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
