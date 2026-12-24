import type { Shown } from './shown.ts';

/** What the scene shows until the first word of the server. */
export const NOTHING: Shown = {
  room: { agents: [], alerts: [], bricks: [], projects: [] },
  plan: { floors: [], hasWing: false },
  pass: '',
  neighbours: [],
  self: '',
  isStranger: false,
  meeting: null,
  labels: {
    start: '',
    enter: '',
    leave: '',
    lift: '',
    stairs: '',
    desk: '',
    meeting: '',
    locked: '',
    guard: { demand: '', scan: '', welcome: '', refuse: '', angry: '', card: '' },
  },
};
