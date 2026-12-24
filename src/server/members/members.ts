// Signing in to a hosted Roboarium, giving the building a name, and bringing a computer into it.
import { randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { buildingName, type Me, type Operator } from '../../shared/account.ts';
import { BadRequest } from '../bad-request.ts';
import { readBody, sendJson } from '../http/body.ts';
import { roomOf } from '../relay/rooms.ts';
import { newVerifier, personOf, type Provider, signInLink } from './providers.ts';
import type { Account, Store } from './store.ts';

const [SESSION, STATE] = ['roboarium-session', 'roboarium-state'];
const MONTH = 30 * 24 * 60 * 60;
/** As long as somebody may take to sign in elsewhere, or to copy a command. */
const PATIENCE = 15 * 60_000;
const MOST = 20_000;
const isAddress = (text: unknown): text is string =>
  typeof text === 'string' && /^[\w-]{43}$/.test(text);
/** Something sealed, which only the two ends can open. */
const isSealed = (text: unknown): text is string =>
  typeof text === 'string' && /^[\w-]{20,2000}$/.test(text);

interface Pairing {
  account: string;
  building: string;
  device: string;
  room: string | null;
  key: string | null;
  at: number;
}

export interface MemberOptions {
  /** The address of this server, as browsers see it. */
  origin: string;
  /** Left out as long as nobody can sign in. */
  operator: Operator | undefined;
  providers: Provider[];
  store: Store;
}

const cookieOf = ({ headers }: IncomingMessage, name: string): string =>
  (headers.cookie ?? '')
    .split(/;\s*/)
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1) ?? '';

/** Things that are only good for a while. The oldest ones go first when there are too many. */
function createShelf<T extends { at: number }>() {
  const all = new Map<string, T>();
  return {
    put: (id: string, one: T): void => {
      for (const [old, { at }] of all) {
        if (one.at - at < PATIENCE && all.size < MOST) break;
        all.delete(old);
      }
      all.set(id, one);
    },
    get: (id: string): T | undefined => {
      const one = all.get(id);
      return one && Date.now() - one.at < PATIENCE ? one : undefined;
    },
    drop: (id: string): boolean => all.delete(id),
  };
}

