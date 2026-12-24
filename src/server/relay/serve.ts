// A public server that brings computers and those who watch them together. It cannot read along.
import { readFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { join } from 'node:path';

import { SAFE_HEADERS } from '../http/guard.ts';
import { isPage, sendFile } from '../http/static.ts';
import { Pace } from './pace.ts';
import { readBody, sendJson } from '../http/body.ts';
import type { Members } from '../members/members.ts';
import { createForecast } from '../weather/bmkg.ts';
import { Crowd } from './crowd.ts';
import { roomOf, Rooms } from './rooms.ts';

const LARGEST = { shown: 1024 * 1024, ask: 2048 };
const GREET = 20_000;

export interface RelayOptions {
  host: string;
  port: number;
  /** The folder with the built page. */
  web: string;
  /** There is a server in front that names the visitor in `X-Forwarded-For`. */
  isBehindProxy: boolean;
  /** Left out where nobody has to sign in. */
  members?: Members;
}

async function bytesOf(request: IncomingMessage, largest: number): Promise<Buffer | null> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of request) {
    size += (part as Buffer).length;
    if (size > largest) return null;
    parts.push(part as Buffer);
  }
  return Buffer.concat(parts);
}

/** The page is the same as at home. This mark tells it that it runs on a relay. */
function pageOf(web: string): string {
  return readFileSync(join(web, 'index.html'), 'utf8').replace('<html', '<html data-relay');
}

export function serveRelay(options: RelayOptions): Promise<Server> {
  const { host, port, web, isBehindProxy, members } = options;
  const rooms = new Rooms(members?.buildingOf);
  const crowd = new Crowd();
  const forecast = createForecast();
  const page = pageOf(web);
  const visits = new Pace(5, 60);
  const messages = new Pace(4, 12);
  const asks = new Pace(4, 12);
  const steps = new Pace(8, 24);
  const words = new Pace(0.5, 4);

  const nameOf = ({ headers, socket }: IncomingMessage): string => {
    // The last name is the one that our own proxy wrote. Those before it can be made up.
    const named = isBehindProxy && String(headers['x-forwarded-for'] ?? '').split(',');
    return (named && named.at(-1)?.trim()) || (socket.remoteAddress ?? '');
  };

  const answer = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const url = new URL(request.url ?? '/', 'http://relay');
    const { pathname } = url;
    const { method } = request;
    const end = (status: number): void => void response.writeHead(status).end();
    for (const [name, value] of Object.entries(SAFE_HEADERS)) response.setHeader(name, value);

    if (members?.isMine(pathname)) {
      if (!visits.allows(nameOf(request), Date.now())) return end(429);
      return members.answer(request, response, url);
    }
    if (pathname === '/sky' && method === 'GET') {
      return sendJson(response, 200, forecast(Date.now()) ?? null);
    }
    if (pathname === '/city' && method === 'GET') {
      if (!visits.allows(nameOf(request), Date.now())) return end(429);
      const person = members?.personOf(request);
      // Where people have accounts, everybody on the street can be named.
      if (members && !person) return end(401);
      return crowd.join(response, person?.building ?? null) ? undefined : end(503);
    }
    if (pathname === '/city' && method === 'POST') {
      const { secret, stance } = await readBody(request);
      if (!steps.allows(`${nameOf(request)}/${String(secret)}`, Date.now())) return end(429);
      return end(crowd.move(String(secret), stance ?? null) ? 204 : 404);
    }
    if (pathname === '/city/say' && method === 'POST') {
      const { secret, text } = await readBody(request);
      // By address, so that nobody talks more with many pages.
      if (!words.allows(nameOf(request), Date.now())) return end(429);
      return end(crowd.say(String(secret), text));
    }
    if (pathname === '/desk') {
      const token = /^Bearer ([\w-]{43})$/.exec(request.headers.authorization ?? '')?.[1];
      if (!token) return end(401);
      const id = roomOf(token);
      // Whoever brings a computer here has signed in before.
      if (members && !members.hasRoom(id)) return end(403);
      if (method === 'GET') {
        if (!visits.allows(nameOf(request), Date.now())) return end(429);
        return rooms.joinDesk(id, response) ? undefined : end(503);
      }
      if (method !== 'POST') return end(405);
      if (!messages.allows(id, Date.now())) return end(429);
      const message = await bytesOf(request, LARGEST.shown);
      if (!message) return end(413);
      return end(rooms.show(id, message.toString('base64url')) ? 204 : 409);
    }

    const [, id, action] = /^\/watch\/([\w-]{43})(\/ask)?$/.exec(pathname) ?? [];
    if (id && !action && method === 'GET') {
      if (!visits.allows(nameOf(request), Date.now())) return end(429);
      return rooms.joinWatcher(id, response) ? undefined : end(503);
    }
    if (id && action && method === 'POST') {
      if (!asks.allows(id, Date.now())) return end(429);
      const message = await bytesOf(request, LARGEST.ask);
      if (!message) return end(413);
      return end(rooms.ask(id, message.toString('base64url')) ? 204 : 409);
    }

    if (method !== 'GET' && method !== 'HEAD') return end(405);
    if (pathname === '/health') return void response.writeHead(200).end('ok');
    if (isPage(pathname)) {
      const about = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' };
      return void response.writeHead(200, about).end(page);
    }
    if (!sendFile(response, web, pathname)) end(404);
  };

  const server = createServer((request, response) => {
    answer(request, response).catch(() => response.destroy());
  });
  const greeting = setInterval(() => {
    if (members) rooms.sendAway(members.hasRoom);
    rooms.greet();
    crowd.greet();
  }, GREET);
  server.on('close', () => (clearInterval(greeting), crowd.close()));
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve(server));
  });
}
