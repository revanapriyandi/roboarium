// Who works on which floor. A project has a floor of its own, and more of them when it grows.
import type { Agent, Room } from '../../shared/types.ts';

/** Desks on a floor, and offices for those who lead or have a role of their own. */
export const SEATS = 10;
export const OFFICES = 3;

export interface FloorPlan {
  key: string;
  path: string;
  name: string;
  /** From 1 upwards, for a project with several floors. */
  part: number;
  agentIds: string[];
}

export interface HousePlan {
  /** From the first floor upwards. The lobby below belongs to nobody. */
  floors: FloorPlan[];
  /** Somebody needs an office, so the building is wider. */
  hasWing: boolean;
}

type People = Pick<Room, 'agents' | 'projects'>;

/** Whoever leads others, and whoever was set up for a role of its own. */
export function chiefsOf(agents: Agent[]): Set<string> {
  const leads = new Set(agents.map(({ parentId }) => parentId));
  return new Set(agents.filter(({ id, role }) => leads.has(id) || role).map(({ id }) => id));
}

interface Floor {
  key: string;
  path: string;
  ids: Set<string>;
}

/** Remembers who works where, so that nobody moves because somebody else came or went. */
export function createPlanner(): (people: People) => HousePlan {
  let floors: Floor[] = [];
  let count = 0;

  return ({ agents, projects }) => {
    const chiefs = chiefsOf(agents);
    const pathOf = new Map(agents.map(({ id, project }) => [id, project]));
    for (const { path, ids } of floors) {
      for (const id of ids) if (pathOf.get(id) !== path) ids.delete(id);
    }
    const hasPlace = ({ ids }: Floor, id: string): boolean => {
      const inOffices = Math.min([...ids].filter((one) => chiefs.has(one)).length, OFFICES);
      return ids.size - inOffices < SEATS || (chiefs.has(id) && inOffices < OFFICES);
    };
    for (const { id, project: path } of agents) {
      const own = floors.filter((floor) => floor.path === path);
      if (own.some(({ ids }) => ids.has(id))) continue;
      let floor = own.find((one) => hasPlace(one, id));
      if (!floor) {
        floor = { key: `${path}#${++count}`, path, ids: new Set() };
        // Right above the others of the project, or on top of the building.
        const last = own.length ? floors.indexOf(own.at(-1)!) : floors.length - 1;
        floors.splice(last + 1, 0, floor);
      }
      floor.ids.add(id);
    }
    floors = floors.filter(({ ids }) => ids.size);

    const parts = new Map<string, number>();
    return {
      hasWing: chiefs.size > 0,
      floors: floors.map(({ key, path, ids }) => {
        const part = (parts.get(path) ?? 0) + 1;
        parts.set(path, part);
        const name = projects.find((project) => project.path === path)?.name ?? path;
        return { key, path, name, part, agentIds: [...ids] };
      }),
    };
  };
}
