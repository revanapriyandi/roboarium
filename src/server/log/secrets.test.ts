import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mask } from './secrets.ts';

test('hides keys, and leaves ordinary commands alone', () => {
  const secret = 'abcdefghijklmnop1234';
  for (const text of [
    `export API_KEY=${secret}`,
    `curl -H "Authorization: Bearer ${secret}"`,
    `git clone https://me:${secret}@example.com/a.git`,
    `gh auth login --with-token ghp_${secret}`,
    `{"password": "${secret}"}`,
  ]) {
    assert.ok(!mask(text).includes(secret), text);
  }
  const plain = 'npx vitest run cart.test.ts --reporter=dot';
  assert.equal(mask(plain), plain);
});
