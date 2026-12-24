import type { Agent, State } from '../../shared/types.ts';

/** Whoever needs somebody comes first. */
const ORDER: State[] = ['asking', 'working', 'watching', 'idle', 'stopped', 'done'];

export interface Team {
  lead: Agent;
  helpers: Agent[];
}

const byNeed = (a: Agent, b: Agent): number =>
  ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || a.startedAt - b.startedAt;

/** Everybody with those who work for them, also the helpers of helpers. */
export function teamsOf(agents: Agent[]): Team[] {
  const all = new Map(agents.map((agent) => [agent.id, agent]));
  const teams = new Map<string, Team>();
  const leadOf = (agent: Agent): Agent => {
    const seen = new Set<string>();
    let lead = agent;
    while (lead.parentId && all.has(lead.parentId) && !seen.has(lead.id)) {
      seen.add(lead.id);
      lead = all.get(lead.parentId)!;
    }
    return lead;
  };
  for (const agent of agents) {
    const lead = leadOf(agent);
    const team = teams.get(lead.id) ?? { lead, helpers: [] };
    teams.set(lead.id, team);
    if (agent !== lead) team.helpers.push(agent);
  }
  const first = ({ lead, helpers }: Team): Agent => [lead, ...helpers].sort(byNeed)[0]!;
  return [...teams.values()]
    .map(({ lead, helpers }) => ({ lead, helpers: helpers.sort(byNeed) }))
    .sort((a, b) => byNeed(first(a), first(b)));
}
