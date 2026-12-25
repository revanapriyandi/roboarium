import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TUNES } from '../sound/tunes.ts';
import { LONGEST, SHIRTS, toProfile } from './profile.ts';

test('a profile from storage is only taken as far as it makes sense', () => {
  assert.deepEqual(toProfile(null), { name: '', shirt: SHIRTS[0] });
  assert.deepEqual(toProfile({ name: 7, shirt: 'url(x)' }), { name: '', shirt: SHIRTS[0] });
  const { name, shirt } = toProfile({ name: `  Ada \n ${'x'.repeat(99)}`, shirt: SHIRTS[3] });
  assert.ok(name.startsWith('Ada x') && name.length === LONGEST);
  assert.equal(shirt, SHIRTS[3]);
});

test('no sound is too loud or goes on for long', () => {
  for (const [name, notes] of Object.entries(TUNES)) {
    assert.ok(notes.length > 0, name);
    for (const { pitch, at, long, loud } of notes) {
      assert.ok(pitch > 60 && pitch < 8000 && loud > 0 && loud <= 0.3 && at + long < 3, name);
    }
  }
});
