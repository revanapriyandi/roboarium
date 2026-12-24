import { type FormEvent, useState } from 'react';

import { buildingName, type Me } from '../../../shared/account.ts';
import { members } from '../../data/members.ts';
import { useAction } from '../../data/use-action.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { AccessCard } from '../access-card.tsx';

interface Props {
  before: string;
  onDone: (me: Me) => void;
}

/** What is typed stands on the card at once, as it will at the door. */
export function NameBuilding({ before, onDone }: Props) {
  const { t } = useLanguage();
  const { isBusy, error, run } = useAction();
  const [name, setName] = useState(before);
  const save = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    const me = await run(() => members.nameBuilding(name));
    if (me) onDone(me);
  };
  return (
    <form onSubmit={(event) => void save(event)}>
      <AccessCard building={name.trim() || t('name.empty')} isGuest={false} />
      <label className="field">
        <span>{t('name.label')}</span>
        <input
          value={name}
          maxLength={32}
          autoFocus
          autoComplete="off"
          onChange={({ target }) => setName(target.value)}
        />
      </label>
      <small>{t('name.text')}</small>
      {error && <p role="alert">{error}</p>}
      <button className="button primary" disabled={isBusy || !buildingName(name)}>
        {t('name.save')}
      </button>
    </form>
  );
}
