// The account on a hosted Roboarium, and the way into the building that belongs to it.
import {
  type FromBrowser,
  type FromComputer,
  type Me,
  newSecret,
  pairingOf,
  type ProviderId,
} from '../../shared/account.ts';
import { seal, toBytes, toText, unseal } from '../../shared/seal.ts';
import { answerOf } from './api.ts';
import { forgetDevice, readDevice } from './device.ts';

const LOOK_AGAIN = 2000;
const PLACE = 'roboarium-home';
/** Remembers in this tab that somebody left to sign in, so that they are greeted when they are back. */
export const SIGNED = 'roboarium-signed';

/** Where the own computer is, and the key to it. It stays in this browser. */
interface Home {
  room: string;
  key: string;
}

export function readHome(): Home | null {
  try {
    const { room, key } = JSON.parse(localStorage.getItem(PLACE) ?? 'null') as Home;
    return room && key ? { room, key } : null;
  } catch {
    return null;
  }
}

export function goHome({ room, key }: Home): void {
  // The page starts again by itself when what stands behind the `#` changes.
  location.replace(`/#${room}.${key}`);
}

const send = <T>(path: string, body: object = {}): Promise<T> =>
  fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).then((response) => answerOf<T>(response));

/** Whoever uses this browser next finds nothing that leads into the building. */
async function out(path: string): Promise<Me> {
  const me = await send<Me>(path);
  localStorage.removeItem(PLACE);
  await forgetDevice().catch(() => undefined);
  return me;
}

export const members = {
  /** A relay without accounts does not know this address. */
  me: async (): Promise<Me> => {
    const response = await fetch('/me');
    return response.ok
      ? ((await response.json()) as Me)
      : { providers: [], account: null, isOpen: true };
  },
  signInAt: (provider: ProviderId): string => `/auth/${provider}`,
  nameBuilding: (name: string) => send<Me>('/me/building', { name }),
  leave: () => out('/me/leave'),
  remove: () => out('/me/remove'),
};

/** Offers to bring a computer in. Gives the secret for the command, and what comes back. */
export async function offerPairing(signal: AbortSignal): Promise<{
  secret: string;
  done: Promise<Home>;
}> {
  const secret = newSecret();
  const [{ id, key: seals }, { key, name }] = await Promise.all([pairingOf(secret), readDevice()]);
  const inside: FromBrowser = { device: { key, name } };
  await send('/me/pair', { id, device: toText(await seal(seals, id, 'page', inside)) });
  const wait = async (): Promise<Home> => {
    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN));
      signal.throwIfAborted();
      const response = await fetch(`/me/pair?id=${id}`, { signal });
      const pairing = await answerOf<{ room: string | null; key: string | null }>(response);
      if (!pairing.room || !pairing.key) continue;
      const opened = await unseal<FromComputer>(seals, id, 'desk', toBytes(pairing.key));
      const home = { room: pairing.room, key: opened.key };
      localStorage.setItem(PLACE, JSON.stringify(home));
      return home;
    }
  };
  return { secret, done: wait() };
}
