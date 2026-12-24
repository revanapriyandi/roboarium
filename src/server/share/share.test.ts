import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { codeOf, deviceId, makePair, openGrant, publicOf } from '../../shared/door.ts';
import { importKey, seal, toBytes, toText, unseal } from '../../shared/seal.ts';
import type { Room } from '../../shared/types.ts';
import type { Device, Envelope, FromPage, Shown } from '../../shared/watch.ts';
import { roomOf } from '../relay/rooms.ts';
import { serveRelay } from '../relay/serve.ts';
import { plainName } from './door.ts';
import { eventsOf } from './events.ts';
import { linkOf, relayFrom } from './identity.ts';
import { buildingOf } from './pass.ts';
import { withoutHome } from './shareable.ts';
import { share } from './sharing.ts';

const secret = (fill: number): string => toText(new Uint8Array(32).fill(fill));
const identity = { owner: secret(1), key: secret(2), guests: [] };
const id = roomOf(identity.owner);
const over = new AbortController();
after(() => over.abort());

const ROOM = {
  agents: [
    {
      id: 'a',
      name: 'cart',
      project: '/home/ada/shop',
      account: 'ada@example.org',
      permit: { id: 'p', canAnswer: true, action: { kind: 'run', verb: 'run' } },
      reach: { message: 'now', stop: true },
    },
  ],
  alerts: [],
  bricks: [],
  projects: [],
  accounts: [{ id: 'x', tool: 'claude', name: 'ada@example.org', isReady: true }],
  starters: ['claude'],
  isConnected: true,
  isDemo: false,
} as unknown as Room;

async function startRelay(): Promise<string> {
  const web = mkdtempSync(join(tmpdir(), 'relay-'));
  mkdirSync(web, { recursive: true });
  writeFileSync(join(web, 'index.html'), '<html lang="en"></html>');
  const relay = await serveRelay({ host: '127.0.0.1', port: 0, web, isBehindProxy: false });
  after(() => (relay.closeAllConnections(), relay.close()));
  return `http://127.0.0.1:${(relay.address() as AddressInfo).port}`;
}

/** Stands for the Roboarium on the computer. Notes everything that is asked of it. */
async function startLocal(asked: string[]): Promise<number> {
  const local = createServer(({ method, url }, response) => {
    asked.push(`${method} ${url}`);
    if (url === '/api/stream') {
      response.writeHead(200, { 'content-type': 'text/event-stream' });
      response.write(`data: ${JSON.stringify(ROOM)}\n\n`);
    } else response.end(JSON.stringify({ id: 'a', todos: [], files: [], steps: [], said: 'Hi' }));
  });
  await new Promise<void>((resolve) => local.listen(0, '127.0.0.1', resolve));
  after(() => (local.closeAllConnections(), local.close()));
  return (local.address() as AddressInfo).port;
}

