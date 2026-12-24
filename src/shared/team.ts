// Who can be recruited for a project, and who is a good start for which kind of it.
export const ROLES = [
  'architect',
  'frontend',
  'backend',
  'mobile',
  'designer',
  'database',
  'tester',
  'security',
  'devops',
  'writer',
  'data',
  'reviewer',
] as const;
export type Role = (typeof ROLES)[number];

export const KINDS = ['web', 'api', 'app', 'data', 'tool', 'other'] as const;
export type ProjectKind = (typeof KINDS)[number];

/** Small teams: everybody more is somebody more to wait for, and to pay for. */
export const ADVICE: Record<ProjectKind, Role[]> = {
  web: ['architect', 'designer', 'frontend', 'backend', 'tester'],
  api: ['architect', 'backend', 'database', 'security', 'tester'],
  app: ['architect', 'designer', 'mobile', 'backend', 'tester'],
  data: ['architect', 'data', 'database', 'reviewer'],
  tool: ['architect', 'backend', 'tester', 'writer'],
  other: ['architect', 'reviewer'],
};
/** As many as there are chairs at the table. */
export const MOST = 6;

export interface NewProject {
  name: string;
  /** The folder in which the new one is made. One of those that the server named. */
  place: string;
  kind: ProjectKind;
  goal: string;
  team: Role[];
}

/** One folder name that every system can write. Null when it is none. */
export function folderName(name: string): string | null {
  const plain = name.trim();
  const isUsable =
    /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,59}$/u.test(plain) &&
    !/[. ]$/.test(plain) &&
    !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(plain);
  return isUsable ? plain.replace(/ +/g, '-') : null;
}
