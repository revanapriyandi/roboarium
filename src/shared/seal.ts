// Encryption between a computer and those who watch it. The relay in the middle has no key.
// Runs in Node and in the browser, with what both have built in.

/** Who wrote it. Without this, the relay could send a message back to where it came from. */
export type Side = 'desk' | 'page';
export type Bytes = Uint8Array<ArrayBuffer>;

const IV = 12;
/** Nothing honest comes close. A small message could otherwise unpack to gigabytes. */
const LARGEST = 16 * 1024 * 1024;

export function toText(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function toBytes(text: string): Bytes {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binary, (letter) => letter.charCodeAt(0));
}

export const importKey = (key: string): Promise<CryptoKey> =>
  crypto.subtle.importKey('raw', toBytes(key), 'AES-GCM', false, ['encrypt', 'decrypt']);

const aboutOf = (room: string, side: Side): Bytes =>
  new TextEncoder().encode(`roboarium/1/${side}/${room}`);

async function through(bytes: Bytes, step: ReadableWritablePair): Promise<Bytes> {
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = new Blob([bytes]).stream().pipeThrough(step).getReader();
  for (;;) {
    const { done, value } = (await reader.read()) as ReadableStreamReadResult<Uint8Array>;
    if (done) break;
    size += value.length;
    if (size > LARGEST) {
      await reader.cancel();
      throw new Error('Too large');
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

export async function seal(
  key: CryptoKey,
  room: string,
  side: Side,
  value: unknown,
): Promise<Bytes> {
  const plain = new TextEncoder().encode(JSON.stringify(value));
  const small = await through(plain, new CompressionStream('gzip'));
  const iv = crypto.getRandomValues(new Uint8Array(IV));
  const about = { name: 'AES-GCM', iv, additionalData: aboutOf(room, side) };
  const secret = new Uint8Array(await crypto.subtle.encrypt(about, key, small));
  const sealed = new Uint8Array(IV + secret.length);
  sealed.set(iv);
  sealed.set(secret, IV);
  return sealed;
}

/** Throws when anybody without the key wrote or changed it. */
export async function unseal<T>(
  key: CryptoKey,
  room: string,
  side: Side,
  sealed: Bytes,
): Promise<T> {
  const about = {
    name: 'AES-GCM',
    iv: sealed.slice(0, IV),
    additionalData: aboutOf(room, side),
  };
  const small = new Uint8Array(await crypto.subtle.decrypt(about, key, sealed.slice(IV)));
  const plain = await through(small, new DecompressionStream('gzip'));
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}
