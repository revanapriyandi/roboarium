// Every agent looks different, and always the same: its look comes out of its id.
export interface Look {
  shell: string;
  accent: string;
  head: 'box' | 'round' | 'screen' | 'egg';
  top:
    | 'antenna'
    | 'dish'
    | 'twins'
    | 'cap'
    | 'ears'
    | 'headset'
    | 'beanie'
    | 'crest'
    | 'helmet'
    | 'officer';
  eyes: 'pills' | 'dots';
}

const COLOURS: [shell: string, accent: string][] = [
  ['#f3f6fc', '#4f87f7'],
  ['#eefaff', '#22b5da'],
  ['#e6e0ff', '#8b75f0'],
  ['#ffe3d6', '#f27a4b'],
  ['#ffe2ef', '#e8649f'],
  ['#e2d3bf', '#a06d43'],
  ['#d3f0dc', '#2fa866'],
  ['#c6cedb', '#5b6fd6'],
  ['#fff0c4', '#d99a06'],
];
const HEADS: Look['head'][] = ['box', 'round', 'screen', 'egg'];
const TOPS: Look['top'][] = [
  'antenna',
  'dish',
  'twins',
  'cap',
  'ears',
  'headset',
  'beanie',
  'crest',
];

export function numberOf(id: string): number {
  let hash = 2166136261;
  for (const letter of id) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0;
  return hash;
}

/** The guards at the doors look all the same, and like nobody else. */
export const GUARD: Look = {
  shell: '#e8eef8',
  accent: '#2f5fc4',
  head: 'box',
  eyes: 'pills',
  top: 'officer',
};

/** The one that leads the others wears the yellow helmet of a foreman. */
export function lookOf(id: string, isLead: boolean): Look {
  const number = numberOf(id);
  const pick = <T>(list: T[], shift: number): T => list[(number >>> shift) % list.length]!;
  const [shell, accent] = pick(COLOURS, 3);
  return {
    shell,
    accent,
    head: pick(HEADS, 11),
    eyes: (number >>> 19) % 2 ? 'dots' : 'pills',
    top: isLead ? 'helmet' : pick(TOPS, 22),
  };
}
