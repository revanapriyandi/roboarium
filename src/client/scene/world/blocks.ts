// The plan of the city around the lots: which block has offices, and which is a park.
import { dice } from './dice.ts';
import { BLOCK, LAKE, LOTS, PITCH, type Point } from './lots.ts';

export interface Building {
  x: number;
  z: number;
  wide: number;
  deep: number;
  floors: number;
  style: number;
}

const COLUMNS = 6;
const ROWS = { back: -7, front: 4 };
const ALLEY = 3; // metres between two buildings of a block
export const STYLES = 4;

const isLot = ([x, z]: Point): boolean => LOTS.some(([lotX, lotZ]) => lotX === x && lotZ === z);

/** Low in front, where the camera is, and a skyline behind. */
function floorsOf(column: number, row: number, luck: number): number {
  if (row >= 2) return 1 + Math.floor(luck * 3);
  const away = Math.max(Math.abs(column), Math.abs(row));
  return Math.floor(3 + luck * 4 + Math.min(away - 2, 4) * (1 + luck * 2.4));
}

/** One large building, two next to each other, or four. */
function plotsOf(luck: number): Point {
  if (luck < 0.3) return [1, 1];
  return luck < 0.65 ? [2, 1] : [2, 2];
}

function plan(): { buildings: Building[]; parks: Point[]; paved: Point[] } {
  const random = dice(47);
  const [buildings, parks, paved]: [Building[], Point[], Point[]] = [[], [], []];
  for (let row = ROWS.back; row <= ROWS.front; row++) {
    for (let column = -COLUMNS; column <= COLUMNS; column++) {
      const cell: Point = [column * PITCH.x, row * PITCH.z];
      if (isLot(cell)) continue;
      const [x, z]: Point = [cell[0] + BLOCK.x, cell[1] + BLOCK.z];
      const hasLake = Math.hypot(x - LAKE.x, z - LAKE.z) < BLOCK.wide / 2;
      if (hasLake || random() < 0.12) {
        parks.push([x, z]);
        continue;
      }
      paved.push([x, z]);
      const [across, along] = plotsOf(random());
      const [wide, deep] = [BLOCK.wide / across, BLOCK.deep / along];
      for (let i = 0; i < across; i++) {
        for (let k = 0; k < along; k++) {
          buildings.push({
            x: x + (i - (across - 1) / 2) * wide,
            z: z + (k - (along - 1) / 2) * deep,
            wide: wide - ALLEY - random() * 3,
            deep: deep - ALLEY - random() * 3,
            floors: floorsOf(column, row, random()),
            style: Math.floor(random() * STYLES),
          });
        }
      }
    }
  }
  return { buildings, parks, paved };
}

export const { buildings: BUILDINGS, parks: PARKS, paved: PAVED } = plan();
