import type { Room } from '../../../shared/types.ts';
import { useLanguage } from '../../i18n/language.tsx';
import type { FloorPlan } from '../../scene/floors.ts';
import { Icon } from '../icon.tsx';
import { Portrait } from '../portrait.tsx';
import { Dialog } from './dialog.tsx';

interface Props {
  room: Room;
  floors: FloorPlan[];
  level: number | null;
  /** The buttons in the lift, and not the desk in the lobby. */
  isLift: boolean;
  onLevel: (level: number) => void;
  onClose: () => void;
}

/** What the reception knows: every floor, who works there, and who waits for you. */
export function DirectoryDialog({ room, floors, level: here, isLift, onLevel, onClose }: Props) {
  const { t } = useLanguage();
  return (
    <Dialog title={t(isLift ? 'lift.where' : 'desk.title')} onClose={onClose}>
      {!isLift && <p>{t('desk.text')}</p>}
      <ol className="directory">
        {floors
          .map((floor, i) => ({ floor, level: i + 1 }))
          .reverse()
          .map(({ floor: { key, name, part, agentIds }, level }) => {
            const crew = room.agents.filter(({ id }) => agentIds.includes(id));
            const waiting = crew.filter(({ state }) => state === 'asking').length;
            return (
              <li key={key}>
                <button type="button" disabled={level === here} onClick={() => onLevel(level)}>
                  <b>{level}</b>
                  <span>
                    <strong>{part > 1 ? `${name} ${part}` : name}</strong>
                    <small>
                      {waiting
                        ? t('desk.waiting', { count: waiting })
                        : t('access.agents', { count: crew.length })}
                    </small>
                  </span>
                  <span className="directory-faces">
                    {crew.slice(0, 4).map(({ id, parentId }) => (
                      <Portrait key={id} id={id} isLead={!parentId} size={24} />
                    ))}
                  </span>
                  <Icon name="lift" />
                </button>
              </li>
            );
          })}
        {isLift && (
          <li>
            <button type="button" disabled={here === 0} onClick={() => onLevel(0)}>
              <b>L</b>
              <span>
                <strong>{t('lift.lobby')}</strong>
              </span>
            </button>
          </li>
        )}
      </ol>
    </Dialog>
  );
}
