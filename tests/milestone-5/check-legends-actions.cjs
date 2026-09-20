/* eslint-disable @typescript-eslint/no-require-imports, no-console -- Mocked Milestone 5 mutation regression runner. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');

const lodgeId = '11111111-1111-4111-8111-111111111111';
const entryId = '22222222-2222-4222-8222-222222222222';
const userId = '33333333-3333-4333-8333-333333333333';
let response;
let updates;
let revalidated;
let redirectedTo;

function load() {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync('src/app/(app)/(lodge)/legends-actions.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      exports,
      FormData,
      require(name) {
        const dependencies = {
          'next/cache': { revalidatePath: (path) => revalidated.push(path) },
          'next/navigation': { redirect: (path) => { redirectedTo = path; throw Error('REDIRECT'); } },
          zod: require('zod'),
          '@/lib/supabase/server': { createClient: async () => client },
        };
        assert.ok(name in dependencies, name);
        return dependencies[name];
      },
    },
  );
  return exports;
}

const client = {
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  from(table) {
    const query = {
      update(values) {
        updates.push([table, values]);
        return query;
      },
      delete() {
        updates.push([table, 'delete']);
        return query;
      },
      eq() {
        return query;
      },
      select() {
        return Promise.resolve(response);
      },
    };
    return query;
  },
};

const actions = load();
const state = { error: null, success: null };
function achievementForm() {
  const form = new FormData();
  form.set('id', entryId);
  form.set('lodgeId', lodgeId);
  form.set('title', 'A victory');
  form.set('description', 'Details');
  form.set('achievedAt', '2026-09-19');
  form.set('characterId', '');
  return form;
}
function chronicleForm() {
  const form = new FormData();
  form.set('id', entryId);
  form.set('lodgeId', lodgeId);
  form.set('title', 'A tale');
  form.set('body', 'The story');
  return form;
}
async function check(label, run) {
  response = { data: [], error: null };
  updates = [];
  revalidated = [];
  redirectedTo = null;
  await run();
  console.log(`PASS: ${label}`);
}

(async () => {
  await check('achievement updates preserve an existing character relationship and redirect to detail', async () => {
    response = { data: [{ id: entryId }], error: null };
    await assert.rejects(actions.updateAchievement(state, achievementForm()), /REDIRECT/);
    assert.equal(redirectedTo, `/hall-of-legends/${entryId}?lodge=${lodgeId}`);
    assert.deepEqual(JSON.parse(JSON.stringify(updates[0][1])), {
      title: 'A victory',
      description: 'Details',
      achieved_at: '2026-09-19',
    });
    assert.ok(!Object.hasOwn(updates[0][1], 'character_id'));
  });
  await check('Chronicle updates redirect to their scoped detail page', async () => {
    response = { data: [{ id: entryId }], error: null };
    await assert.rejects(actions.updateChronicle(state, chronicleForm()), /REDIRECT/);
    assert.equal(redirectedTo, `/chronicles/${entryId}?lodge=${lodgeId}`);
  });
  await check('achievement deletes redirect to the scoped Hall', async () => {
    response = { data: [{ id: entryId }], error: null };
    await assert.rejects(actions.deleteAchievement(state, achievementForm()), /REDIRECT/);
    assert.equal(redirectedTo, `/hall-of-legends?lodge=${lodgeId}`);
  });
  await check('Chronicle deletes redirect to the scoped list', async () => {
    response = { data: [{ id: entryId }], error: null };
    await assert.rejects(actions.deleteChronicle(state, chronicleForm()), /REDIRECT/);
    assert.equal(redirectedTo, `/chronicles?lodge=${lodgeId}`);
  });
  for (const [label, action, form, message] of [
    ['achievement updates', actions.updateAchievement, achievementForm, 'The accomplishment could not be updated.'],
    ['Chronicle updates', actions.updateChronicle, chronicleForm, 'The Chronicle could not be updated.'],
    ['achievement deletes', actions.deleteAchievement, achievementForm, 'The accomplishment could not be removed.'],
    ['Chronicle deletes', actions.deleteChronicle, chronicleForm, 'The Chronicle could not be removed.'],
  ]) {
    await check(`${label} reject zero affected rows`, async () => {
      const result = await action(state, form());
      assert.equal(result.error, message);
      assert.equal(result.success, null);
      assert.equal(revalidated.length, 0);
    });
  }
  console.log('8 Milestone 5 mutation checks passed.');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
