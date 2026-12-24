// Whether people have accounts on this relay. A server with an address of its own is meant for them,
// and lets no computer in before its owner can sign in.
import { join } from 'node:path';

import type { Operator } from '../../shared/account.ts';
import { roboariumHome } from '../control/home.ts';
import { relayFrom } from '../share/identity.ts';
import { createMembers, type Members } from './members.ts';
import { providersFrom } from './providers.ts';
import { createStore } from './store.ts';

/** Whoever keeps data of others has to say who they are. It stands on the page about data. */
export function operatorFrom(env: NodeJS.ProcessEnv): Operator {
  const [name, contact] = [env.ROBOARIUM_OPERATOR?.trim(), env.ROBOARIUM_CONTACT?.trim()];
  if (!name || !contact || !/^(https:\/\/\S+|[^\s@]+@[^\s@]+)$/.test(contact)) {
    throw new Error(
      'Set ROBOARIUM_OPERATOR to your name, and ROBOARIUM_CONTACT to a mail address or an https:// page. People see both on the page about their data.',
    );
  }
  return { name, contact };
}

export async function membersFrom(env: NodeJS.ProcessEnv): Promise<Members | undefined> {
  const providers = providersFrom(env);
  if (!providers.length && !env.ROBOARIUM_ORIGIN) return undefined;
  if (!env.ROBOARIUM_ORIGIN) {
    throw new Error('Set ROBOARIUM_ORIGIN to the address of this server, such as https://…');
  }
  const origin = relayFrom(env.ROBOARIUM_ORIGIN);
  const operator = providers.length ? operatorFrom(env) : undefined;
  const store = await createStore(env.ROBOARIUM_DATA ?? join(roboariumHome(), 'relay'));
  return createMembers({ origin, operator, providers, store });
}
