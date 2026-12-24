import type { CSSProperties } from 'react';

import type { Agent, State } from '../../shared/types.ts';
import { actionText } from '../i18n/format.ts';
import { type Translate, useLanguage } from '../i18n/language.tsx';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-shapes.ts';
import { Portrait } from './portrait.tsx';

const ICONS: Record<Exclude<State, 'working'>, IconName> = {
  watching: 'delegate',
  asking: 'ask',
  idle: 'sleep',
  done: 'done',
  stopped: 'stop',
};

export const doing = ({ state, now }: Agent, t: Translate): string =>
  state === 'working' ? actionText(now, t) : t(`state.${state}`);

interface Props {
  agent: Agent;
  isLead: boolean;
  isSelected: boolean;
  onSelect: (id: string | null) => void;
  /** Points at somebody, or at nobody any more. */
  onPoint: (id: string, tile: HTMLElement | null) => void;
}

/** A face in a ring. The ring closes as the work gets done. Whoever leads has their name beside it. */
export function CrewFace({ agent, isLead, isSelected, onSelect, onPoint }: Props) {
  const { t } = useLanguage();
  const { id, name, state, now, todos } = agent;
  const progress = todos.total > 0 && t('panel.progress', { done: todos.done, total: todos.total });
  const style = { '--share': todos.total ? todos.done / todos.total : 0 } as CSSProperties;
  return (
    <button
      type="button"
      className="crew-member"
      data-state={state}
      aria-pressed={isSelected}
      aria-label={[name, doing(agent, t), progress].filter(Boolean).join(', ')}
      onClick={() => onSelect(isSelected ? null : id)}
      onPointerEnter={({ currentTarget }) => onPoint(id, currentTarget)}
      onPointerLeave={() => onPoint(id, null)}
      onFocus={({ currentTarget }) => onPoint(id, currentTarget)}
      onBlur={() => onPoint(id, null)}
    >
      <span className="crew-ring" style={style}>
        <Portrait id={id} isLead={!agent.parentId} size={isLead ? 30 : 23} />
        <span className="crew-badge">
          <Icon name={state === 'working' ? now.verb : ICONS[state]} size={isLead ? 11 : 9} />
        </span>
      </span>
      {isLead && (
        <span className="crew-text">
          <strong>{name}</strong>
          <span>{doing(agent, t)}</span>
        </span>
      )}
    </button>
  );
}
