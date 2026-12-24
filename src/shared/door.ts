// How a device proves which one it is, and how it gets the key to what is inside.
import { type Bytes, seal, toBytes, toText, unseal } from './seal.ts';
import type { Grant } from './watch.ts';

const CURVE = { name: 'ECDH', namedCurve: 'P-256' } as const;

/** The private key cannot be read out, not even by the page that uses it. */
export const makePair = (): Promise<CryptoKeyPair> =>
  crypto.subtle.generateKey(CURVE, false, ['deriveBits']);

export const publicOf = async ({ publicKey }: CryptoKeyPair): Promise<string> =>
  toText(new Uint8Array(await crypto.subtle.exportKey('raw', publicKey)));

const digest = async (text: string): Promise<Bytes> =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

export const deviceId = async (key: string): Promise<string> => toText(await digest(key));

/** Shown on both screens. The owner compares them, and lets in the right one. */
export async function codeOf(key: string, room: string): Promise<string> {
  const view = new DataView((await digest(`code/${room}/${key}`)).buffer);
  const digits = String(view.getUint32(0) % 1_000_000).padStart(6, '0');
  return `${digits.slice(0, 3)} ${digits.slice(3)}`;
}

/** Throws for anything that is not a public key. */
export const publicKeyOf = (key: string): Promise<CryptoKey> =>
  crypto.subtle.importKey('raw', toBytes(key), CURVE, false, []);

/** The same on both sides, from the own private key and the public key of the other. */
async function sharedKey(own: CryptoKeyPair, other: string, room: string): Promise<CryptoKey> {
  const theirs = await publicKeyOf(other);
  const about = { name: 'ECDH', public: theirs };
  const bits = await crypto.subtle.deriveBits(about, own.privateKey, 256);
  const source = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  const encoder = new TextEncoder();
  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: encoder.encode(room),
      info: encoder.encode('roboarium/1/grant'),
    },
    source,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function grant(
  desk: CryptoKeyPair,
  device: string,
  room: string,
  key: string,
): Promise<string> {
  const inside: Grant = { key };
  return toText(await seal(await sharedKey(desk, device, room), room, 'desk', inside));
}

export async function openGrant(
  own: CryptoKeyPair,
  desk: string,
  room: string,
  text: string,
): Promise<string> {
  const shared = await sharedKey(own, desk, room);
  return (await unseal<Grant>(shared, room, 'desk', toBytes(text))).key;
}
