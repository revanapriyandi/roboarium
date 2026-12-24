// A bright office: oak, white and glass, and yellow only where you are needed.
import type { Kind } from '../../shared/types.ts';

export interface Palette {
  isDark: boolean;
  backdrop: string;
  /** Boards of the floor, carpets on it, and the stone below. */
  plank: string;
  rug: string;
  stone: string;
  plaster: string;
  white: string;
  leaf: string;
  /** Behind white letters. */
  sign: string;
  wood: string;
  metal: string;
  paper: string;
  ink: string;
  alarm: string;
  signal: string;
  good: string;
  zones: Record<Kind, string>;
}

const DAY: Palette = {
  isDark: false,
  backdrop: '#dfe7e1',
  plank: '#d9b98c',
  rug: '#e9e7e1',
  stone: '#b9bfbc',
  plaster: '#eef0ec',
  white: '#fafaf7',
  leaf: '#4ba873',
  sign: '#3f7d6c',
  wood: '#c79a63',
  metal: '#8d9a97',
  paper: '#fbfcfa',
  ink: '#16211e',
  alarm: '#e5383b',
  signal: '#ffc21a',
  good: '#12a150',
  zones: {
    write: '#257de0',
    read: '#6a4ce2',
    test: '#00b894',
    run: '#f47230',
    think: '#5f7470',
    rest: '#a7b3ac',
  },
};

const NIGHT: Palette = {
  isDark: true,
  backdrop: '#0d1513',
  plank: '#5a4632',
  rug: '#2e383b',
  stone: '#39434a',
  plaster: '#46555f',
  white: '#aab7bd',
  leaf: '#2c7a50',
  sign: '#285a4d',
  wood: '#7d5c38',
  metal: '#4d5a57',
  paper: '#d9e2dd',
  ink: '#0c1412',
  alarm: '#ff5a5c',
  signal: '#ffc933',
  good: '#25c26e',
  zones: {
    write: '#338ced',
    read: '#9887ef',
    test: '#00a888',
    run: '#e76624',
    think: '#8fa39d',
    rest: '#5c6b65',
  },
};

export const paletteOf = (isDark: boolean): Palette => (isDark ? NIGHT : DAY);
