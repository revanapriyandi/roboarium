// Signing in with somebody who knows the visitor already. Only a number and a name are taken from
// there. Their token is used once and thrown away.
import { createHash, randomBytes } from 'node:crypto';

import type { ProviderId } from '../../shared/account.ts';

export interface Person {
  /** Never changes, unlike a name or an address. */
  subject: string;
  name: string;
}

export interface Provider {
  id: ProviderId;
  clientId: string;
  clientSecret: string;
  scope: string;
  authorize: string;
  token: string;
  profile: string;
}

const KNOWN: Omit<Provider, 'clientId' | 'clientSecret'>[] = [
  {
    id: 'github',
    // Without any scope GitHub only tells what stands on the public profile.
    scope: '',
    authorize: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token',
    profile: 'https://api.github.com/user',
  },
  {
    id: 'google',
    scope: 'openid profile',
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    profile: 'https://openidconnect.googleapis.com/v1/userinfo',
  },
];

/** Such as `ROBOARIUM_GITHUB_ID` and `ROBOARIUM_GITHUB_SECRET`. Those without both are left out. */
export function providersFrom(env: NodeJS.ProcessEnv): Provider[] {
  return KNOWN.flatMap((one) => {
    const name = `ROBOARIUM_${one.id.toUpperCase()}`;
    const [clientId, clientSecret] = [env[`${name}_ID`], env[`${name}_SECRET`]];
    return clientId && clientSecret ? [{ ...one, clientId, clientSecret }] : [];
  });
}

export const newVerifier = (): string => randomBytes(32).toString('base64url');

export function signInLink(
  { authorize, clientId, scope }: Provider,
  { back, state, verifier }: { back: string; state: string; verifier: string },
): string {
  const link = new URL(authorize);
  const about = {
    client_id: clientId,
    redirect_uri: back,
    response_type: 'code',
    state,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    ...(scope && { scope }),
  };
  for (const [name, value] of Object.entries(about)) link.searchParams.set(name, value);
  return link.href;
}

/** Whose code this is. Throws when the provider does not know it. */
export async function personOf(
  { clientId, clientSecret, token, profile }: Provider,
  { back, code, verifier }: { back: string; code: string; verifier: string },
): Promise<Person> {
  const signal = AbortSignal.timeout(15_000);
  const usual = { accept: 'application/json', 'user-agent': 'roboarium' };
  const answer = await fetch(token, {
    method: 'POST',
    headers: usual,
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: back,
      code,
      code_verifier: verifier,
    }),
    signal,
  });
  const { access_token: access } = (await answer.json()) as { access_token?: unknown };
  if (!answer.ok || typeof access !== 'string') throw new Error('No token');
  const about = await fetch(profile, {
    headers: { ...usual, authorization: `Bearer ${access}` },
    signal,
  });
  if (!about.ok) throw new Error('No profile');
  // GitHub has `id` and `login`, and Google has `sub`.
  const { id, sub, name, login } = (await about.json()) as Record<string, unknown>;
  const subject = String(sub ?? id ?? '');
  if (!subject) throw new Error('Nobody');
  const known = [name, login].find((one) => typeof one === 'string' && one.trim()) as string;
  return { subject, name: (known ?? '?').trim().slice(0, 60) };
}
