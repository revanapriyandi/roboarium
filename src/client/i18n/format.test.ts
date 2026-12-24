import assert from 'node:assert/strict';
import { test } from 'node:test';

import { en } from './en.ts';
import { duration } from './format.ts';
import { id } from './id.ts';

test('says how long something takes', () => {
  assert.equal(duration(-5), '0s');
  assert.equal(duration(12_400), '12s');
  assert.equal(duration(4 * 60_000), '4m');
  assert.equal(duration(65 * 60_000), '1h 5m');
  assert.equal(duration(120 * 60_000), '2h');
});

test('every language fills in the same values', () => {
  const holes = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const [key, text] of Object.entries(en)) {
    assert.deepEqual(holes(id[key as keyof typeof en]), holes(text), key);
  }
});
