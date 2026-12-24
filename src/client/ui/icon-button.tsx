import type { ButtonHTMLAttributes } from 'react';

import { Icon } from './icon.tsx';
import type { IconName } from './icon-shapes.ts';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  /** Read out loud, and shown when the mouse rests on it. */
  label: string;
}

export function IconButton({ icon, label, className = '', children, ...rest }: Props) {
  return (
    <button
      type="button"
      className={`icon-button ${className}`}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon name={icon} />
      {children}
    </button>
  );
}
