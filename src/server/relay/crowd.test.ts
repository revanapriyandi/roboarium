import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { type Person, type Said, toStance } from '../../shared/city.ts';
import { eventsOf } from '../share/events.ts';
import { serveRelay } from './serve.ts';

const stance = { near: 'abc', x: 1.234, y: 0.2, z: -3, facing: 1, speed: 1.8, act: null };

test('people see each other on the street, and not at home', async () => {
  const web = mkdtempSync(join(tmpdir(), 'crowd-'));
  writeFileSync(join(web, 'index.html'), '<html lang="en"></html>');
  const relay = await serveRelay({ host: '127.0.0.1', port: 0, web, isBehindProxy: false });
  after(() => (relay.closeAllConnections(), relay.close()));
  const here = `http://127.0.0.1:${(relay.address() as AddressInfo).port}`;
  const over = new AbortController();
  after(() => over.abort());

  const enter = async () => {
    const stream = eventsOf(await fetch(`${here}/city`, { signal: over.signal }));
    const { value } = await stream.next();
    assert.equal(value?.name, 'you');
    const you = JSON.parse(value.data) as { id: string; secret: string };
    const people = async (isDone: (all: Person[]) => boolean): Promise<Person[]> => {
      for (;;) {
        const { value: next } = await stream.next();
        if (next?.name !== 'people') continue;
        const all = JSON.parse(next.data) as Person[];
        if (isDone(all)) return all;
      }
    };
    const move = async (to: unknown, secret = you.secret): Promise<number> => {
      const headers = { 'content-type': 'application/json' };
      const body = JSON.stringify({ secret, stance: to });
      return (await fetch(`${here}/city`, { method: 'POST', headers, body })).status;
    };
    const said = async (): Promise<Said> => {
      for (;;) {
        const { value: next } = await stream.next();
        if (next?.name === 'said') return JSON.parse(next.data) as Said;
      }
    };
    return { ...you, people, said, move };
  };

  const [ada, bob] = [await enter(), await enter()];
  assert.equal(await ada.move({ ...stance, name: 'Admin', id: 'x' }), 204);
  const [seen] = await bob.people((all) => all.length === 1);
  // Nobody chooses the id or the name that others see.
  assert.deepEqual(seen, { ...stance, x: 1.23, id: ada.id, name: null });

  const act = { name: 'shake', turn: 1, to: ada.id };
  await bob.move({ ...stance, act });
  assert.deepEqual((await ada.people((all) => all.length === 1))[0]?.act, act);
  assert.equal(await bob.move(stance, 'somebody-else'), 404);

  // Words reach whoever stands around the same building, as plain text.
  const say = async (secret: string, text: unknown): Promise<number> => {
    const headers = { 'content-type': 'application/json' };
    const body = JSON.stringify({ secret, text });
    return (await fetch(`${here}/city/say`, { method: 'POST', headers, body })).status;
  };
  assert.equal(await say(ada.secret, ' Halo\n\u202eBob '), 204);
  const { name, text } = await bob.said();
  assert.deepEqual([name, text], [null, 'Halo Bob']);
  assert.equal(await say(ada.secret, '  '), 400);

  await ada.move(null);
  assert.equal(await say(ada.secret, 'From inside'), 409);
  assert.deepEqual(await bob.people((all) => all.length === 0), []);
});

test('only a stance that makes sense is passed on', () => {
  assert.ok(toStance(stance));
  for (const wrong of [
    null,
    'x',
    { ...stance, x: 1e9 },
    { ...stance, near: '<b>' },
    { ...stance, z: NaN },
    { ...stance, speed: '9' },
  ]) {
    assert.equal(toStance(wrong), null);
  }
  assert.equal(toStance({ ...stance, act: { name: 'explode', turn: 1 } })?.act, null);
});
