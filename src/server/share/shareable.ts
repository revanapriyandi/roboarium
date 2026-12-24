// What leaves this computer. Everything that is only for steering, or names the owner, stays.
import { homedir } from 'node:os';

import type { AgentDetail, Room } from '../../shared/types.ts';

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The home folder in every spelling: with either slash, and as Git Bash and WSL write it. */
function homePattern(home: string): RegExp {
  const [first = '', ...rest] = home.split(/[\\/]+/);
  const drive = /^([a-z]):$/i.exec(first)?.[1];
  const start = drive ? `(?:${drive}:|/mnt/${drive}|/${drive})` : escape(first);
  return new RegExp(`${start}[\\\\/]+${rest.map(escape).join('[\\\\/]+')}(?![\\w.-])`, 'gi');
}

/** `/home/me/app` becomes `~/app` in every text, as that folder is often the name of a person. */
export function withoutHome<T>(value: T, home = homedir()): T {
  const pattern = homePattern(home);
  const clean = (one: unknown): unknown => {
    if (typeof one === 'string') return one.replace(pattern, '~');
    if (Array.isArray(one)) return one.map(clean);
    if (!one || typeof one !== 'object') return one;
    return Object.fromEntries(Object.entries(one).map(([name, inner]) => [name, clean(inner)]));
  };
  return clean(value) as T;
}

export function shareableRoom(room: Room, home = homedir()): Room {
  const { agents, alerts, bricks, projects, building, isDemo, forecast } = room;
  const watched: Room = {
    agents: agents.map(({ account: _, permit, ...agent }) => ({
      ...agent,
      permit: permit && { ...permit, canAnswer: false },
      reach: { message: null, stop: false },
    })),
    alerts,
    bricks,
    projects,
    accounts: [],
    starters: [],
    isConnected: false,
    isDemo,
    building,
    forecast,
    isWatchOnly: true,
  };
  return withoutHome(watched, home);
}

export const shareableDetail = (detail: AgentDetail, home = homedir()): AgentDetail =>
  withoutHome(detail, home);
