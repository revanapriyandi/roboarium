import { useLanguage } from '../i18n/language.tsx';

/** How to move through the world. Gone as soon as somebody does. */
export function RoamHint({ isWalking }: { isWalking: boolean }) {
  const { t } = useLanguage();
  const isTouch = matchMedia('(pointer: coarse)').matches;
  return (
    <p className="roam-hint">{t(`${isWalking ? 'walk' : 'roam'}.${isTouch ? 'touch' : 'keys'}`)}</p>
  );
}
