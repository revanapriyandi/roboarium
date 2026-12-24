import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { buildingName, type Me, newSecret, pairingOf } from '../../shared/account.ts';
import { seal, toBytes, toText, unseal } from '../../shared/seal.ts';
import { roomOf } from '../relay/rooms.ts';
import { serveRelay } from '../relay/serve.ts';
import { createMembers } from './members.ts';
import { type Provider, providersFrom } from './providers.ts';
import { membersFrom, operatorFrom } from './settings.ts';
import { createStore } from './store.ts';

const operator = { name: 'Ada', contact: 'ada@example.org' };

/** Stands for GitHub. It checks what a real one checks, and knows one person. */
async function startProvider(): Promise<{ provider: Provider; seen: string[] }> {
  const seen: string[] = [];
  const codes = new Map<string, string>();
  const server = createServer(async (request, response) => {
    const url = new URL(request.url!, 'http://provider');
    seen.push(url.pathname);
    const json = (status: number, body: object): void =>
      void response
        .writeHead(status, { 'content-type': 'application/json' })
        .end(JSON.stringify(body));
    if (url.pathname === '/authorize') {
      const asked = url.searchParams;
      codes.set('the-code', asked.get('code_challenge')!);
      const back = `${asked.get('redirect_uri')}?code=the-code&state=${asked.get('state')}`;
      return void response.writeHead(302, { location: back }).end();
    }
    if (url.pathname === '/token') {
      let text = '';
      for await (const part of request) text += String(part);
      const form = new URLSearchParams(text);
      const proof = createHash('sha256').update(form.get('code_verifier')!).digest('base64url');
      const isGood =
        form.get('client_secret') === 'secret' && codes.get(form.get('code')!) === proof;
      codes.delete(form.get('code')!);
      return isGood ? json(200, { access_token: 'token' }) : json(400, { error: 'bad' });
    }
    const isKnown = request.headers.authorization === 'Bearer token';
    return isKnown ? json(200, { id: 42, login: 'ada', name: 'Ada' }) : json(401, {});
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  after(() => (server.closeAllConnections(), server.close()));
  const here = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const [known] = providersFrom({ ROBOARIUM_GITHUB_ID: 'id', ROBOARIUM_GITHUB_SECRET: 'secret' });
  const places = { authorize: `${here}/authorize`, token: `${here}/token`, profile: `${here}/me` };
  return { provider: { ...known!, ...places }, seen };
}

/** A browser that keeps its cookies, and follows nothing by itself. */
function browse(origin: string) {
  const cookies = new Map<string, string>();
  const ask = async (path: string, body?: object): Promise<Response> => {
    const response = await fetch(new URL(path, origin), {
      redirect: 'manual',
      method: body ? 'POST' : 'GET',
      headers: {
        cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; '),
        ...(body && { origin, 'content-type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
    for (const line of response.headers.getSetCookie()) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(line)!;
      if (value) cookies.set(name!, value);
      else cookies.delete(name!);
    }
    return response;
  };
  const me = async (): Promise<Me> => (await ask('/me')).json() as Promise<Me>;
  /** Goes to the provider and back. */
  const signIn = async (): Promise<string> => {
    const away = await ask('/auth/github');
    const there = await fetch(away.headers.get('location')!, { redirect: 'manual' });
    const back = there.headers.get('location')!;
    return (await ask(back)).headers.get('location')!;
  };
  return { ask, me, signIn, cookies };
}

async function start() {
  const { provider, seen } = await startProvider();
  const store = await createStore();
  const web = mkdtempSync(join(tmpdir(), 'members-'));
  writeFileSync(join(web, 'index.html'), '<html lang="en"></html>');
  const spot = createServer().listen(0, '127.0.0.1');
  await new Promise((resolve) => spot.once('listening', resolve));
  const { port } = spot.address() as AddressInfo;
  await new Promise((resolve) => spot.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const members = createMembers({ origin, operator, providers: [provider], store });
  const options = { host: '127.0.0.1', port, web, isBehindProxy: false, members };
  const relay = await serveRelay(options);
  after(() => (relay.closeAllConnections(), relay.close()));
  return { origin, seen, members };
}

test('somebody signs in, names the building, and is the same person the next time', async () => {
  const { origin } = await start();
  const ada = browse(origin);
  assert.deepEqual(await ada.me(), { providers: ['github'], operator, account: null });
  assert.equal(await ada.signIn(), '/');
  assert.deepEqual((await ada.me()).account, { name: 'Ada', building: null, room: null });
  assert.equal((await ada.ask('/me/building', { name: '<b>' })).status, 400);
  assert.equal((await ada.ask('/me/building', { name: '  Menara  Ada ' })).status, 200);

  const elsewhere = browse(origin);
  await elsewhere.signIn();
  assert.equal((await elsewhere.me()).account?.building, 'Menara Ada');
  await ada.ask('/me/leave', {});
  assert.equal((await ada.me()).account, null);
  assert.equal((await elsewhere.me()).account?.building, 'Menara Ada');
  await elsewhere.ask('/me/remove', {});
  assert.equal((await elsewhere.me()).account, null);
});

test('whoever keeps data of others says who they are, on a page that everybody can read', async () => {
  const { origin } = await start();
  for (const page of ['/about', '/privacy', '/terms']) {
    const response = await fetch(origin + page);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /data-relay/);
  }
  const env = { ROBOARIUM_OPERATOR: 'Ada', ROBOARIUM_CONTACT: 'ada@example.org' };
  assert.deepEqual(operatorFrom(env), operator);
  assert.throws(() => operatorFrom({ ROBOARIUM_OPERATOR: 'Ada' }), /ROBOARIUM_CONTACT/);
  assert.throws(() => operatorFrom({ ...env, ROBOARIUM_CONTACT: 'javascript:alert(1)' }));
});

test('an account that was removed is gone from the disk as well', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'members-'));
  const store = await createStore(folder);
  const token = store.signIn('github', { subject: '42', name: 'Ada-To-Forget' }, Date.now());
  const { id } = store.find(token, Date.now())!;
  const isThere = (): boolean =>
    readdirSync(folder).some((file) => readFileSync(join(folder, file)).includes('Ada-To-Forget'));
  assert.ok(isThere());
  store.remove(id);
  assert.ok(!isThere());
  store.close();
});

test('nobody comes in with the answer of another browser, twice, or from another website', async () => {
  const { origin } = await start();
  const [ada, eve] = [browse(origin), browse(origin)];
  const away = await ada.ask('/auth/github');
  const there = await fetch(away.headers.get('location')!, { redirect: 'manual' });
  const back = there.headers.get('location')!;
  assert.equal((await eve.ask(back)).headers.get('location'), '/?sign-in=failed');
  assert.equal((await ada.ask(back)).headers.get('location'), '/?sign-in=failed');
  assert.equal((await eve.me()).account, null);

  await ada.signIn();
  const cookie = `roboarium-session=${ada.cookies.get('roboarium-session')}`;
  const about = { method: 'POST', body: '{"name":"Evil"}' };
  const headers = { cookie, 'content-type': 'application/json', origin: 'https://evil.test' };
  assert.equal((await fetch(`${origin}/me/building`, { ...about, headers })).status, 403);
  assert.equal((await ada.me()).account?.building, null);
});

test('a computer moves into the building, and the server cannot read its key', async () => {
  const { origin, members } = await start();
  const ada = browse(origin);
  await ada.signIn();
  await ada.ask('/me/building', { name: 'Menara Ada' });
  const secret = newSecret();
  const { id, key } = await pairingOf(secret);
  const device = toText(await seal(key, id, 'page', { device: { key: 'k', name: 'Phone' } }));
  assert.equal((await ada.ask('/me/pair', { id, device })).status, 200);
  assert.deepEqual(await (await ada.ask(`/me/pair?id=${id}`)).json(), { room: null, key: null });

  // On the computer, with the secret from the command.
  const owner = newSecret();
  const headers = { authorization: `Bearer ${owner}`, 'content-type': 'application/json' };
  assert.equal((await fetch(`${origin}/pair/${id}`)).status, 401);
  const met = (await (await fetch(`${origin}/pair/${id}`, { headers })).json()) as any;
  assert.equal(met.building, 'Menara Ada');
  assert.equal((await unseal<any>(key, id, 'page', toBytes(met.device))).device.name, 'Phone');
  const sealed = toText(await seal(key, id, 'desk', { key: 'the key of the link' }));
  const body = JSON.stringify({ key: sealed });
  const send = () => fetch(`${origin}/pair/${id}`, { method: 'POST', headers, body });
  assert.equal((await send()).status, 200);
  // Only once.
  assert.equal((await send()).status, 404);

  const got = (await (await ada.ask(`/me/pair?id=${id}`)).json()) as any;
  assert.equal(got.room, roomOf(owner));
  assert.ok(!JSON.stringify(got).includes('the key of the link'));
  assert.equal((await unseal<any>(key, id, 'desk', toBytes(got.key))).key, 'the key of the link');
  assert.equal((await ada.me()).account?.room, roomOf(owner));
  assert.equal(members.buildingOf(roomOf(owner)), 'Menara Ada');

  // Somebody else cannot look at it.
  const eve = browse(origin);
  assert.equal((await eve.ask(`/me/pair?id=${id}`)).status, 401);
});

test('a computer without an account stays outside, and one whose account is gone has to leave', async () => {
  const { origin, members } = await start();
  const owner = newSecret();
  const headers = { authorization: `Bearer ${owner}`, 'content-type': 'application/json' };
  const knock = async (): Promise<number> =>
    (await fetch(`${origin}/desk`, { method: 'POST', headers, body: 'x' })).status;
  assert.equal((await fetch(`${origin}/desk`, { headers })).status, 403);
  assert.equal(await knock(), 403);

  const ada = browse(origin);
  await ada.signIn();
  await ada.ask('/me/building', { name: 'Menara Ada' });
  const id = newSecret();
  await ada.ask('/me/pair', { id, device: 'x'.repeat(30) });
  const key = JSON.stringify({ key: 'y'.repeat(30) });
  assert.equal(
    (await fetch(`${origin}/pair/${id}`, { method: 'POST', headers, body: key })).status,
    200,
  );
  assert.ok(members.hasRoom(roomOf(owner)));
  // Allowed now, and only missing its line.
  assert.equal(await knock(), 409);
  await ada.ask('/me/remove', {});
  assert.equal(await knock(), 403);
});

test('a server that is prepared for accounts lets nobody in before they can sign in', async () => {
  assert.equal(await membersFrom({}), undefined);
  const members = await membersFrom({
    ROBOARIUM_ORIGIN: 'https://city.example',
    ROBOARIUM_DATA: mkdtempSync(join(tmpdir(), 'members-')),
  });
  assert.equal(members?.hasRoom(roomOf(newSecret())), false);
  members?.close();
});

test('a building has a name that people can read', () => {
  assert.equal(buildingName('  Menara   Bunga 2 '), 'Menara Bunga 2');
  assert.equal(buildingName('Café & Söhne'), 'Café & Söhne');
  for (const name of ['', 'a', ' ', '<script>', 'x'.repeat(40), '-Tower', 7, null]) {
    assert.equal(buildingName(name), null, String(name));
  }
});
