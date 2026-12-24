// The key of this browser. The owner of a building lets it in once, and it is known from then on.
import { makePair, publicOf } from '../../shared/door.ts';
import type { Device } from '../../shared/watch.ts';

const [BASE, STORE, ENTRY] = ['roboarium', 'keys', 'device'];

const result = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No storage'));
  });

async function readPair(): Promise<CryptoKeyPair> {
  const opening = indexedDB.open(BASE, 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
  const base = await result(opening);
  const known = await result<CryptoKeyPair | undefined>(
    base.transaction(STORE).objectStore(STORE).get(ENTRY),
  );
  if (known) return known;
  const pair = await makePair();
  // A key goes in as it is, and still cannot be read out.
  await result(base.transaction(STORE, 'readwrite').objectStore(STORE).put(pair, ENTRY));
  return pair;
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
