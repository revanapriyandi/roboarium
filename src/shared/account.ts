// Accounts of a hosted Roboarium. They only exist there: at home nobody has to sign in.
// Accounts of AI tools are something else, and live in `accounts` of the room.
import { type Bytes, importKey, toText } from './seal.ts';
import type { Device } from './watch.ts';

export const PROVIDERS = ['github', 'google'] as const;
export type ProviderId = (typeof PROVIDERS)[number];

/** Who runs this server, and where to reach them about data: a mail address or a page. */
export interface Operator {
  name: string;
  contact: string;
}

export interface Me {
  /** With what one can sign in here. None where this server has no accounts. */
  providers: ProviderId[];
  /** Left out where nobody can sign in. */
  operator?: Operator;
  /** A computer can come here without an account. */
  isOpen?: boolean;
  account: {
    name: string;
    /** Null until somebody has given it a name. */
    building: string | null;
    /** The address of the computer whose agents work there. Its key stays with the browser. */
    room: string | null;
  } | null;
}

/** The name on the building, which everybody in the city can read. Null when it is none. */
export function buildingName(text: unknown): string | null {
  const name = typeof text === 'string' ? text.normalize('NFC').replace(/\s+/g, ' ').trim() : '';
  return /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,'&()-]{1,31}$/u.test(name) ? name : null;
}

/** What a browser tells the computer, and what it gets back. Both sealed with the pairing. */
export interface FromBrowser {
  device: Device;
}
export interface FromComputer {
  /** The key of the link to it. */
  key: string;
}

/** The secret stands in the command that somebody copies. The server only ever sees `id`. */
export async function pairingOf(secret: string): Promise<{ id: string; key: CryptoKey }> {
  const text = new TextEncoder().encode(`pair/${secret}`);
  const id = toText(new Uint8Array(await crypto.subtle.digest('SHA-256', text)));
  return { id, key: await importKey(secret) };
}

export const newSecret = (): string =>
  toText(crypto.getRandomValues(new Uint8Array(32)) satisfies Bytes);
