import type { CSSProperties } from 'react';

import { useLanguage } from '../../i18n/language.tsx';
import { type Comfort, LIMITS, USUAL } from '../../scene/comfort.ts';
import { GRAPHICS } from '../../scene/quality.ts';
import { Icon } from '../icon.tsx';
import { Dialog } from './dialog.tsx';

interface Props {
  comfort: Comfort;
  onChange: (comfort: Comfort) => void;
  onClose: () => void;
}

const TEXT: Record<keyof typeof LIMITS, (value: number) => string> = {
  speed: (value) => `${Math.round(value * 100)}%`,
  mouse: (value) => `${Math.round(value * 100)}%`,
  lens: (value) => `${value}°`,
  back: (value) => `${value.toFixed(1)} m`,
  volume: (value) => `${Math.round(value * 100)}%`,
};

/** How it feels to move. Every change counts at once, so that it can be tried. */
export function ComfortDialog({ comfort, onChange, onClose }: Props) {
  const { t } = useLanguage();
  return (
    <Dialog title={t('comfort.title')} onClose={onClose}>
      <fieldset className="choice">
        <legend>{t('comfort.graphics')}</legend>
        {GRAPHICS.map((graphics) => (
          <button
            key={graphics}
            type="button"
            aria-pressed={comfort.graphics === graphics}
            onClick={() => onChange({ ...comfort, graphics })}
          >
            {comfort.graphics === graphics && <Icon name="check" size={14} />}
            {t(`graphics.${graphics}`)}
          </button>
        ))}
        <p>{t(`graphics.${comfort.graphics}.does`)}</p>
      </fieldset>
      {(Object.keys(LIMITS) as (keyof typeof LIMITS)[]).map((key) => {
        const { min, max, step } = LIMITS[key];
        const value = comfort[key];
        const style = { '--share': (value - min) / (max - min) } as CSSProperties;
        return (
          <label key={key} className="slider">
            <span>{t(`comfort.${key}`)}</span>
            <output>{TEXT[key](value)}</output>
            <input
              type="range"
              {...{ min, max, step, value, style }}
              onChange={({ target }) => onChange({ ...comfort, [key]: Number(target.value) })}
            />
          </label>
        );
      })}
      {(['isInverted', 'hasBob'] as const).map((key) => (
        <label key={key} className="switch">
          <span>{t(`comfort.${key}`)}</span>
          <input
            type="checkbox"
            role="switch"
            checked={comfort[key]}
            onChange={({ target }) => onChange({ ...comfort, [key]: target.checked })}
          />
        </label>
      ))}
      <button type="button" className="button" onClick={() => onChange(USUAL)}>
        {t('comfort.usual')}
      </button>
    </Dialog>
  );
}
