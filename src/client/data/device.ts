// The key of this browser. The owner of a building lets it in once, and it is known from then on.
import { makePair, publicOf } from '../../shared/door.ts';
import type { Device } from '../../shared/watch.ts';

const [BASE, STORE, ENTRY] = ['roboarium', 'keys', 'device'];

const result = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No storage'));
  });

async function openStore(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  const opening = indexedDB.open(BASE, 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
  return (await result(opening)).transaction(STORE, mode).objectStore(STORE);
}

async function readPair(): Promise<CryptoKeyPair> {
  const known = await result<CryptoKeyPair | undefined>((await openStore('readonly')).get(ENTRY));
  if (known) return known;
  const pair = await makePair();
  // A key goes in as it is, and still cannot be read out.
  await result((await openStore('readwrite')).put(pair, ENTRY));
  return pair;
}

/** Without its key this browser is a stranger, also with an old link in its history. */
export async function forgetDevice(): Promise<void> {
  await result((await openStore('readwrite')).delete(ENTRY));
}

function nameOfDevice(): string {
  const { userAgent } = navigator;
  const names = ['iPhone', 'iPad', 'Android', 'Windows', 'Macintosh', 'Linux'];
  const system = names.find((name) => userAgent.includes(name)) ?? 'Browser';
  return system === 'Macintosh' ? 'Mac' : system;
}

export async function readDevice(): Promise<Device & { pair: CryptoKeyPair }> {
  // Without storage, as in some private windows, the device is new every time.
  const pair = await readPair().catch(makePair);
  return { pair, key: await publicOf(pair), name: nameOfDevice() };
}
