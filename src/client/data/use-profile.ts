import { useCallback, useState } from 'react';

import { keepProfile, type Profile, readProfile, toProfile } from './profile.ts';

/** `isNew` until something was kept. `usual` is a name that is known from elsewhere. */
export function useProfile(usual: string) {
  const [kept, setKept] = useState(readProfile);
  const onProfile = useCallback((next: Profile) => {
    setKept(next);
    keepProfile(next);
  }, []);
  const profile = kept ?? toProfile({ name: usual });
  return { profile, onProfile, isNew: kept === null };
}