export function createMembers({ origin, operator, providers, store }: MemberOptions) {
  const signingIn = createShelf<{ provider: Provider; verifier: string; at: number }>();
  const pairings = createShelf<Pairing>();
  const isSecure = origin.startsWith('https:');

  const cookie = (name: string, value: string, path: string, age: number): string =>
    // Lax, because the way back from GitHub or Google starts on another site.
    `${name}=${value}; HttpOnly; SameSite=Lax; Path=${path}; Max-Age=${age}${isSecure ? '; Secure' : ''}`;
  const goTo = (response: ServerResponse, location: string, cookies: string[]): void =>
    void response
      .writeHead(302, { location, 'set-cookie': cookies, 'cache-control': 'no-store' })
      .end();
  const backTo = ({ id }: Provider): string => `${origin}/auth/${id}/back`;

  const start = (provider: Provider, response: ServerResponse): void => {
    const [state, verifier] = [randomBytes(32).toString('base64url'), newVerifier()];
    signingIn.put(state, { provider, verifier, at: Date.now() });
    const link = signInLink(provider, { back: backTo(provider), state, verifier });
    goTo(response, link, [cookie(STATE, state, '/auth', PATIENCE / 1000)]);
  };

  const finish = async (
    provider: Provider,
    request: IncomingMessage,
    response: ServerResponse,
    asked: URLSearchParams,
  ): Promise<void> => {
    const over = cookie(STATE, '', '/auth', 0);
    const [state, code] = [asked.get('state') ?? '', asked.get('code') ?? ''];
    const known = signingIn.get(state);
    signingIn.drop(state);
    // The browser that comes back has to be the one that left. Otherwise somebody could be signed
    // in to the account of another person without noticing it.
    const isSame = state !== '' && cookieOf(request, STATE) === state;
    if (!code || !isSame || known?.provider !== provider) {
      return goTo(response, '/?sign-in=failed', [over]);
    }
    try {
      const about = { back: backTo(provider), code, verifier: known.verifier };
      const token = store.signIn(provider.id, await personOf(provider, about), Date.now());
      goTo(response, '/', [over, cookie(SESSION, token, '/', MONTH)]);
    } catch {
      goTo(response, '/?sign-in=failed', [over]);
    }
  };

  const meOf = (account: Account | null): Me => ({
    providers: providers.map(({ id }) => id),
    operator,
    account: account && {
      name: account.name,
      building: account.building,
      room: account.room,
    },
  });

  const change = async (
    path: string,
    account: Account,
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> => {
    if (path === '/me/leave') {
      store.signOut(cookieOf(request, SESSION));
      response.setHeader('set-cookie', cookie(SESSION, '', '/', 0));
      return sendJson(response, 200, meOf(null));
    }
    const body = await readBody(request);
    if (path === '/me/remove') {
      store.remove(account.id);
      response.setHeader('set-cookie', cookie(SESSION, '', '/', 0));
      return sendJson(response, 200, meOf(null));
    }
    if (path === '/me/building') {
      const building = buildingName(body.name);
      if (!building) throw new BadRequest('A name has 2 to 32 letters or digits');
      store.nameBuilding(account.id, building);
      return sendJson(response, 200, meOf({ ...account, building }));
    }
    if (path === '/me/pair') {
      const { id, device } = body;
      if (!account.building) throw new BadRequest('Give the building a name first');
      if (!isAddress(id) || !isSealed(device)) throw new BadRequest('Not a pairing');
      const { id: owner, building } = account;
      pairings.put(id, { account: owner, building, device, room: null, key: null, at: Date.now() });
      return sendJson(response, 200, {});
    }
    response.writeHead(404).end();
  };

  /** For the computer, which proves itself with the token of its room. */
  const meet = async (
    id: string,
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> => {
    const token = /^Bearer ([\w-]{43})$/.exec(request.headers.authorization ?? '')?.[1];
    const pairing = pairings.get(id);
    if (!token) return void response.writeHead(401).end();
    if (!pairing || pairing.key) return void response.writeHead(404).end();
    const { building, device } = pairing;
    if (request.method === 'GET') return sendJson(response, 200, { building, device });
    const { key } = await readBody(request);
    if (!isSealed(key)) throw new BadRequest('Not a key');
    [pairing.room, pairing.key] = [roomOf(token), key];
    store.moveIn(pairing.account, pairing.room);
    sendJson(response, 200, {});
  };

  const answer = async (
    request: IncomingMessage,
    response: ServerResponse,
    { pathname, searchParams }: URL,
  ): Promise<void> => {
    const { method, headers } = request;
    const [, name, isBack] = /^\/auth\/(\w+)(\/back)?$/.exec(pathname) ?? [];
    if (name) {
      const provider = providers.find(({ id }) => id === name);
      if (!provider || method !== 'GET') return void response.writeHead(404).end();
      return isBack ? finish(provider, request, response, searchParams) : start(provider, response);
    }
    const meeting = /^\/pair\/([\w-]{43})$/.exec(pathname)?.[1];
    if (meeting) return meet(meeting, request, response);

    const account = store.find(cookieOf(request, SESSION), Date.now());
    if (method === 'GET' && pathname === '/me') return sendJson(response, 200, meOf(account));
    if (!account) return sendJson(response, 401, { message: 'Sign in first' });
    if (method === 'GET' && pathname === '/me/pair') {
      const pairing = pairings.get(searchParams.get('id') ?? '');
      if (pairing?.account !== account.id) return void response.writeHead(404).end();
      return sendJson(response, 200, { room: pairing.room, key: pairing.key });
    }
    // Another website cannot send this header with our address in it.
    if (method !== 'POST' || headers.origin !== origin) return void response.writeHead(403).end();
    return change(pathname, account, request, response);
  };

  return {
    isMine: (pathname: string): boolean => /^\/(auth|me|pair)(\/|$)/.test(pathname),
    answer: async (request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> => {
      try {
        await answer(request, response, url);
      } catch (error) {
        if (!(error instanceof BadRequest)) throw error;
        sendJson(response, 400, { message: error.message });
      }
    },
    buildingOf: store.buildingOf,
    hasRoom: store.hasRoom,
    /** Who asks, when they are signed in. */
    personOf: (request: IncomingMessage): Account | null =>
      store.find(cookieOf(request, SESSION), Date.now()),
    close: store.close,
  };
}

export type Members = ReturnType<typeof createMembers>;
