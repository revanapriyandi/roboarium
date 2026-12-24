import type { Room } from '../../shared/types.ts';

/** Until the first word of the server. */
export const NOTHING: Room = {
  agents: [],
  alerts: [],
  bricks: [],
  projects: [],
  accounts: [],
  starters: [],
  isConnected: false,
  isDemo: false,
  building: '',
};

/** Only what belongs to one project, or the room as it is. */
export function inProject(room: Room, project: string): Room {
  if (!project) return room;
  const agents = room.agents.filter((agent) => agent.project === project);
  const ids = new Set(agents.map(({ id }) => id));
  return {
    ...room,
    agents,
    alerts: room.alerts.filter(({ agentIds }) => agentIds.some((id) => ids.has(id))),
    bricks: room.bricks.filter(({ agentId }) => ids.has(agentId)),
  };
}

/** Who waits for an answer, after the one that is selected. */
export function nextAsking(agents: Room['agents'], selectedId: string | null): string | undefined {
  const waiting = agents.filter(({ state }) => state === 'asking');
  const at = waiting.findIndex(({ id }) => id === selectedId);
  return waiting[(at + 1) % waiting.length]?.id;
}
