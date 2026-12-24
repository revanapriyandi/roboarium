import { useMemo, useState } from 'react';

import type { City } from '../../shared/city.ts';
import type { Room } from '../../shared/types.ts';
import { useLanguage } from '../i18n/language.tsx';
import type { Meeting } from '../scene/meeting.ts';
import type { Shown } from '../scene/shown.ts';
import { createPlanner } from '../scene/floors.ts';

interface Given {
  room: Room;
  /** Nothing to show before the first word of the server. */
  isReady: boolean;
  city: City;
  isStranger: boolean;
  meeting: Meeting | null;
}

/** What the scene shows, and who works on which floor of it. */
export function useShown({ room, isReady, city, isStranger, meeting }: Given) {
  const { t } = useLanguage();
  // Remembers who works where.
  const [planOf] = useState(createPlanner);
  const plan = useMemo(() => planOf(room), [planOf, room]);
  const shown = useMemo<Shown | null>(() => {
    if (!isReady) return null;
    const around = { self: city.self, neighbours: city.others };
    const labels = {
      start: t('mark.start'),
      enter: t('mark.enter'),
      leave: t('mark.leave'),
      lift: t('mark.lift'),
      stairs: t('mark.stairs'),
      desk: t('mark.desk'),
      meeting: t('mark.meeting'),
      locked: t('mark.locked'),
      guard: {
        demand: t('card.demand'),
        scan: t('card.scan'),
        welcome: t('card.welcome'),
        refuse: t('card.refuse'),
        angry: t('card.angry'),
        card: t('card.name'),
      },
    };
    return { room, plan, pass: room.building, ...around, isStranger, meeting, labels };
  }, [room, isReady, plan, city, isStranger, meeting, t]);
  return { plan, shown };
}
