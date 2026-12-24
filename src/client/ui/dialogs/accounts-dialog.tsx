import { type FormEvent, useState } from 'react';

import type { Account, Tool } from '../../../shared/types.ts';
import { api } from '../../data/api.ts';
import { useAction } from '../../data/use-action.ts';
import { toolName } from '../../i18n/format.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Select } from '../select.tsx';
import { Dialog } from './dialog.tsx';

interface Props {
  accounts: Account[];
  onClose: () => void;
}

/** The accounts of the AI tools on this computer. That of a hosted Roboarium is somewhere else. */
export function AccountsDialog({ accounts, onClose }: Props) {
  const { t } = useLanguage();
  const { isBusy, error, run } = useAction();
  const tools = [...new Set(accounts.map(({ tool }) => tool))];
  const [chosen, setChosen] = useState<Tool>();
  const [name, setName] = useState('');
  const [isOpened, setIsOpened] = useState(false);
  const tool = chosen ?? tools[0];

  const signIn = async (work: () => Promise<unknown>): Promise<void> => {
    if (await run(work)) setIsOpened(true);
  };
  const add = (event: FormEvent): void => {
    event.preventDefault();
    if (tool) void signIn(() => api.addAccount(tool, name)).then(() => setName(''));
  };
  return (
    <Dialog title={t('accounts.title')} onClose={onClose}>
      <p>{t(tool ? 'accounts.text' : 'task.noTool')}</p>
      {tools.map((one) => (
        <section key={one}>
          <h3>{toolName(one, t)}</h3>
          <ul className="accounts">
            {accounts
              .filter((account) => account.tool === one)
              .map(({ id, name: label, plan, isReady }) => (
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
        </section>
      ))}
      {tool && (
        <form onSubmit={add}>
          <div className="fields">
            <Select
              label={t('accounts.tool')}
              value={tool}
              choices={tools.map((one) => ({ value: one, label: toolName(one, t) }))}
              onChange={setChosen}
            />
            <label className="field">
              <span>{t('accounts.name')}</span>
              <input
                value={name}
                maxLength={30}
                onChange={({ target }) => setName(target.value)}
                required
              />
            </label>
          </div>
          <button className="button primary" disabled={isBusy || !name.trim()}>
            {t('accounts.add')}
          </button>
        </form>
      )}
      {isOpened && <p role="status">{t('accounts.opened')}</p>}
      {error && <p role="alert">{error}</p>}
      {tool && <small>{t('accounts.others')}</small>}
    </Dialog>
  );
}
