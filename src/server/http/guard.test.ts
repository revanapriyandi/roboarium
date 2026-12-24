import assert from 'node:assert/strict';
import type { IncomingMessage } from 'node:http';
import { test } from 'node:test';

import { hasKey, isLocal } from './guard.ts';

const KEY = 'the-right-key';
const from = (headers: Record<string, string>) => ({ headers }) as unknown as IncomingMessage;

test('answers only under the names of this computer', () => {
  assert.equal(isLocal(from({ host: 'localhost:4117' }), 4117), true);
  assert.equal(isLocal(from({ host: 'evil.test:4117' }), 4117), false);
  assert.equal(isLocal(from({}), 4117), false);
  const other = { host: 'localhost:4117', origin: 'http://evil.test' };
  assert.equal(isLocal(from(other), 4117), false);
});

test('asks for the key, and takes the cookie only from its own page', () => {
  assert.equal(hasKey(from({}), KEY), false);
  assert.equal(hasKey(from({ authorization: `Bearer ${KEY}` }), KEY), true);
  assert.equal(hasKey(from({ authorization: 'Bearer wrong' }), KEY), false);
  const cookie = `other=1; roboarium=${KEY}`;
  assert.equal(hasKey(from({ cookie }), KEY), true);
  assert.equal(hasKey(from({ cookie, 'sec-fetch-site': 'same-origin' }), KEY), true);
  assert.equal(hasKey(from({ cookie, 'sec-fetch-site': 'same-site' }), KEY), false);
  assert.equal(hasKey(from({ cookie, 'sec-fetch-site': 'cross-site' }), KEY), false);
});
