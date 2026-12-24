import { motion } from 'motion/react';
import type { CSSProperties } from 'react';

import type { Alert, Agent } from '../../shared/types.ts';
import type { FloorPlan } from '../scene/floors.ts';
import { useLanguage } from '../i18n/language.tsx';
import { IconButton } from './icon-button.tsx';

interface Props {
  floors: FloorPlan[];
  agents: Agent[];
  alerts: Alert[];
  /** The floor that is open, or null while the building is closed. */
  level: number | null;
  onLevel: (level: number) => void;
  /** The camera goes up or down as long as a button is held. 0 ends it. */
  onLift: (way: number) => void;
}

/** You are needed, something is wrong, work is under way, or nothing of that. */
function stateOf({ agentIds }: FloorPlan, agents: Agent[], alerts: Alert[]): string {
  const crew = agents.filter(({ id }) => agentIds.includes(id));
  if (crew.some(({ state }) => state === 'asking')) return 'asking';
  if (alerts.some(({ agentIds: who }) => who.some((id) => agentIds.includes(id)))) return 'trouble';
  return crew.some(({ state }) => state === 'working') ? 'working' : 'quiet';
}

/** The buttons of the lift: one for every floor, with the highest on top. */
export function LiftPanel({ floors, agents, alerts, level, onLevel, onLift }: Props) {
  const { t } = useLanguage();
  const buttons = [
    { key: 'lobby', label: t('lift.lobby'), state: 'quiet' },
    ...floors.map((floor) => ({
      key: floor.key,
      label: floor.part > 1 ? `${floor.name} ${floor.part}` : floor.name,
      state: stateOf(floor, agents, alerts),
    })),
  ];
  const arrow = (icon: 'up' | 'down', way: number) => (
    <IconButton
      icon={icon}
      className="lift-arrow"
      label={t(`lift.${icon}`)}
      onPointerDown={({ currentTarget, pointerId }) => {
        currentTarget.setPointerCapture(pointerId);
        onLift(way);
      }}
      onLostPointerCapture={() => onLift(0)}
      onKeyDown={({ key }) => (key === 'Enter' || key === ' ') && onLift(way)}
      onKeyUp={() => onLift(0)}
      onBlur={() => onLift(0)}
      onContextMenu={(event) => event.preventDefault()}
    />
  );
  return (
    <nav className="lift" aria-label={t('lift.label')}>
      {arrow('up', 1)}
      <ol>
        {buttons.map(({ key, label, state }, i) => (
          <li key={key} style={{ '--i': i } as CSSProperties}>
            <button
              type="button"
              data-state={state}
              aria-current={i === level ? 'true' : undefined}
              aria-label={`${i}, ${label}`}
              onClick={() => onLevel(i)}
            >
              {i === level && (
                <motion.i
                  layoutId="here"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <b>{i || 'L'}</b>
              <span>{label}</span>
            </button>
          </li>
        ))}
      </ol>
      {arrow('down', -1)}
    </nav>
  );
}
