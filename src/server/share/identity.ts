// The link to this computer. It stays the same, so that a bookmark on a phone goes on working.
import { randomBytes } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { prepareHome } from '../control/home.ts';
import type { Device } from '../../shared/watch.ts';
import { roomOf } from '../relay/rooms.ts';

export interface Identity {
  /** Proves to the relay that this computer owns its room. Never part of the link. */
  owner: string;
  /** Opens the messages. Part of the link, and never sent to the relay. */
  key: string;
  /** The devices that the owner let in. */
  guests: Device[];
  /** Where this computer was shown last, so that nobody has to type it again. */
  relay?: string;
}

const isSecret = (value: unknown): value is string =>
  typeof value === 'string' && /^[\w-]{43}$/.test(value);

const pathOf = (): string => join(prepareHome(), 'share.json');

export function writeIdentity(identity: Identity): void {
  // In one move, because another program may be reading it right now.
  const draft = `${pathOf()}.${process.pid}`;
  writeFileSync(draft, JSON.stringify(identity), { mode: 0o600 });
  renameSync(draft, pathOf());
}

function isGuest(value: unknown): value is Device {
  const { key, name } = (value ?? {}) as Partial<Device>;
  return typeof key === 'string' && typeof name === 'string';
}

/** Null when there is none, or when it cannot be read right now. */
export function knownIdentity(): Identity | null {
  try {
    const { owner, key, guests, relay } = JSON.parse(
      readFileSync(pathOf(), 'utf8'),
    ) as Partial<Identity>;
    if (!isSecret(owner) || !isSecret(key)) return null;
    const known: Identity = {
      owner,
      key,
      guests: Array.isArray(guests) ? guests.filter(isGuest) : [],
    };
    return typeof relay === 'string' ? { ...known, relay } : known;
  } catch {
    return null;
  }
}

export function readIdentity(isNew = false): Identity {
  const known = isNew ? null : knownIdentity();
  if (known) return known;
  const secret = (): string => randomBytes(32).toString('base64url');
  const identity: Identity = { owner: secret(), key: secret(), guests: [] };
  writeIdentity(identity);
  return identity;
}

/** Browsers never send what stands behind the `#`, so the relay does not see the key. */
export const linkOf = (relay: string, { owner, key }: Identity): string =>
  `${relay}/#${roomOf(owner)}.${key}`;

/** Without encryption on the way, somebody could change the page that opens the messages. */
export function relayFrom(text: string | undefined): string {
  if (!text) {
    throw new Error('Name a relay: --relay https://example.org, or set ROBOARIUM_RELAY.');
  }
  const url = URL.canParse(text) ? new URL(text) : null;
  const isHere = url?.hostname === 'localhost' || url?.hostname === '127.0.0.1';
  if (!url || (url.protocol !== 'https:' && !(isHere && url.protocol === 'http:'))) {
    throw new Error('The relay needs an address that starts with https://');
  }
  return url.origin;
}
