import { createElement } from 'react';

import { type IconName, ICONS } from './icon-shapes.ts';

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[name].map(([tag, about], i) => createElement(tag, { ...about, key: i }))}
    </svg>
  );
}
