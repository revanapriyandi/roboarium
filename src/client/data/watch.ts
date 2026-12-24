// The other source of the room: a computer elsewhere, over a relay that cannot read along.
import { codeOf, deviceId, openGrant } from '../../shared/door.ts';
import { importKey, seal, toBytes, toText, unseal } from '../../shared/seal.ts';
import type { City } from '../../shared/city.ts';
import type { AgentDetail, Room } from '../../shared/types.ts';
import type { Ask, Envelope, FromPage, Shown } from '../../shared/watch.ts';
import { readDevice } from './device.ts';

/** The computer writes every 20 seconds at least. */
const LOST = 45_000;
const PATIENCE = 10_000;
const KNOCK_AGAIN = 4000;

/** The page was served by a relay, and not by the computer it shows. */
export const isRelay = 'relay' in document.documentElement.dataset;

const [, room = '', secret = ''] = /^#([\w-]{43})\.([\w-]{43})$/.exec(location.hash) ?? [];
export const hasLink = Boolean(room && secret);
/** The address of the computer in the link. */
export const watched = room;

// Another link in the same tab only changes what stands behind the `#`.
if (isRelay) window.addEventListener('hashchange', () => location.reload());

async function prepare() {
  const device = await readDevice();
  const [key, id, code] = await Promise.all([
    importKey(secret),
    deviceId(device.key),
    codeOf(device.key, room),
  ]);
  return { ...device, id, code, linkKey: key };
}
let prepared: ReturnType<typeof prepare> | null = null;
const ready = (): ReturnType<typeof prepare> => (prepared ??= prepare());

const waiting = new Map<string, Set<(detail: AgentDetail) => void>>();
let inside: { grant: string; key: CryptoKey } | null = null;

async function send(message: FromPage, signal?: AbortSignal): Promise<void> {
  const { linkKey } = await ready();
  const body = await seal(linkKey, room, 'page', message);
  await fetch(`/watch/${room}/ask`, { method: 'POST', body, signal });
}

export interface Watcher {
  /** Nothing when the owner has taken the access away. */
  onRoom: (room: Room | null) => void;
  onLost: (isLost: boolean) => void;
  /** A code while the owner has not let this device in, and nothing afterwards. */
  onDoor: (code: string | null) => void;
  /** The buildings around this one. */
  onCity: (city: City) => void;
}

export function watchRoom({ onRoom, onLost, onDoor, onCity }: Watcher): () => void {
  const stream = new EventSource(`/watch/${room}`);
  let [seq, timer, isIn] = [0, 0, false];

  const knock = async (): Promise<void> => {
    if (isIn) return;
    const { key, name, code } = await ready();
    onDoor(code);
    await send({ knock: { key, name } });
  };
  const knocking = setInterval(() => void knock().catch(() => undefined), KNOCK_AGAIN);
  void knock().catch(() => undefined);

  const heard = (): void => {
    clearTimeout(timer);
    timer = window.setTimeout(() => onLost(true), LOST);
    onLost(false);
  };
  const open = async (data: string): Promise<void> => {
    const { linkKey, id, pair } = await ready();
    const envelope = await unseal<Envelope>(linkKey, room, 'desk', toBytes(data));
    heard();
    const grant = envelope.grants[id];
    if (!grant || !envelope.inside) {
      if (isIn || inside) onRoom(null);
      [isIn, inside] = [false, null];
      return;
    }
    if (inside?.grant !== grant) {
      inside = {
        grant,
        key: await importKey(await openGrant(pair, envelope.desk, room, grant)),
      };
    }
    const shown = await unseal<Shown>(inside.key, room, 'desk', toBytes(envelope.inside));
    if (shown.seq <= seq) return;
    [seq, isIn] = [shown.seq, true];
    onDoor(null);
    onRoom(shown.room);
    for (const detail of shown.details) {
      for (const take of waiting.get(detail.id) ?? []) take(detail);
      waiting.delete(detail.id);
    }
  };
  stream.addEventListener('shown', ({ data }) => {
    open(data as string).catch(() => onLost(true));
  });
  stream.addEventListener('city', ({ data }) => onCity(JSON.parse(data as string)));
  stream.addEventListener('away', () => onLost(true));
  stream.onerror = () => onLost(true);
  return () => {
    clearTimeout(timer);
    clearInterval(knocking);
    stream.close();
  };
}

export async function askDetail(id: string, signal: AbortSignal): Promise<AgentDetail> {
  if (!inside) throw new Error('Not inside');
  const ask: Ask = { detail: id };
  const sealed = toText(await seal(inside.key, room, 'page', ask));
  return new Promise((resolve, reject) => {
    const takers = waiting.get(id) ?? new Set();
    waiting.set(id, takers.add(resolve));
    const stop = (): void => {
      takers.delete(resolve);
      reject(new Error('No answer'));
    };
    AbortSignal.any([signal, AbortSignal.timeout(PATIENCE)]).addEventListener('abort', stop);
    send({ ask: sealed }, signal).catch(stop);
  });
}
