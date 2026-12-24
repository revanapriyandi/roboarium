import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import { answerApi, type ServerContext } from './api.ts';
import { hasKey, isLocal, letIn, SAFE_HEADERS } from './guard.ts';
import { sendFile } from './static.ts';

export type Pages = (request: IncomingMessage, response: ServerResponse) => void;

const LOCKED = `<!doctype html><meta charset="utf-8"><title>Roboarium</title>
<body style="font:16px system-ui;display:grid;place-items:center;height:90vh;text-align:center">
<p>Open the link that Roboarium printed in its terminal.<br>Buka tautan yang dicetak Roboarium di terminalnya.</p>`;

export function pagesFrom(root: string): Pages {
  return (request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    for (const [name, value] of Object.entries(SAFE_HEADERS)) response.setHeader(name, value);
    if (!sendFile(response, root, pathname)) response.writeHead(404).end();
  };
}

async function answer(
  context: ServerContext,
  { port, key, pages }: { port: number; key: string; pages: Pages },
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  if (!isLocal(request, port)) return void response.writeHead(403).end();
  const url = new URL(request.url ?? '/', 'http://localhost');
  const given = url.searchParams.get('key');
  if (given && url.pathname === '/' && letIn(response, given, key)) return;
  if (!hasKey(request, key)) {
    // Another start of Roboarium asks this to find out whether one is running already.
    response.writeHead(401, { 'content-type': 'text/html; charset=utf-8', 'x-roboarium': '1' });
    return void response.end(LOCKED);
  }
  if (!(await answerApi(context, url.pathname, request, response))) pages(request, response);
}

/** Only this computer can reach it. Takes the next port when the first one is in use. */
export function serve(
  context: ServerContext,
  key: string,
  pages: Pages,
  first: number,
): Promise<[Server, number]> {
  const attempt = (port: number): Promise<[Server, number]> =>
    new Promise((resolve, reject) => {
      const server = createServer((request, response) => {
        answer(context, { port, key, pages }, request, response).catch(() => response.destroy());
      });
      server.once('error', (error: NodeJS.ErrnoException) => {
        if (error.code === 'EADDRINUSE' && port < first + 10) resolve(attempt(port + 1));
        else reject(error);
      });
      server.listen(port, '127.0.0.1', () => resolve([server, port]));
    });
  return attempt(first);
}
