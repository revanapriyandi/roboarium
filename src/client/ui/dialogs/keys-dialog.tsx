import type { TextKey } from '../../i18n/en.ts';
import { useLanguage } from '../../i18n/language.tsx';
import { Key } from '../key.tsx';
import { Dialog } from './dialog.tsx';

type Lines = [keys: string[], does: TextKey][];

const GROUPS: [title: TextKey, lines: Lines][] = [
  [
    'keys.walk',
    [
      [['W', 'A', 'S', 'D'], 'key.move'],
      [['RMB'], 'key.look'],
      [['←', '→'], 'key.turn'],
      [['LMB'], 'key.act'],
      [['E'], 'key.talk'],
      [['Wheel'], 'key.zoom'],
      [['Shift'], 'key.run'],
      [['Space'], 'key.jump'],
      [['G'], 'emote.title'],
      [['Enter'], 'chat.title'],
      [['PgUp', 'PgDn'], 'key.lift'],
    ],
  ],
  [
    'keys.camera',
    [
      [['V'], 'bar.view'],
      [['MMB'], 'key.orbit'],
      [['Shift', 'MMB'], 'key.slide'],
      [['Ctrl', 'MMB'], 'key.zoom'],
      [['Num 1', 'Num 3', 'Num 7'], 'key.sides'],
      [['Num 9'], 'key.other'],
      [['Num .'], 'key.focus'],
      [['Q', 'E'], 'key.height'],
      [['0', '…', '9'], 'key.level'],
      [['H'], 'bar.home'],
      [['O'], 'comfort.title'],
    ],
  ],
  [
    'keys.agents',
    [
      [['J'], 'key.next'],
      [['N'], 'crew.new'],
      [['B'], 'new.title'],
      [['K'], 'bar.access'],
      [['T'], 'key.theme'],
      [['M'], 'comfort.volume'],
      [['Esc'], 'panel.close'],
      [['?'], 'keys.title'],
    ],
  ],
];

export function KeysDialog({ onClose }: { onClose: () => void }) {
  const { t } = useLanguage();
  return (
    <Dialog title={t('keys.title')} onClose={onClose}>
      <div className="keys">
        {GROUPS.map(([title, lines]) => (
          <section key={title}>
            <h3>{t(title)}</h3>
            <dl>
              {lines.map(([keys, does]) => (
                <div key={does}>
                  <dt>{t(does)}</dt>
                  <dd>
                    {keys.map((key) => (
                      <Key key={key} name={key} />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
