import type { CSSProperties } from 'react';

import type { Profile } from '../../data/profile.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Icon } from '../icon.tsx';
import { Mascot } from '../mascot.tsx';
import { ProfileFields } from '../profile-fields.tsx';
import type { Entrance } from './use-entrance.ts';

/** How high and how wide every house is, in shares of the page. */
const HOUSES = [
  [32, 9],
  [46, 7],
  [27, 10],
  [58, 8],
  [38, 11],
  [66, 9],
  [30, 8],
  [50, 10],
  [41, 7],
  [60, 9],
  [34, 12],
];
const NAME = [...'Roboarium'];

interface Props {
  entrance: Entrance;
  /** Who has just signed in. */
  account: string | undefined;
  profile: Profile;
  onProfile: (profile: Profile) => void;
}

/** The curtain in front of the city: it shows how far it is, and opens from the middle. */
export function Splash({ entrance, account, profile, onProfile }: Props) {
  const { t } = useLanguage();
  const { phase, percent, missing, enter } = entrance;
  if (phase === 'done') return null;
  return (
    <div className="entrance" data-phase={phase}>
      <div className="skyline" aria-hidden="true">
        {HOUSES.map(([high, wide], i) => (
          <i key={i} style={{ '--high': `${high}%`, '--wide': wide, '--i': i } as CSSProperties} />
        ))}
      </div>
      {(phase === 'load' || phase === 'open') && (
        <div className="splash">
          <Mascot size={96} />
          <h1 aria-label="Roboarium">
            {NAME.map((letter, i) => (
              <span key={i} aria-hidden="true" style={{ '--i': i } as CSSProperties}>
                {letter}
              </span>
            ))}
          </h1>
          <div
            className="loading"
            role="progressbar"
            aria-label={t('load.title')}
            aria-valuenow={percent}
          >
            <i style={{ scale: `${percent / 100} 1` }} />
          </div>
          <p className="loading-text">
            <span>{t(`load.${missing ?? 'ready'}`)}</span>
            <b>{percent}%</b>
          </p>
        </div>
      )}
      {phase === 'signed' && (
        <div className="splash" role="status">
          <span className="signed">
            <Icon name="check" size={52} />
          </span>
          <h2>{t('signed.title')}</h2>
          <p>{t('signed.text', { name: account ?? '' })}</p>
        </div>
      )}
      {phase === 'meet' && (
        <form
          className="meet"
          onSubmit={(event) => {
            event.preventDefault();
            onProfile(profile);
            enter();
          }}
        >
          <Mascot size={64} />
          <h2>{t('meet.title')}</h2>
          <p>{t('meet.text')}</p>
          <ProfileFields profile={profile} onChange={onProfile} />
          <button className="button primary">
            {t('meet.enter')}
            <Icon name="enter" size={18} />
          </button>
        </form>
      )}
    </div>
  );
}
