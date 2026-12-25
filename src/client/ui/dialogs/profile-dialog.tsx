import type { Me } from '../../../shared/account.ts';
import type { Profile } from '../../data/profile.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { ProfileFields } from '../profile-fields.tsx';
import { Dialog } from './dialog.tsx';
import { MeSection } from './me-section.tsx';

interface Props {
  profile: Profile;
  onProfile: (profile: Profile) => void;
  /** Null at home, where nobody has an account. */
  me: Me | null;
  onMe: (me: Me) => void;
  onClose: () => void;
}

/** Who one is here, and below it the account on a hosted Roboarium. */
export function ProfileDialog({ profile, onProfile, me, onMe, onClose }: Props) {
  const { t } = useLanguage();
  return (
    <Dialog title={t('profile.title')} onClose={onClose}>
      <ProfileFields profile={profile} onChange={onProfile} />
      {me?.account && <MeSection me={me} onMe={onMe} />}
    </Dialog>
  );
}
