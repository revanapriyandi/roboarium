#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { installScript, writeOwnSettings } from './control/connect.ts';
import { Desk } from './control/desk.ts';
import { readKey, writeLink } from './control/home.ts';
import { Runner } from './control/runner.ts';
import { DEMO_PASS, startDemo } from './demo/demo.ts';
import { Live } from './http/live.ts';
import { serveRelay } from './relay/serve.ts';
import { connect, findLocal } from './share/command.ts';
import { knownIdentity, readIdentity, relayFrom } from './share/identity.ts';
import { createPass } from './share/pass.ts';
import type { Local } from './share/sharing.ts';
import { type Pages, pagesFrom, serve } from './http/serve.ts';
import { membersFrom } from './members/settings.ts';
import { openInBrowser } from './open.ts';
import { RoomService } from './room/room.ts';
import { createReported } from './sources/reported.ts';
import { createSources } from './sources/index.ts';
import { createForecast } from './weather/bmkg.ts';

const HELP = `Roboarium shows your coding agents at work, and lets you steer them.

  npx roboarium              start, and open the room in the browser
  npx roboarium --demo       a room with made-up agents, to look around
  npx roboarium --port 4117  use another port
  npx roboarium --no-open    only print the link

  npx roboarium connect --relay https://example.org
                         watch this computer from anywhere, with a link.
                         Later it knows the address
  npx roboarium connect --relay https://example.org --pair …
                         bring this computer into the building of your account
  npx roboarium connect --new-link
                         the same, but everybody is out and the old link stops working
  npx roboarium relay --port 8080 --host 127.0.0.1 [--behind-proxy]
                         run a relay for yourself and others
`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    port: { type: 'string', default: process.env.PORT ?? '4117' },
    demo: { type: 'boolean', default: false },
    dev: { type: 'boolean', default: false },
    open: { type: 'boolean', default: true },
    relay: { type: 'string', default: process.env.ROBOARIUM_RELAY },
    'new-link': { type: 'boolean', default: false },
    pair: { type: 'string' },
    host: { type: 'string', default: '127.0.0.1' },
    'behind-proxy': { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
  allowNegative: true,
});

/** The folder of the package, both from the sources and from the built file. */
function rootOf(): string {
  let folder = dirname(fileURLToPath(import.meta.url));
  while (!existsSync(join(folder, 'package.json'))) folder = dirname(folder);
  return folder;
}

async function devPages(root: string): Promise<Pages> {
  const { createServer } = await import('vite');
  const vite = await createServer({
    configFile: join(root, 'vite.config.ts'),
    // A port of its own, so that the demo can run beside the real room.
    server: { middlewareMode: true, hmr: { port: Number(values.port) + 20_000 } },
  });
  return (request, response) => vite.middlewares(request, response);
}

async function startLocal(root: string, isQuiet: boolean): Promise<Local> {
  const demo = values.demo ? startDemo() : null;
  const key = readKey();
  installScript(join(root, 'hooks', 'roboarium-hook.mjs'));
  const desk = demo?.desk ?? new Desk(new Runner(writeOwnSettings()));
  const reported = createReported();
  const sources = demo?.sources ?? createSources(desk);
  const pass = demo ? () => DEMO_PASS : createPass();
  const room = new RoomService([...sources, reported], desk, pass, createForecast());
  const live = new Live(room, values.demo);
  const pages = values.dev ? await devPages(root) : pagesFrom(join(root, 'dist', 'web'));
  const [, port] = await serve({ room, desk, live, reported }, key, pages, Number(values.port));
  if (!values.demo) writeLink(port, key);
  if (isQuiet) return { port, key };
  const link = `http://localhost:${port}/?key=${key}`;
  console.log(
    `\n  Roboarium is open: ${link}\n\n  This link is private: whoever has it can steer your agents.\n`,
  );
  if (values.open && !values.dev) openInBrowser(link);
  return { port, key };
}

async function startRelay(root: string): Promise<void> {
  const { host, port, 'behind-proxy': isBehindProxy } = values;
  const web = join(root, 'dist', 'web');
  const members = await membersFrom(process.env);
  await serveRelay({ host, port: Number(port), web, isBehindProxy, members });
  const doors = members ? 'People sign in here.' : 'Nobody has to sign in.';
  console.log(`\n  The relay listens on http://${host}:${port}. ${doors}\n`);
}

async function startSharing(root: string): Promise<void> {
  const relay = relayFrom(values.relay ?? knownIdentity()?.relay);
  const running = values.demo ? null : await findLocal();
  const local = running ?? (await startLocal(root, true));
  await connect(local, relay, readIdentity(values['new-link']), values.pair);
  process.exit();
}

async function main(): Promise<void> {
  const [command, ...others] = positionals;
  if (values.help) return console.log(HELP);
  const root = rootOf();
  if (command === 'relay' && !others.length) return startRelay(root);
  if (command === 'connect' && !others.length) return startSharing(root);
  if (command) throw new Error(`Unknown command: ${positionals.join(' ')}\n\n${HELP}`);
  await startLocal(root, false);
}

main().catch((error: unknown) => {
  // Also when a server was started already, which would keep the program open.
  const text = error instanceof Error ? error.message : String(error);
  // Node on Windows crashes when it has to end while a request is still closing: nodejs/node#56645.
  process.stderr.write(`${text}\n`, () => setTimeout(() => process.exit(1), 200));
});
