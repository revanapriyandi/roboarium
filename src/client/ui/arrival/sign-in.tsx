import type { ProviderId } from '../../../shared/account.ts';
import { members, SIGNED } from '../../data/members.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Mascot } from '../mascot.tsx';
import { NoticeLinks } from '../notice-links.tsx';
import { Mark } from './marks.tsx';

const NAMES: Record<ProviderId, string> = { github: 'GitHub', google: 'Google' };

/** The first thing on a hosted Roboarium. There is no password, and so none to lose. */
export function SignIn({ providers }: { providers: ProviderId[] }) {
  const { t, notices } = useLanguage();
  const hasFailed = new URLSearchParams(location.search).get('sign-in') === 'failed';
  return (
    <>
      <Mascot size={66} />
      <h2>{t('sign.title')}</h2>
      <p>{t('sign.text')}</p>
      <small className="notice-links">
        <a href="/about">{notices.about.title}</a>
      </small>
      {hasFailed && <p role="alert">{t('sign.failed')}</p>}
      <div className="sign-ways">
        {providers.map((provider) => (
          <a
            key={provider}
            className="sign-way"
            href={members.signInAt(provider)}
            onClick={() => sessionStorage.setItem(SIGNED, provider)}
          >
            <Mark provider={provider} />
            {t('sign.with', { name: NAMES[provider] })}
          </a>
        ))}
      </div>
      <small>{t('sign.private')}</small>
      <small>
        {t('sign.agree')}
        <NoticeLinks />
      </small>
    </>
  );
}