test('a device sees the agents once the owner lets it in, and never steers', async () => {
  const relay = await startRelay();
  const asked: string[] = [];
  const port = await startLocal(asked);
  const knocks: string[] = [];
  let letIn = (_: boolean): void => undefined;
  // One device that was let in before, and stays.
  const tablet = await makePair();
  let guests: Device[] = [{ key: await publicOf(tablet), name: 'Tablet' }];
  void share(
    {
      local: { port, key: 'k' },
      relay,
      identity: { ...identity, guests },
      onKnock: (name, code) => {
        knocks.push(`${name} ${code}`);
        return new Promise((resolve) => (letIn = resolve));
      },
      onGuests: (all) => (guests = [...all]),
      allowed: () => guests,
      onChange: () => undefined,
    },
    over.signal,
  );

  const pair = await makePair();
  const device = { key: await publicOf(pair), name: 'Phone' };
  const linkKey = await importKey(identity.key);
  const post = async (message: FromPage): Promise<number> => {
    const body = await seal(linkKey, id, 'page', message);
    return (await fetch(`${relay}/watch/${id}/ask`, { method: 'POST', body })).status;
  };
  const stream = eventsOf(await fetch(`${relay}/watch/${id}`, { signal: over.signal }));
  const next = async (): Promise<Envelope> => {
    for (;;) {
      const { value } = await stream.next();
      if (value?.name !== 'shown') continue;
      assert.ok(!value.data.includes('cart'));
      return unseal<Envelope>(linkKey, id, 'desk', toBytes(value.data));
    }
  };

  // With the link alone there is nothing inside.
  const outside = await next();
  const mine = await deviceId(device.key);
  assert.equal(outside.grants[mine], undefined);

  while (!knocks.length) {
    assert.ok([204, 409].includes(await post({ knock: device })));
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  assert.deepEqual(knocks, [`Phone ${await codeOf(device.key, id)}`]);
  letIn(true);

  let envelope = await next();
  while (!envelope.grants[mine]) envelope = await next();
  const key = await openGrant(pair, envelope.desk, id, envelope.grants[mine]);
  const insideKey = await importKey(key);
  const shown = await unseal<Shown>(insideKey, id, 'desk', toBytes(envelope.inside));
  const [agent] = shown.room.agents;
  assert.equal(agent!.name, 'cart');
  assert.deepEqual(agent!.reach, { message: null, stop: false });
  assert.equal(agent!.permit!.canAnswer, false);
  assert.ok(!JSON.stringify(shown).includes('ada@example.org'));

  // Another device cannot use this grant.
  const stranger = await makePair();
  await assert.rejects(openGrant(stranger, envelope.desk, id, envelope.grants[mine]));

  const ask = toText(await seal(insideKey, id, 'page', { detail: 'a' }));
  assert.equal(await post({ ask }), 204);
  envelope = await next();
  const again = await unseal<Shown>(insideKey, id, 'desk', toBytes(envelope.inside));
  assert.equal(again.details[0]?.said, 'Hi');
  // Whoever is taken off the list is out at once, and the others get a new key.
  guests = guests.filter(({ name }) => name === 'Tablet');
  do envelope = await next();
  while (envelope.grants[mine]);
  await assert.rejects(unseal(insideKey, id, 'desk', toBytes(envelope.inside)));
  const [other, theirs] = Object.entries(envelope.grants)[0]!;
  assert.equal(other, await deviceId(await publicOf(tablet)));
  const newKey = await importKey(await openGrant(tablet, envelope.desk, id, theirs));
  await unseal<Shown>(newKey, id, 'desk', toBytes(envelope.inside));
  const known = knocks.length;
  await post({ knock: device });
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(knocks.length, known);
  // Whatever is asked from outside, the computer itself is only ever read.
  assert.ok(asked.every((one) => one.startsWith('GET ')));
});

test('the same link on a second computer: the first one stops, and does not fight', async () => {
  const relay = await startRelay();
  const port = await startLocal([]);
  const states: string[][] = [[], []];
  const start = (heard: string[]): Promise<void> =>
    share(
      {
        local: { port, key: 'k' },
        relay,
        identity,
        onKnock: () => Promise.resolve(false),
        onGuests: () => undefined,
        allowed: () => [],
        onChange: (state) => heard.push(state),
      },
      over.signal,
    );
  const until = async (isDone: () => boolean): Promise<void> => {
    while (!isDone()) await new Promise((resolve) => setTimeout(resolve, 20));
  };
  const first = start(states[0]!);
  await until(() => states[0]!.includes('here'));
  void start(states[1]!);
  const tooLong = new Promise((_, reject) => setTimeout(() => reject(new Error('Fights')), 4000));
  await Promise.race([first, tooLong]);
  assert.equal(states[0]!.at(-1), 'replaced');
  assert.ok(!states[0]!.includes('lost') && !states[1]!.includes('replaced'));
});

test('nobody else can speak for a computer, and messages cannot be changed', async () => {
  const relay = await startRelay();
  const wrong = { method: 'POST', body: 'x', headers: { authorization: `Bearer ${id}` } };
  assert.equal((await fetch(`${relay}/desk`, wrong)).status, 409);
  assert.equal((await fetch(`${relay}/desk`, { method: 'POST', body: 'x' })).status, 401);
  const key = await importKey(identity.key);
  const sealed = await seal(key, id, 'desk', { a: 1 });
  assert.deepEqual(await unseal(key, id, 'desk', sealed), { a: 1 });
  await assert.rejects(unseal(key, id, 'page', sealed));
  await assert.rejects(unseal(key, roomOf('other'), 'desk', sealed));
  sealed[20]! ^= 1;
  await assert.rejects(unseal(key, id, 'desk', sealed));
});

test('the link holds the key behind the #, and a relay needs encryption on the way', () => {
  const link = new URL(linkOf('https://relay.test', identity));
  assert.equal(link.hash, `#${id}.${identity.key}`);
  assert.ok(!link.href.includes(identity.owner));
  assert.match(buildingOf(identity.owner), /^RB-[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.throws(() => relayFrom('http://relay.test'));
  assert.throws(() => relayFrom(undefined));
  assert.equal(relayFrom('https://relay.test/some/path'), 'https://relay.test');
});

test('names of people and signs for the terminal stay out', () => {
  const home = 'C:\\Users\\ada';
  const texts = ['C:/Users/ada/shop', 'cd /c/Users/ada/shop', 'c:\\users\\ADA', 'C:/Users/adam/x'];
  assert.deepEqual(withoutHome(texts, home), ['~/shop', 'cd ~/shop', '~', 'C:/Users/adam/x']);
  assert.equal(withoutHome('see /home/ada/shop', '/home/ada'), 'see ~/shop');
  assert.equal(plainName('\u001b[2JPhone\n'), '2JPhone');
});
