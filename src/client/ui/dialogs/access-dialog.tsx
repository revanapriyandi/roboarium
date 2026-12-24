import type { Room } from '../../../shared/types.ts';
import { api } from '../../data/api.ts';
import { useAction } from '../../data/use-action.ts';
import { useLanguage } from '../../i18n/language.tsx';
import type { FloorPlan } from '../../scene/floors.ts';
import { AccessCard } from '../access-card.tsx';
import { Dialog } from './dialog.tsx';

interface Props {
  room: Room;
  floors: FloorPlan[];
  onClose: () => void;
}

/** The card that the guard checks, and everybody else who may come in. */
export function AccessDialog({ room, floors, onClose }: Props) {
  const { t } = useLanguage();
  const { isBusy, error, run } = useAction();
  const { building, guests, agents, isWatchOnly, isMine } = room;
  return (
    <Dialog title={t('bar.access')} onClose={onClose}>
      <AccessCard
        building={building}
        isGuest={isWatchOnly === true && !isMine}
        floors={floors}
        agents={agents}
      />
      {guests && (
        <>
          <h3>{t('access.guests')}</h3>
          {guests.length ? (
            <ul className="accounts">
              {guests.map(({ key, name }) => (
                <li key={key}>
                  <strong>{name}</strong>
                  <button
                    type="button"
                    className="button danger"
                    disabled={isBusy}
                    onClick={() => void run(() => api.removeGuest(key))}
                  >
                    {t('access.remove')}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t('access.none')}</p>
          )}
          <p>{t('access.how')}</p>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </Dialog>
  );
}
