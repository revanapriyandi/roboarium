import { type CSSProperties, type KeyboardEvent, useId, useRef } from 'react';

import { Icon } from './icon.tsx';

export interface Choice<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  label: string;
  value: T;
  choices: Choice<T>[];
  onChange: (value: T) => void;
  /** Without a frame and without its label, as in a bar. */
  isBare?: boolean;
}

const GAP = 6;

/** A list to choose from that looks the same in every browser, and opens above everything else. */
export function Select<T extends string>({ label, value, choices, onChange, isBare }: Props<T>) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const items = (): HTMLElement[] => [...list.current!.querySelectorAll<HTMLElement>('li')];

  /** Below the button, or above it where there is no room. */
  const place = (): void => {
    const [from, box] = [button.current!.getBoundingClientRect(), list.current!];
    box.style.minWidth = `${from.width}px`;
    const isAbove = from.bottom + GAP + box.offsetHeight > window.innerHeight;
    box.style.top = `${isAbove ? from.top - GAP - box.offsetHeight : from.bottom + GAP}px`;
    box.style.left = `${Math.max(Math.min(from.left, window.innerWidth - box.offsetWidth - GAP), GAP)}px`;
    box.style.transformOrigin = isAbove ? 'bottom' : 'top';
  };
  const choose = (next: T): void => {
    list.current!.hidePopover();
    if (next !== value) onChange(next);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const { key } = event;
    const to = {
      ArrowDown: Math.min(at + 1, all.length - 1),
      ArrowUp: Math.max(at - 1, 0),
      Home: 0,
      End: all.length - 1,
    }[key];
    if (to !== undefined) all[to]!.focus();
    else if (key === 'Enter' || key === ' ') choose(choices[at]!.value);
    else if (key === 'Tab') return list.current!.hidePopover();
    else if (key.length === 1) {
      const isMatch = (one: Choice<T>): boolean =>
        one.label.toLowerCase().startsWith(key.toLowerCase());
      const next = choices.findIndex((one, i) => i > at && isMatch(one));
      all[next < 0 ? choices.findIndex(isMatch) : next]?.focus();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className={isBare ? 'select is-bare' : 'field select'}>
      {!isBare && <span id={`${id}-label`}>{label}</span>}
      <button
        ref={button}
        type="button"
        className="select-button"
        aria-haspopup="listbox"
        aria-label={`${label}: ${choices.find((one) => one.value === value)?.label ?? ''}`}
        popoverTarget={id}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          list.current!.showPopover();
        }}
      >
        <span>{choices.find((one) => one.value === value)?.label}</span>
        <Icon name="down" size={16} />
      </button>
      <ul
        ref={list}
        id={id}
        popover="auto"
        role="listbox"
        aria-label={label}
        className="choices"
        onKeyDown={onKeyDown}
        onToggle={({ newState }) => {
          if (newState !== 'open') return;
          place();
          const chosen = choices.findIndex((one) => one.value === value);
          items()[Math.max(chosen, 0)]?.focus();
        }}
      >
        {choices.map((one, i) => (
          <li
            key={one.value}
            role="option"
            tabIndex={-1}
            aria-selected={one.value === value}
            style={{ '--i': Math.min(i, 8) } as CSSProperties}
            onClick={() => choose(one.value)}
          >
            <span>{one.label}</span>
            {one.value === value && <Icon name="check" size={16} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
