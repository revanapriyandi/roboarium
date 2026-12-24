import { isRelay } from '../data/watch.ts';
import type { TextKey } from '../i18n/en.ts';
import { useLanguage } from '../i18n/language.tsx';

/** One line about what is wrong, or about what somebody just tried. */
export function Notices({ isLost, note }: { isLost: boolean; note: TextKey | null }) {
  const { t } = useLanguage();
  return (
    <>
      {isLost && (
        <p className="lost" role="alert">
          {t(isRelay ? 'watch.lost' : 'bar.lost')}
        </p>
      )}
      {note && (
        <p className="lost" role="status">
          {t(note)}
        </p>
      )}
    </>
  );
}
