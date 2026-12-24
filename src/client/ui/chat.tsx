import { type FormEvent, useEffect, useRef, useState } from 'react';

import { LONGEST, type Said } from '../../shared/city.ts';
import type { Crowd } from '../data/crowd.ts';
import { useShortcuts } from '../data/use-shortcuts.ts';
import { useLanguage } from '../i18n/language.tsx';
import { Icon } from './icon.tsx';

const KEPT = 40;
/** So long the last words stay in view while the chat is closed. */
const FRESH = 9000;
/** From here on it says how many letters are left. */
const SCARCE = 40;

const timeOf = (at: number): string =>
  new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/**
 * What people on the street around the same building say. Nothing of it is kept anywhere.
 * Everything in it works with the keyboard, and new words are read out, open or closed.
 */
export function Chat({ crowd }: { crowd: Crowd }) {
  const { t } = useLanguage();
  const [lines, setLines] = useState<Said[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isFresh, setIsFresh] = useState(false);
  const [missed, setMissed] = useState(0);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<'chat.inside' | 'chat.slow' | 'chat.lost' | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    let timer = 0;
    const stop = crowd.onSaid((said) => {
      setLines((was) => [...was.slice(1 - KEPT), said]);
      setMissed((was) => was + 1);
      setIsFresh(true);
      clearTimeout(timer);
      timer = window.setTimeout(() => setIsFresh(false), FRESH);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [crowd]);
  useEffect(() => {
    // The focus goes in with whoever opens it, and back to where it came from.
    if (isOpen) field.current?.focus();
    else if (wasOpen.current) opener.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);
  useEffect(() => {
    // Also when a phone was turned, as the list is lower then.
    const showLast = (): void => list.current?.scrollTo({ top: list.current.scrollHeight });
    showLast();
    window.addEventListener('resize', showLast);
    return () => window.removeEventListener('resize', showLast);
  }, [lines, isOpen]);
  const open = (): void => {
    setMissed(0);
    setIsOpen(true);
  };
  const close = (): void => {
    setMissed(0);
    setIsFresh(false);
    setIsOpen(false);
  };
  useShortcuts({ Enter: open });

  const send = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!text.trim()) return;
    const status = await crowd.say(text).catch(() => 0);
    const known = { 204: null, 409: 'chat.inside', 429: 'chat.slow' } as const;
    setProblem(status in known ? known[status as keyof typeof known] : 'chat.lost');
    if (status === 204) setText('');
    field.current?.focus();
  };
  const mute = (id: string): void => {
    crowd.mute(id);
    setLines((was) => was.filter((line) => line.id !== id));
    field.current?.focus();
  };
  const nameOf = ({ id, name }: Said): string =>
    id === crowd.me() ? t('chat.you') : (name ?? t('chat.somebody'));
  const left = LONGEST - text.length;
  const heard = lines.findLast(({ id }) => id !== crowd.me());
  const visible = isOpen ? lines : isFresh ? lines.slice(-2) : [];

  return (
    <section
      className="chat"
      data-open={isOpen || undefined}
      aria-label={t('chat.title')}
      onKeyDown={({ key }) => key === 'Escape' && isOpen && close()}
    >
      {/* Only what is new. The list would be read out from its start whenever it opens. */}
      <div className="unseen" aria-live="polite">
        {heard && <p key={heard.at}>{`${nameOf(heard)}: ${heard.text}`}</p>}
      </div>
      <ul
        ref={list}
        aria-label={t('chat.log')}
        tabIndex={isOpen && lines.length > 3 ? 0 : undefined}
      >
        {visible.map((said) => (
          <li key={`${said.id}/${said.at}`} data-mine={said.id === crowd.me() || undefined}>
            <span className="chat-who">
              <strong>{nameOf(said)}</strong>
              <time dateTime={new Date(said.at).toISOString()}>{timeOf(said.at)}</time>
              {isOpen && said.id !== crowd.me() && (
                <button
                  type="button"
                  aria-label={t('chat.mute', { name: nameOf(said) })}
                  title={t('chat.mute', { name: nameOf(said) })}
                  onClick={() => mute(said.id)}
                >
                  <Icon name="close" size={14} />
                </button>
              )}
            </span>
            {said.text}
          </li>
        ))}
        {isOpen && !lines.length && <li className="chat-empty">{t('chat.empty')}</li>}
      </ul>
      {isOpen ? (
        <form onSubmit={(event) => void send(event)}>
          {problem && (
            <p id="chat-problem" role="alert">
              {t(problem)}
            </p>
          )}
          <label htmlFor="chat-field">
            {t('chat.say')}
            {left <= SCARCE && <output>{left}</output>}
          </label>
          <div>
            <input
              id="chat-field"
              ref={field}
              value={text}
              maxLength={LONGEST}
              autoComplete="off"
              enterKeyHint="send"
              aria-describedby={problem ? 'chat-problem' : undefined}
              onChange={({ target }) => setText(target.value)}
            />
            <button
              className="icon-button is-send"
              aria-label={t('chat.send')}
              title={t('chat.send')}
              aria-disabled={!text.trim()}
            >
              <Icon name="send" />
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label={t('chat.close')}
              title={t('chat.close')}
              onClick={close}
            >
              <Icon name="close" />
            </button>
          </div>
        </form>
      ) : (
        <button
          ref={opener}
          type="button"
          className="chat-open"
          aria-expanded="false"
          aria-keyshortcuts="Enter"
          onClick={open}
        >
          <Icon name="said" />
          {t('chat.title')}
          {missed > 0 && (
            <span className="chat-missed">
              {missed}
              <span className="unseen"> {t('chat.missed')}</span>
            </span>
          )}
        </button>
      )}
    </section>
  );
}
