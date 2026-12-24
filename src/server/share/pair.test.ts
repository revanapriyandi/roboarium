import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';

import { type FromComputer, newSecret, pairingOf } from '../../shared/account.ts';
import { makePair, publicOf } from '../../shared/door.ts';
import { seal, toBytes, toText, unseal } from '../../shared/seal.ts';
import { joinBuilding, TooOld } from './pair.ts';

// Node on Windows fails when it is ended in the moment after a request (nodejs/node#56645).
after(() => new Promise((resolve) => setTimeout(resolve, 200)));

const identity = { owner: newSecret(), key: newSecret(), guests: [] };

async function startRelay(device: string, taken: string[]): Promise<string> {
  const server = createServer(async (request, response) => {
    if (request.method === 'GET') {
      return void response.end(JSON.stringify({ building: 'Menara Ada', device }));
    }
    let text = '';
    for await (const part of request) text += String(part);
    taken.push((JSON.parse(text) as { key: string }).key);
    response.end('{}');
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  after(() => (server.closeAllConnections(), server.close()));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

test('the browser that made the command may watch, once the owner agrees', async () => {
  const secret = newSecret();
  const { id, key } = await pairingOf(secret);
  const device = { key: await publicOf(await makePair()), name: 'Phone\u001b[2J' };
  const taken: string[] = [];
  const relay = await startRelay(toText(await seal(key, id, 'page', { device })), taken);

  await assert.rejects(joinBuilding(relay, identity, secret, () => Promise.resolve(false)));
  assert.equal(taken.length, 0);

  let question = '';
  const joined = await joinBuilding(relay, identity, secret, (text) => {
    question = text;
    return Promise.resolve(true);
  });
  assert.ok(question.includes('Menara Ada') && !question.includes('\u001b'));
  assert.deepEqual(joined.guests, [{ key: device.key, name: 'Phone2J' }]);
  const sent = await unseal<FromComputer>(key, id, 'desk', toBytes(taken[0]!));
  assert.equal(sent.key, identity.key);
});

test('half a command, or a wrong one, changes nothing', async () => {
  const yes = () => Promise.resolve(true);
  await assert.rejects(joinBuilding('http://127.0.0.1:1', identity, 'short', yes), /whole/);
  const relay = await startRelay('not-sealed-for-this-secret', []);
  await assert.rejects(joinBuilding(relay, identity, newSecret(), yes));
});

test('a command that was used before says so, and is no other failure', async () => {
  const server = createServer((_, response) => void response.writeHead(404).end());
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  after(() => (server.closeAllConnections(), server.close()));
  const relay = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  await assert.rejects(
    joinBuilding(relay, identity, newSecret(), async () => true),
    TooOld,
  );
});
