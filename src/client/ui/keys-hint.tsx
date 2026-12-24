import { Key } from './key.tsx';
import { useLanguage } from '../i18n/language.tsx';
import type { TextKey } from '../i18n/en.ts';

const FLYING: [keys: string[], does: TextKey][] = [
  [['MMB'], 'key.orbit'],
  [['Shift', 'MMB'], 'key.slide'],
  [['Wheel'], 'key.zoom'],
  [['W', 'A', 'S', 'D'], 'key.move'],
  [['V'], 'bar.view'],
];
const WALKING: typeof FLYING = [
  [['W', 'A', 'S', 'D'], 'key.move'],
  [['RMB'], 'key.look'],
  [['Space'], 'key.jump'],
  [['V'], 'bar.view'],
];

/** The controls, as at the start of a game. They leave by themselves. */
export function KeysHint({ isWalking }: { isWalking: boolean }) {
  const { t } = useLanguage();
  if (matchMedia('(pointer: coarse)').matches) {
    return <p className="keys-hint">{t(isWalking ? 'walk.touch' : 'roam.touch')}</p>;
  }
  return (
    <ul className="keys-hint" key={String(isWalking)}>
      {(isWalking ? WALKING : FLYING).map(([keys, does]) => (
        <li key={does}>
          {keys.map((key) => (
            <Key key={key} name={key} />
          ))}
          {t(does)}
        </li>
      ))}
    </ul>
  );
}
