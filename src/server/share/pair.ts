// `roboarium connect --pair …`: brings this computer into the building of an account.
import {
  type FromBrowser,
  type FromComputer,
  buildingName,
  pairingOf,
} from '../../shared/account.ts';
import { publicKeyOf } from '../../shared/door.ts';
import { seal, toBytes, toText, unseal } from '../../shared/seal.ts';
import { plainName } from './door.ts';
import type { Identity } from './identity.ts';

/** The command was used before, or nobody waits for it any more. */
export class TooOld extends Error {
  override message = 'This command is too old. Copy a new one from the page.';
}

/** Asks the owner of this computer. */
export type Ask = (question: string) => Promise<boolean>;

/** Gives the identity with the new guest in it. The relay only passes on what it cannot read. */
export async function joinBuilding(
  relay: string,
  identity: Identity,
  secret: string,
  ask: Ask,
): Promise<Identity> {
  if (!/^[\w-]{43}$/.test(secret)) throw new Error('This is not a whole command. Copy it again.');
  const { id, key } = await pairingOf(secret);
  const path = `${relay}/pair/${id}`;
  const headers = {
    authorization: `Bearer ${identity.owner}`,
    'content-type': 'application/json',
  };
  const answer = await fetch(path, { headers, signal: AbortSignal.timeout(15_000) });
  if (!answer.ok) throw new TooOld();
  const met = (await answer.json()) as { building?: unknown; device?: unknown };
  const { device } = await unseal<FromBrowser>(key, id, 'page', toBytes(String(met.device)));
  // Throws for anything that is not a key.
  await publicKeyOf(device.key);
  const guest = { key: device.key, name: plainName(device.name) };
  const building = buildingName(met.building) ?? '?';
  const isWelcome = await ask(
    `Show the agents of this computer in the building “${building}”? The browser that made this command (${guest.name}) may watch, and cannot steer. It sees names of projects and changed files, tasks, commands with the end of their output, and what agents say. Your files stay here. More: ${relay}/privacy`,
  );
  if (!isWelcome) throw new Error('Nothing was changed.');
  const inside: FromComputer = { key: identity.key };
  const body = JSON.stringify({ key: toText(await seal(key, id, 'desk', inside)) });
  const taken = await fetch(path, { method: 'POST', headers, body });
  // Read to its end, or the line would stay open.
  await taken.arrayBuffer();
  if (!taken.ok) throw new Error('The page did not wait. Copy a new command from it.');
  const others = identity.guests.filter((one) => one.key !== guest.key);
  return { ...identity, guests: [...others, guest] };
}
