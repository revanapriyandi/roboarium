// Gives every project a workshop on a lot of its own, and keeps it there.
import { Box3, type Group, type Ray, Vector3 } from 'three';

import type { Room } from '../../shared/types.ts';
import type { Palette } from './palette.ts';
import { createSite, type Moment, type Site, type SitePart } from './site.ts';
import { LOTS } from './world/lots.ts';

export type RoomPart = Pick<Room, 'agents' | 'alerts' | 'bricks' | 'projects'>;

/** Before the first agent arrives, one workshop stands open and empty. */
const NOBODY = '';

function partOf(room: RoomPart, path: string, name: string): SitePart {
  const agents = room.agents.filter(({ project }) => project === path);
  const ids = new Set(agents.map(({ id }) => id));
  return {
    name,
    agents,
    alerts: room.alerts.filter(({ agentIds }) => agentIds.some((id) => ids.has(id))),
    bricks: room.bricks.filter(({ agentId }) => ids.has(agentId)),
  };
}

export function createSites(parent: Group, palette: Palette, isCalm: boolean) {
  const sites = new Map<string, { site: Site; lot: number }>();
  const all = (): Site[] => [...sites.values()].map(({ site }) => site);

  const open = (path: string): Site | null => {
    const known = sites.get(path);
    if (known) return known.site;
    const taken = new Set([...sites.values()].map(({ lot }) => lot));
    const lot = LOTS.findIndex((_, i) => !taken.has(i));
    if (lot < 0) return null;
    const site = createSite(LOTS[lot]!, palette, isCalm);
    parent.add(site.root);
    sites.set(path, { site, lot });
    return site;
  };

  const close = (path: string): void => {
    const { site } = sites.get(path)!;
    parent.remove(site.root);
    site.dispose();
    sites.delete(path);
  };

  return {
    all,
    show: (room: RoomPart): void => {
      const wanted = room.projects.length ? room.projects : [{ path: NOBODY, name: '' }];
      for (const path of [...sites.keys()]) {
        if (!wanted.some((project) => project.path === path)) close(path);
      }
      for (const { path, name } of wanted) open(path)?.show(partOf(room, path, name));
    },
    tick: (moment: Moment): void => {
      for (const site of all()) site.tick(moment);
    },
    isTaken: (lot: number): boolean => [...sites.values()].some((entry) => entry.lot === lot),
    whereIs: (id: string): Vector3 | null => {
      for (const site of all()) {
        const place = site.whereIs(id);
        if (place) return place;
      }
      return null;
    },
    /** The middle of the closed house that is hit first. */
    houseAt: (ray: Ray): Vector3 | null => {
      const at = new Vector3();
      const hits = all().flatMap((site) => {
        const middle = site.root.position;
        const house = new Box3().setFromCenterAndSize(
          middle.clone().setY(site.height() / 2),
          new Vector3(20.9, site.height(), 14.9),
        );
        const isHit = site.isClosed() && ray.intersectBox(house, at);
        return isHit ? [{ middle, distance: at.distanceTo(ray.origin) }] : [];
      });
      return hits.sort((a, b) => a.distance - b.distance)[0]?.middle ?? null;
    },
    /** The middle of the workshop that is closest. */
    nearestTo: (point: Vector3): Vector3 | null =>
      all()
        .map(({ root }) => root.position)
        .sort((a, b) => a.distanceTo(point) - b.distanceTo(point))[0] ?? null,
    /** The middle of a workshop. */
    middleOf: (path: string): Vector3 | null => sites.get(path)?.site.root.position ?? null,
  };
}
