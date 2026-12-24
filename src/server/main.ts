#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { installScript, writeOwnSettings } from './control/connect.ts';
import { Desk } from './control/desk.ts';
import { readKey, writeLink } from './control/home.ts';
import { Runner } from './control/runner.ts';
import { startDemo } from './demo/demo.ts';
import { Live } from './http/live.ts';
import { type Pages, pagesFrom, serve } from './http/serve.ts';
import { openInBrowser } from './open.ts';
import { RoomService } from './room/room.ts';
import { createReported } from './sources/reported.ts';
import { createSources } from './sources/index.ts';

const HELP = `Roboarium shows your coding agents at work, and lets you steer them.

  roboarium              start, and open the room in the browser
  roboarium --demo       a room with made-up agents, to look around
  roboarium --port 4117  use another port
  roboarium --no-open    only print the link
`;

const { values } = parseArgs({
  options: {
    port: { type: 'string', default: process.env.PORT ?? '4117' },
    demo: { type: 'boolean', default: false },
    dev: { type: 'boolean', default: false },
    open: { type: 'boolean', default: true },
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
    server: { middlewareMode: true, hmr: { port: 24117 } },
  });
  return (request, response) => vite.middlewares(request, response);
}

async function main(): Promise<void> {
  if (values.help) return console.log(HELP);
  const root = rootOf();
  const demo = values.demo ? startDemo() : null;
  const key = readKey();
  installScript(join(root, 'hooks', 'roboarium-hook.mjs'));
  const desk = demo?.desk ?? new Desk(new Runner(writeOwnSettings()));
  const reported = createReported();
  const sources = demo?.sources ?? createSources(desk);
  const room = new RoomService([...sources, reported], desk);
  const live = new Live(room, values.demo);
  const pages = values.dev ? await devPages(root) : pagesFrom(join(root, 'dist', 'web'));
  const [, port] = await serve({ room, desk, live, reported }, key, pages, Number(values.port));
  if (!values.demo) writeLink(port, key);
  const link = `http://localhost:${port}/?key=${key}`;
  console.log(
    `\n  Roboarium is open: ${link}\n\n  This link is private: whoever has it can steer your agents.\n`,
  );
  if (values.open && !values.dev) openInBrowser(link);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
