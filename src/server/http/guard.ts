// This server can steer agents, so every request has to prove that it comes from its owner.
import { createHash, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const COOKIE = 'roboarium';

const isSame = (given: string, key: string): boolean => {
  const [a, b] = [given, key].map((text) => createHash('sha256').update(text).digest());
  return timingSafeEqual(a!, b!);
};

/** Another website can make a browser call this address, but not under this name. */
export function isLocal({ headers }: IncomingMessage, port: number): boolean {
  const names = [`localhost:${port}`, `127.0.0.1:${port}`];
  if (!names.includes(headers.host ?? '')) return false;
  return !headers.origin || names.some((name) => headers.origin === `http://${name}`);
}

export function hasKey({ headers }: IncomingMessage, key: string): boolean {
  const bearer = /^Bearer (.+)$/.exec(headers.authorization ?? '')?.[1];
  if (bearer) return isSame(bearer, key);
  // Only the page itself may use the cookie. Browsers say where a request comes from.
  const site = headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return false;
  const cookie = (headers.cookie ?? '')
    .split(/;\s*/)
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  return cookie !== undefined && isSame(cookie, key);
}

/** The link from the terminal holds the key once. After that it lives in a cookie. */
export function letIn(response: ServerResponse, given: string, key: string): boolean {
  if (!isSame(given, key)) return false;
  const year = 365 * 24 * 60 * 60;
  response
    .writeHead(302, {
      location: '/',
      'set-cookie': `${COOKIE}=${key}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${year}`,
      'cache-control': 'no-store',
    })
    .end();
  return true;
}

/** `blob:` is the memory of the page itself: the pictures inside a 3D model are read from there. */
export const SAFE_HEADERS = {
  'content-security-policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
};
