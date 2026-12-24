// The colours of the land outside: a clear day, or a night with street lamps.
export interface Climate {
  isDark: boolean;
  /** The sky from above down to the horizon, where it meets the fog. */
  zenith: string;
  horizon: string;
  grass: string;
  blades: [dark: string, light: string];
  hill: string;
  road: string;
  line: string;
  stone: string;
  trunk: string;
  crowns: string[];
  water: string;
  cloud: string;
  lamp: string;
}

const DAY: Climate = {
  isDark: false,
  zenith: '#4d9fdc',
  horizon: '#d6ebee',
  grass: '#7fb069',
  blades: ['#6f9f5b', '#93c17a'],
  hill: '#6f9f74',
  road: '#6b7370',
  line: '#f2efe2',
  stone: '#cfcabb',
  trunk: '#7a5a3c',
  crowns: ['#4f8f54', '#5fa35c', '#3f7f58', '#86ab4c', '#d99a3f'],
  water: '#4aa3c7',
  cloud: '#ffffff',
  lamp: '#fff3cf',
};

const NIGHT: Climate = {
  isDark: true,
  zenith: '#0a1430',
  horizon: '#2b4560',
  grass: '#2f5142',
  blades: ['#294a3c', '#386050'],
  hill: '#27465a',
  road: '#2b3237',
  line: '#8d8f86',
  stone: '#59625e',
  trunk: '#4a3a2c',
  crowns: ['#27573f', '#2f6547', '#214c42', '#48633a', '#6e5732'],
  water: '#22506e',
  cloud: '#3d5470',
  lamp: '#ffd27a',
};

export const climateOf = (isDark: boolean): Climate => (isDark ? NIGHT : DAY);
