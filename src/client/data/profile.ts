// Who the visitor is, as they want to be greeted and seen. It stays in this browser.

export interface Profile {
  name: string;
  /** The colour of the shirt. */
  shirt: string;
}

/** The first one is what the model wears. */
export const SHIRTS = [
  '#92aecb',
  '#1f7a68',
  '#d9a21b',
  '#c4513d',
  '#7c5bb0',
  '#d987a5',
  '#e9ecea',
  '#33393d',
] as const;

export const LONGEST = 24;
const PLACE = 'roboarium-profile';

/** Whatever was written there, only usable values come out. */
export function toProfile(value: unknown): Profile {
  const { name, shirt } = (value ?? {}) as Partial<Record<keyof Profile, unknown>>;
  return {
    name: typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, LONGEST) : '',
    shirt: SHIRTS.find((one) => one === shirt) ?? SHIRTS[0],
  };
}

/** Null for somebody who has never been here. */
export function readProfile(): Profile | null {
  try {
    const text = localStorage.getItem(PLACE);
    return text === null ? null : toProfile(JSON.parse(text));
  } catch {
    return null;
  }
}

export function keepProfile(profile: Profile): void {
  try {
    localStorage.setItem(PLACE, JSON.stringify(profile));
  } catch {
    // Without storage it lasts until the page is closed.
  }
}
