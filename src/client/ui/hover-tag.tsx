import type { Agent } from '../../shared/types.ts';
import { actionText } from '../i18n/format.ts';
import { useLanguage } from '../i18n/language.tsx';
import type { Hit } from '../scene/pointer.ts';

export interface Hovered {
  hit: Hit;
  x: number;
  y: number;
}

/** What is under the mouse: a robot with its work, a guard, or a file of the tower. */
export function HoverTag({
  hovered: { hit, x, y },
  agents,
}: {
  hovered: Hovered;
  agents: Agent[];
}) {
  const { t } = useLanguage();
  if (!hit) return null;
  const isGuard = 'guard' in hit;
  const id = isGuard ? '' : 'agentId' in hit ? hit.agentId : hit.brick.agentId;
  const agent = agents.find((one) => one.id === id);
  const isRight = x > window.innerWidth / 2;
  const style = {
    top: y + 14,
    ...(isRight ? { right: window.innerWidth - x + 12 } : { left: x + 14 }),
  };
  if ('brick' in hit) {
    const { path, count } = hit.brick;
    return (
      <div className="hover-tag" style={style}>
        <strong>{path}</strong>
        <span>
          {agent && `${agent.name}, `}
          {t('panel.times', { count })}
        </span>
      </div>
    );
  }
  if (isGuard) {
    return (
      <div className="hover-tag" style={style}>
        <strong>{t('guard.name')}</strong>
        <span>{t(`guard.${hit.guard}`)}</span>
      </div>
    );
  }
  if (!agent) return null;
  const isWorking = agent.state === 'working';
  return (
    <div className="hover-tag" style={style}>
      <strong>{agent.name}</strong>
      <span>{isWorking ? actionText(agent.now, t) : t(`state.${agent.state}`)}</span>
    </div>
  );
}
