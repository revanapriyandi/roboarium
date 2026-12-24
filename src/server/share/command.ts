// `roboarium connect`: shows the link, and says when somebody watches.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { renderUnicodeCompact } from 'uqr';

import { roboariumHome } from '../control/home.ts';
import { type Identity, knownIdentity, linkOf, writeIdentity } from './identity.ts';
import { joinBuilding } from './pair.ts';
import { type Local, share } from './sharing.ts';

/** The Roboarium that runs on this computer already, if there is one. */
export async function findLocal(): Promise<Local | null> {
  try {
    const link = JSON.parse(readFileSync(join(roboariumHome(), 'link.json'), 'utf8')) as Local;
    const stop = new AbortController();
    const { ok } = await fetch(`http://localhost:${link.port}/api/stream`, {
      headers: { authorization: `Bearer ${link.key}` },
      signal: AbortSignal.any([stop.signal, AbortSignal.timeout(2000)]),
    });
    stop.abort();
    return ok ? { port: link.port, key: link.key } : null;
  } catch {
    return null;
  }
}

/** Only a clear yes is one. */
async function askOwner(text: string, signal?: AbortSignal): Promise<boolean> {
  const question = `\n  ${text} [y/N] `;
  if (!process.stdin.isTTY) {
    console.log(`${question}\n  Nobody can answer here. Start this in a terminal.`);
    return false;
  }
  const lines = createInterface({ input: process.stdin, output: process.stdout });
  lines.on('SIGINT', () => process.kill(process.pid, 'SIGINT'));
  try {
    return /^y(es)?$/i.test((await lines.question(question, { signal })).trim());
  } catch {
    return false;
  } finally {
    lines.close();
  }
}

/** One question at a time, however many knock. */
function createPorter(signal: AbortSignal) {
  let last: Promise<unknown> = Promise.resolve();
  const ask = async (name: string, code: string): Promise<boolean> => {
    const isWelcome = await askOwner(
      `A new device wants to watch: ${name}, code ${code}\n  Let it in only when your own device shows this code. Let in?`,
      signal,
    );
    console.log(isWelcome ? '  Let in.' : '  Stays outside.');
    return isWelcome;
  };
  return (name: string, code: string): Promise<boolean> => {
    const answer = last.then(() => ask(name, code));
    last = answer;
    return answer;
  };
}

const signInFirst = (relay: string): string => `
  This server only takes computers whose owner has signed in.
  Open ${relay}, sign in, and run the command that it shows.
`;

/** A relay that cannot be reached is no reason to give up: that may change. */
async function wantsAccount(relay: string, owner: string): Promise<boolean> {
  try {
    const headers = { authorization: `Bearer ${owner}` };
    const signal = AbortSignal.timeout(10_000);
    const { status } = await fetch(`${relay}/desk`, { method: 'POST', headers, body: '', signal });
    return status === 403;
  } catch {
    return false;
  }
}

/** With the secret from the page, this computer moves into the building of an account first. */
export async function connect(
  local: Local,
  relay: string,
  known: Identity,
  secret?: string,
): Promise<void> {
  let identity = known;
  if (secret) {
    identity = await joinBuilding(relay, known, secret, askOwner);
    writeIdentity(identity);
    console.log('  Done. Your building opens in the browser now.');
  }
  if (await wantsAccount(relay, identity.owner)) throw new Error(signInFirst(relay));
  const link = linkOf(relay, identity);
  console.log(`
  Watch your agents from anywhere:

  ${link}

${renderUnicodeCompact(link).replace(/^/gm, '  ')}

  A new device knocks first, and you let it in here. It can watch, and cannot steer.
  The relay only passes on what it cannot read. Ctrl+C ends it.
  Everybody out, and a new link: roboarium connect --new-link
`);
  const stop = new AbortController();
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => stop.abort());
  let last = '';
  let { guests } = identity;
  await share(
    {
      local,
      relay,
      identity,
      onKnock: createPorter(stop.signal),
      onGuests: (all) => {
        guests = [...all];
        writeIdentity({ ...identity, guests });
      },
      allowed: () => {
        const now = knownIdentity();
        // After a new link from elsewhere, or while the file cannot be read, nothing changes here.
        if (now?.owner === identity.owner) guests = now.guests;
        return guests;
      },
      onChange: (state, watching) => {
        const text = {
          here: watching ? `  Watched by ${watching}` : '  Connected. Nobody watches right now.',
          lost: '  The relay is out of reach. Trying again.',
          replaced: '  This link is now in use on another computer. Stopped here.',
          unknown: signInFirst(relay),
        }[state];
        if (text !== last) console.log(text);
        last = text;
      },
    },
    stop.signal,
  );
}
