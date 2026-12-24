// What is above the building: its name, in the colour of what goes on in it.
import { createNameplate } from './nameplate.ts';
import type { Palette } from './palette.ts';

export interface Above {
  /** Of the whole building. */
  top: number;
  isWhole: boolean;
  middle: number;
}

export function createRoof(palette: Palette) {
  const { root, show } = createNameplate(palette);
  return {
    root,
    show,
    tick: ({ top, isWhole, middle }: Above): void => {
      root.visible = isWhole;
      root.position.set(middle, top - 3.4, 13.6);
    },
  };
}
