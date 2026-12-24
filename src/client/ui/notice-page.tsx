import { type ReactNode, useEffect, useState } from 'react';

import type { Operator } from '../../shared/account.ts';
import { members } from '../data/members.ts';
import { useTheme } from '../data/use-theme.ts';
import { isRelay } from '../data/watch.ts';
import { useLanguage } from '../i18n/language.tsx';
import { CHANGED, type NoticeName, type NoticePart } from '../i18n/notice.ts';
import { Icon } from './icon.tsx';

const NAMES: NoticeName[] = ['about', 'privacy', 'terms'];

/** What the address asks for, or null for the world itself. */
export const noticeAt = (path: string): NoticeName | null =>
  NAMES.find((name) => path === `/${name}`) ?? null;

const linkTo = (contact: string): string =>
  contact.startsWith('https://') ? contact : `mailto:${contact}`;

type CardProps = Omit<NoticePart, 'points'> & { isOpen: boolean; children: ReactNode };

/** The browser opens and closes it, with a finger as well as with the keyboard. */
function Card({ icon, title, short, isOpenToAll, isOpen, children }: CardProps) {
  return (
    <details className="notice-card" data-open-to-all={isOpenToAll || undefined} open={isOpen}>
      <summary>
        <span className="notice-icon">
          <Icon name={icon} size={20} />
        </span>
        <span>
          <h2>{title}</h2>
          <small>{short}</small>
        </span>
        <Icon name="down" size={18} />
      </summary>
      {children}
    </details>
  );
}

/** A plain page without the world, for reading. Nobody has to be signed in for it. */
export function NoticePage({ name }: { name: NoticeName }) {
  const { t, notices, toggle } = useLanguage();
  useTheme();
  // Everything at once where there is room for it. On a phone the short lines come first.
  const [isWide] = useState(() => matchMedia('(width >= 720px)').matches);
  const [operator, setOperator] = useState<Operator>();
  useEffect(() => {
    if (isRelay)
      members.me().then(
        (me) => setOperator(me.operator),
        () => undefined,
      );
  }, []);
  const { title, intro, parts } = notices[name];
  useEffect(() => {
    document.title = `${title}, Roboarium`;
  }, [title]);
  const date = new Date(CHANGED).toLocaleDateString(document.documentElement.lang || undefined, {
    dateStyle: 'long',
  });
  return (
    <div className="notice-page">
      <header>
        <a className="notice-home" href="/">
          <img src="/favicon.svg" alt="" width="26" height="26" />
          Roboarium
        </a>
        <nav aria-label={t('notice.both')}>
          {NAMES.map((one) => (
            <a key={one} href={`/${one}`} aria-current={one === name ? 'page' : undefined}>
              {notices[one].title}
            </a>
          ))}
        </nav>
        <button type="button" className="button" aria-label={t('bar.language')} onClick={toggle}>
          <Icon name="language" size={18} />
          <span>{t('bar.language')}</span>
        </button>
      </header>
      <main>
        <div className="notice-top">
          <h1>{title}</h1>
          <p>{intro}</p>
          {name !== 'about' && <small>{t('notice.since', { date })}</small>}
        </div>
        {parts.map(({ points, ...part }) => (
          <Card key={part.icon} {...part} isOpen={isWide}>
            <ul>
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </Card>
        ))}
        {isRelay && (
          <Card
            icon="mail"
            title={t('notice.who')}
            short={operator?.name ?? t('notice.unnamed')}
            isOpen={isWide}
          >
            {operator ? (
              <p>
                {t('notice.operator')} <a href={linkTo(operator.contact)}>{operator.contact}</a>
              </p>
            ) : (
              <p>{t('notice.nobody')}</p>
            )}
          </Card>
        )}
      </main>
    </div>
  );
}
