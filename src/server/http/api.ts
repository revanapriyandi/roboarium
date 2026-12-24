// What the page may ask for.
import type { IncomingMessage, ServerResponse } from 'node:http';

import type { Tool } from '../../shared/types.ts';
import { BadRequest } from '../bad-request.ts';
import type { Desk } from '../control/desk.ts';
import { answerHook } from '../control/hooks.ts';
import type { Mode } from '../control/runner.ts';
import { tidy } from '../log/paths.ts';
import { createProject, firstTask, toNewProject } from '../projects/create.ts';
import type { RoomService } from '../room/room.ts';
import { removeGuest } from '../share/pass.ts';
import { type createReported, toReport } from '../sources/reported.ts';
import { readBody, sendJson } from './body.ts';
import type { Live } from './live.ts';

const LONGEST = 20_000;

export interface ServerContext {
  room: RoomService;
  desk: Desk;
  live: Live;
  reported: ReturnType<typeof createReported>;
}

function textIn(body: Record<string, unknown>): string {
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > LONGEST) throw new BadRequest('Write a message');
  return text;
}

const modeIn = (body: Record<string, unknown>): Mode => (body.mode === 'look' ? 'look' : 'edit');

function startTask({ room, desk }: ServerContext, body: Record<string, unknown>): { id: string } {
  const tool = body.tool as Tool;
  if (!desk.runner.starters.includes(tool)) throw new BadRequest('This tool is not installed');
  // Only folders that are in the room already, never one that a request makes up.
  const cwd = tidy(String(body.cwd ?? ''));
  const { projects } = room.look(Date.now());
  if (!projects.some(({ path }) => path === cwd)) throw new BadRequest('Unknown project');
  const account = desk.accounts.homes(tool).find((home) => home === body.account);
  return { id: desk.runner.start({ tool, cwd, account, text: textIn(body), mode: modeIn(body) }) };
}

/** A folder with a team in it, and a lead who begins at once. */
function newProject({ room, desk }: ServerContext, body: Record<string, unknown>): { id: string } {
  const tool = body.tool as Tool;
  if (!desk.runner.starters.includes(tool)) throw new BadRequest('This tool is not installed');
  const { places = [] } = room.look(Date.now());
  const project = toNewProject(body, places);
  const account = desk.accounts.homes(tool).find((home) => home === body.account);
  const cwd = createProject(project);
  const text = firstTask(project, tool === 'claude');
  return { id: desk.runner.start({ tool, cwd, account, text, mode: 'edit' }) };
}

function act(
  context: ServerContext,
  id: string,
  action: string,
  body: Record<string, unknown>,
): object {
  const { room, desk } = context;
  const one = room.find(id);
  if (!one) throw new BadRequest('This agent is gone');
  if (action === 'message') return { id: desk.message(one, textIn(body), modeIn(body)) };
  if (action === 'takeover') {
    return { id: desk.takeOver(one, String(body.account), textIn(body), modeIn(body)) };
  }
  if (action === 'stop') {
    desk.stop(one);
    return { id };
  }
  const answer = body.answer === 'allow' ? 'allow' : 'deny';
  if (!desk.permits.answer(id, String(body.permitId), answer)) {
    throw new BadRequest('This question is no longer open');
  }
  return { id };
}

async function post(
  context: ServerContext,
  path: string,
  request: IncomingMessage,
): Promise<object | null> {
  const body = await readBody(request);
  if (path === '/hook') return answerHook(context.desk, body, Date.now());
  if (path === '/api/tasks') return startTask(context, body);
  if (path === '/api/projects') return newProject(context, body);
  if (path === '/api/connect') {
    context.desk.connect(body.on === true);
    return { isConnected: context.desk.isConnected };
  }
  if (path === '/api/accounts') {
    const { accounts } = context.desk;
    if (typeof body.name === 'string') {
      return { id: accounts.add(body.tool as Tool, body.name) };
    }
    accounts.signIn(String(body.id));
    return { id: body.id };
  }
  if (path === '/api/guests/remove') {
    if (!removeGuest(String(body.key))) throw new BadRequest('This device is not on the list');
    return {};
  }
  if (path === '/api/report') {
    const report = toReport(body);
    if (!report || !context.reported.take(report, Date.now())) throw new BadRequest('Not a report');
    return { id: report.id };
  }
  const [, id, action] =
    /^\/api\/agents\/([^/]+)\/(message|stop|permit|takeover)$/.exec(path) ?? [];
  return id && action ? act(context, decodeURIComponent(id), action, body) : null;
}

/** True when it was for this part. */
export async function answerApi(
  context: ServerContext,
  path: string,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<boolean> {
  if (path !== '/hook' && !path.startsWith('/api/')) return false;
  try {
    if (request.method === 'POST') {
      const answer = await post(context, path, request);
      if (path !== '/hook') context.live.refresh();
      sendJson(response, answer ? 200 : 404, answer ?? {});
    } else if (path === '/api/stream') context.live.join(response);
    else {
      const id = /^\/api\/agents\/([^/]+)$/.exec(path)?.[1];
      const detail = id ? context.room.detail(decodeURIComponent(id)) : null;
      sendJson(response, detail ? 200 : 404, detail ?? {});
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Something went wrong';
    sendJson(response, error instanceof BadRequest ? 400 : 500, { message });
  }
  return true;
}
