import { LONGEST, type Profile, SHIRTS } from '../data/profile.ts';
import { useLanguage } from '../i18n/language.tsx';

/** The visitor from the front, as far as it can be drawn with a few shapes. */
function Figure({ shirt }: { shirt: string }) {
  return (
    <svg className="figure" width="92" height="104" viewBox="0 0 92 104" aria-hidden="true">
      <path d="M10 104c0-28 14-38 36-38s36 10 36 38z" fill={shirt} />
      <path d="M38 66l8 11 8-11z" fill="#e8ecee" />
      <rect x="38" y="52" width="16" height="17" rx="7" fill="#c98f6d" />
      <rect x="28" y="16" width="36" height="43" rx="17" fill="#dba380" />
      <path
        d="M27 33c-3-20 9-28 21-27 14 1 20 12 17 27-3-8-7-12-19-12s-16 4-19 12z"
        fill="#33241b"
      />
      <circle cx="39" cy="38" r="2.3" fill="#1d1713" />
      <circle cx="53" cy="38" r="2.3" fill="#1d1713" />
      <path d="M40 48c4 3 8 3 12 0" stroke="#8e5a41" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

interface Props {
  profile: Profile;
  onChange: (profile: Profile) => void;
}

/** What one is called and what one wears. Every change can be seen at once. */
export function ProfileFields({ profile, onChange }: Props) {
  const { t } = useLanguage();
  return (
    <div className="profile">
      <Figure shirt={profile.shirt} />
      <div>
        <label className="field">
          <span>{t('profile.name')}</span>
          <input
            value={profile.name}
            maxLength={LONGEST}
            autoComplete="given-name"
            placeholder={t('profile.nobody')}
            onChange={({ target }) => onChange({ ...profile, name: target.value })}
          />
        </label>
        <fieldset className="shirts">
          <legend>{t('profile.shirt')}</legend>
          {SHIRTS.map((shirt, i) => (
            <button
              key={shirt}
              type="button"
              style={{ background: shirt }}
              aria-label={`${t('profile.shirt')} ${i + 1}`}
              aria-pressed={shirt === profile.shirt}
              onClick={() => onChange({ ...profile, shirt })}
            />
          ))}
        </fieldset>
      </div>
      <small>{t('profile.private')}</small>
    </div>
  );
}
