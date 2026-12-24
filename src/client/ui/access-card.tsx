import type { PointerEvent } from 'react';

import type { Agent } from '../../shared/types.ts';
import { useLanguage } from '../i18n/language.tsx';
import type { FloorPlan } from '../scene/floors.ts';
import { Icon } from './icon.tsx';

const [COLUMNS, MOST] = [6, 7];
const [WIDE, HIGH] = [15, 17]; // of one window with its frame

/** Your building as it stands in the city: a row for every floor, and light where somebody works. */
function Facade({
  floors,
  agents,
}: {
  floors: Pick<FloorPlan, 'key' | 'agentIds'>[];
  agents: Pick<Agent, 'id' | 'state'>[];
}) {
  const states = new Map(agents.map(({ id, state }) => [id, state]));
  const rows = floors.slice(0, MOST).reverse();
  const [wide, high] = [COLUMNS * WIDE + 13, (rows.length + 1) * HIGH + 9];
  return (
    <svg className="card-house" viewBox={`0 0 ${wide} ${high + 26}`} aria-hidden="true">
      <path
        className="card-helmet"
        d={`M8 27a${wide / 2 - 8} 25 0 0 1 ${wide - 16} 0zM2 25h${wide - 4}v3H2z`}
      />
      <rect className="card-wall" x="4" y="28" width={wide - 8} height={high - 2} rx="3" />
      {rows.map(({ key, agentIds }, row) =>
        Array.from({ length: COLUMNS }, (_, i) => {
          // Spread over the floor, and always the same for the same place.
          const state = states.get(agentIds[(i * 5 + row) % COLUMNS] ?? '');
          return (
            <rect
              key={`${key}/${i}`}
              className="card-window"
              data-state={state}
              x={9 + i * WIDE}
              y={34 + row * HIGH}
              width="10"
              height="11"
              rx="2"
            />
          );
        }),
      )}
      <rect className="card-door" x={wide / 2 - 9} y={high + 11} width="18" height="15" rx="2" />
    </svg>
  );
}

/** Leans towards the pointer, as a card in a hand does. */
const lean = ({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>): void => {
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty('--x', String((clientX - left) / width - 0.5));
  currentTarget.style.setProperty('--y', String((clientY - top) / height - 0.5));
};
const rest = ({ currentTarget }: PointerEvent<HTMLElement>): void => {
  currentTarget.style.setProperty('--x', '0');
  currentTarget.style.setProperty('--y', '0');
};

/** Before anybody works there. */
const MODEL = {
  floors: ['c', 'b', 'a'].map((key, i) => ({
    key,
    agentIds: ['x', '', i % 2 ? 'x' : '', '', 'x'],
  })),
  agents: [{ id: 'x', state: 'working' as const }],
};

interface Props {
  building: string;
  isGuest: boolean;
  /** Both are left out while there is only a name. */
  floors?: FloorPlan[];
  agents?: Agent[];
}

/** The card that the guard checks at the door. */
export function AccessCard({ building, isGuest, floors, agents }: Props) {
  const { t } = useLanguage();
  return (
    <div className="card-hand" onPointerMove={lean} onPointerLeave={rest}>
      <div className="card" data-guest={isGuest || undefined}>
        <div className="card-brand">
          <img src="/favicon.svg" alt="" width="30" height="30" />
          Roboarium
        </div>
        <Facade floors={floors ?? MODEL.floors} agents={agents ?? MODEL.agents} />
        <div className="card-about">
          <span className="card-chip">
            <Icon name="signal" size={26} />
          </span>
          <strong>{building}</strong>
          <span>{t(isGuest ? 'access.guest' : 'access.owner')}</span>
          {floors && agents && (
            <small>
              {t('access.floors', { count: floors.length })},{' '}
              {t('access.agents', { count: agents.length })}
            </small>
          )}
        </div>
      </div>
    </div>
  );
}
