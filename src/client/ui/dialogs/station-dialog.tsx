import type { Agent, Room } from '../../../shared/types.ts';
import { actionText } from '../../i18n/format.ts';
import { useLanguage } from '../../i18n/language.tsx';
import type { StationName } from '../../scene/stations.ts';
import { Portrait } from '../portrait.tsx';
import { Dialog } from './dialog.tsx';

type Shelf = Exclude<StationName, 'coffee'>;

interface Props {
  name: Shelf;
  room: Room;
  /** Who works on this floor. */
  agentIds: string[];
  onSelect: (id: string) => void;
  onClose: () => void;
}

const FILES = 40;

/** What the shelves, the whiteboard, the servers or the devices of a floor know. */
export function StationDialog({ name, room, agentIds, onSelect, onClose }: Props) {
  const { t } = useLanguage();
  const crew = room.agents.filter(({ id }) => agentIds.includes(id));
  const line = ({ now, todos, tests, state }: Agent): string | null => {
    if (name === 'plans') return todos.total ? t('panel.progress', todos) : null;
    if (name === 'tests') return tests ? t('panel.tests', { ...tests }) : null;
    return state === 'working' && now.kind !== 'think' ? actionText(now, t) : null;
  };
  const rows =
    name === 'files'
      ? room.bricks
          .filter(({ agentId }) => agentIds.includes(agentId))
          .slice(-FILES)
          .reverse()
          .map(({ path, full, count, agentId }) => ({
            key: full,
            id: agentId,
            title: path,
            text: t('panel.times', { count }),
          }))
      : crew.flatMap((agent) => {
          const text = line(agent);
          return text ? [{ key: agent.id, id: agent.id, title: agent.name, text }] : [];
        });
  return (
    <Dialog title={t(`station.${name}`)} onClose={onClose}>
      {rows.length ? (
        <ul className="directory">
          {rows.map(({ key, id, title, text }) => (
            <li key={key}>
              <button type="button" onClick={() => onSelect(id)}>
                <Portrait id={id} isLead={!crew.find((one) => one.id === id)?.parentId} size={34} />
                <span>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>{t('station.empty')}</p>
      )}
    </Dialog>
  );
}
