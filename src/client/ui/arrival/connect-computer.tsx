import { useEffect, useState } from 'react';

import { goHome, offerPairing } from '../../data/members.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Icon } from '../icon.tsx';
import { NoticeLinks } from '../notice-links.tsx';

/** As long as the server keeps a pairing, and a little less. */
const FRESH = 14 * 60_000;

/** One command brings the computer in. Until it runs, the page waits for it. */
export function ConnectComputer({ hasRoom }: { hasRoom: boolean }) {
  const { t } = useLanguage();
  const [secret, setSecret] = useState('');
  const [round, setRound] = useState(0);
  const [isCopied, setIsCopied] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => {
    const stop = new AbortController();
    const start = async (): Promise<void> => {
      const offer = await offerPairing(stop.signal);
      if (stop.signal.aborted) return void offer.done.catch(() => undefined);
      setSecret(offer.secret);
      setHasFailed(false);
      setIsCopied(false);
      goHome(await offer.done);
    };
    start().catch(() => stop.signal.aborted || setHasFailed(true));
    const timer = setTimeout(() => setRound((was) => was + 1), FRESH);
    return () => {
      stop.abort();
      clearTimeout(timer);
    };
  }, [round]);
  const command = `npx roboarium connect --relay ${location.origin} --pair ${secret}`;
  const copy = async (): Promise<void> => {
    await navigator.clipboard.writeText(command);
    setIsCopied(true);
  };
  return (
    <>
      <h2>{t('pair.title')}</h2>
      <p>{t(hasRoom ? 'pair.again' : 'pair.text')}</p>
      <div className="command">
        <code>{secret ? command : '…'}</code>
        <button
          type="button"
          className="button primary"
          disabled={!secret}
          onClick={() => void copy()}
        >
          <Icon name={isCopied ? 'check' : 'copy'} />
          {t(isCopied ? 'pair.copied' : 'pair.copy')}
        </button>
      </div>
      {hasFailed ? (
        <p role="alert">
          {t('pair.failed')}{' '}
          <button type="button" className="button" onClick={() => setRound(round + 1)}>
            {t('pair.retry')}
          </button>
        </p>
      ) : (
        <p className="waiting" role="status">
          {t('pair.waiting')}
        </p>
      )}
      <small>{t('pair.private')}</small>
      <ul className="pair-facts">
        <li>
          <Icon name="eye" />
          {t('pair.sees')}
        </li>
        <li>
          <Icon name="lock" />
          {t('pair.stays')}
        </li>
        <li>
          <Icon name="alarm" />
          {t('pair.allowed')}
        </li>
      </ul>
      <small>
        <NoticeLinks />
      </small>
    </>
  );
}
