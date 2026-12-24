// Everything the page sends to the server.
import type { NewProject } from '../../shared/team.ts';
import type { AgentDetail, Tool } from '../../shared/types.ts';
import { askDetail, isRelay } from './watch.ts';

export type Mode = 'look' | 'edit';

export async function answerOf<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => ({}))) as T & { message?: string };
  if (!response.ok) throw new Error(body.message ?? `HTTP ${response.status}`);
  return body;
}

const post = <T = { id: string }>(path: string, body: object): Promise<T> =>
  fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).then((response) => answerOf<T>(response));

const agentPath = (id: string): string => `/api/agents/${encodeURIComponent(id)}`;

export const api = {
  detail: (id: string, signal: AbortSignal) =>
    isRelay
      ? askDetail(id, signal)
      : fetch(agentPath(id), { signal }).then((response) => answerOf<AgentDetail>(response)),
  message: (id: string, text: string, mode: Mode) =>
    post(`${agentPath(id)}/message`, { text, mode }),
  takeOver: (id: string, account: string, text: string, mode: Mode) =>
    post(`${agentPath(id)}/takeover`, { account, text, mode }),
  stop: (id: string) => post(`${agentPath(id)}/stop`, {}),
  permit: (id: string, permitId: string, answer: 'allow' | 'deny') =>
    post(`${agentPath(id)}/permit`, { permitId, answer }),
  start: (task: { tool: Tool; cwd: string; account?: string; text: string; mode: Mode }) =>
    post('/api/tasks', task),
  newProject: (project: NewProject & { tool: Tool; account?: string }) =>
    post('/api/projects', project),
  connect: (on: boolean) => post<{ isConnected: boolean }>('/api/connect', { on }),
  addAccount: (tool: Tool, name: string) => post('/api/accounts', { tool, name }),
  removeGuest: (key: string) => post('/api/guests/remove', { key }),
  signIn: (id: string) => post('/api/accounts', { id }),
};
