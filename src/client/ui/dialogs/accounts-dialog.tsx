import { type FormEvent, useState } from 'react';

import type { Account } from '../../../shared/types.ts';
import { api } from '../../data/api.ts';
import { useAction } from '../../data/use-action.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Dialog } from './dialog.tsx';

export function AccountsDialog({
  accounts,
  onClose,
}: {
  accounts: Account[];
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const { isBusy, error, run } = useAction();
  const [name, setName] = useState('');
  const [isOpened, setIsOpened] = useState(false);

  const signIn = async (work: () => Promise<unknown>): Promise<void> => {
    if (await run(work)) setIsOpened(true);
  };
  const add = (event: FormEvent): void => {
    event.preventDefault();
    void signIn(() => api.addAccount(name)).then(() => setName(''));
  };
  return (
    <Dialog title={t('accounts.title')} onClose={onClose}>
      <p>{t('accounts.text')}</p>
      <ul className="accounts">
        {accounts.map(({ id, name: label, plan, isReady }) => (
          <li key={id}>
            <span>
              <strong>{label}</strong>
              <small>
                {t(isReady ? 'accounts.ready' : 'accounts.notReady')}
                {plan && `, ${plan}`}
              </small>
            </span>
            {!isReady && (
              <button
                type="button"
                className="button"
                disabled={isBusy}
                onClick={() => void signIn(() => api.signIn(id))}
              >
                {t('accounts.signIn')}
              </button>
            )}
          </li>
        ))}
      </ul>
      <form className="add-account" onSubmit={add}>
        <label className="field">
          <span>{t('accounts.name')}</span>
          <input
            value={name}
            maxLength={30}
            onChange={({ target }) => setName(target.value)}
            required
          />
        </label>
        <button className="button primary" disabled={isBusy || !name.trim()}>
          {t('accounts.add')}
        </button>
      </form>
      {isOpened && <p role="status">{t('accounts.opened')}</p>}
      {error && <p role="alert">{error}</p>}
    </Dialog>
  );
}
