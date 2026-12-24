import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';

/** One spelling for a path, whatever tool or shell wrote it down. */
export function tidy(path: string, home = homedir()): string {
  let clean = path.trim().replace(/^file:\/\/\/?(?=[A-Za-z]:|\/)/, '');
  clean = clean.replace(/^~(?=[\\/]|$)/, home).replaceAll('\\', '/');
  clean = clean.replace(/^\/(?:mnt\/)?([A-Za-z])\/(?=\S)/, (all, drive: string) =>
    process.platform === 'win32' ? `${drive.toUpperCase()}:/` : all,
  );
  clean = clean.replace(/^[a-z]:/, (drive) => drive.toUpperCase());
  return clean.length > 3 ? clean.replace(/\/+$/, '') : clean;
}

export function absolute(path: string, cwd: string): string {
  const clean = tidy(path);
  return isAbsolute(clean) || /^[A-Z]:\//.test(clean) ? clean : tidy(join(cwd, clean));
}

/** Relative to the project when it lies inside. */
export function within(full: string, cwd: string): string {
  const root = `${tidy(cwd)}/`;
  return full.toLowerCase().startsWith(root.toLowerCase()) ? full.slice(root.length) : full;
}

export const baseName = (path: string): string => path.split(/[\\/]/).filter(Boolean).pop() ?? path;
