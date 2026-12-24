import { type FormEvent, useState } from 'react';

import type { Account, Agent } from '../../../shared/types.ts';
import { api, type Mode } from '../../data/api.ts';
import { useAction } from '../../data/use-action.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { AccountSelect } from '../account-select.tsx';
import { Icon } from '../icon.tsx';
import { ModeSelect } from '../mode-select.tsx';
import { Unreachable } from './unreachable.tsx';

interface Props {
  agent: Agent;
  accounts: Account[];
  onSent: (text: string) => void;
  /** A message can start a new session. The panel then follows it. */
  onStarted: (id: string) => void;
  onConnect: () => void;
}

export function MessageForm({ agent, accounts, onSent, onStarted, onConnect }: Props) {
  const { t } = useLanguage();
  const { isBusy, error, run } = useAction();
  const [text, setText] = useState('');
  const [mode, setMode] = useState<Mode>('edit');
  const [account, setAccount] = useState(agent.account ?? '');
  const { id, reach, tool, parentId, isStopping } = agent;
  const isResume = reach.message === 'resume';
  const canChoose = isResume && tool === 'claude' && !parentId;
  const usable = accounts.filter(
    (one) => one.tool === tool && (one.isReady || one.id === agent.account),
  );
  const isTakeOver = canChoose && account !== agent.account && Boolean(account);

  const send = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    const sent = await run(() =>
      isTakeOver ? api.takeOver(id, account, text, mode) : api.message(id, text, mode),
    );
    if (!sent) return;
    onSent(text);
    setText('');
    if (sent.id !== id) onStarted(sent.id);
  };

  const stop = reach.stop && (
    <button
      type="button"
      className="button danger"
      disabled={isBusy || isStopping}
      onClick={() => void run(() => api.stop(id))}
    >
      <Icon name="stop" size={16} />
      {t('message.stop')}
    </button>
  );
  if (!reach.message) {
    return (
      <Unreachable why={reach.why} onConnect={onConnect} error={error}>
        {stop}
      </Unreachable>
    );
  }
  const action = isTakeOver ? 'takeOver' : isResume ? 'resumeSend' : 'send';
  return (
    <form className="message" onSubmit={(event) => void send(event)}>
      {isResume && (
        <div className="row">
          <ModeSelect value={mode} onChange={setMode} />
          {canChoose && <AccountSelect accounts={usable} value={account} onChange={setAccount} />}
        </div>
      )}
      {isTakeOver && <p>{t('message.takeOverHint')}</p>}
      <textarea
        rows={2}
        value={text}
        aria-label={t('message.label')}
        placeholder={t(isResume ? 'message.resume' : 'message.now')}
        onChange={({ target }) => setText(target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.currentTarget.form?.requestSubmit();
        }}
        required
      />
      {error && <p role="alert">{error}</p>}
      <div className="row">
        {stop}
        <button className="button primary" disabled={isBusy || !text.trim()}>
          <Icon name={isTakeOver ? 'takeover' : 'send'} size={16} />
          {t(`message.${action}`)}
        </button>
      </div>
    </form>
  );
}
