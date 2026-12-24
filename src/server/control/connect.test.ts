import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hooksFor, withHooks } from './connect.ts';

const own = { hooks: [{ type: 'command', command: 'my-own-check' }] };
const settings = { model: 'opus', hooks: { Stop: [own], SessionStart: [own] } };

test('turning steering on and off again leaves the settings as they were', () => {
  const on = withHooks(settings, hooksFor(5));
  assert.equal(on.model, 'opus');
  assert.equal(on.hooks.Stop.length, 2);
  assert.deepEqual(on.hooks.Stop[0], own);
  assert.deepEqual(withHooks(on, null), settings);
  assert.deepEqual(withHooks(withHooks({}, hooksFor(5)), null), {});
});

test('turning it on twice adds the hooks once', () => {
  const once = withHooks(settings, hooksFor(5));
  assert.deepEqual(withHooks(once, hooksFor(5)), once);
});
