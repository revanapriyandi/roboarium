import { stripVTControlCharacters } from 'node:util';

import type { TestResult } from '../../shared/types.ts';

const last = (text: string, pattern: RegExp): number | undefined => {
  const found = [...text.matchAll(pattern)].pop();
  return found ? Number(found[1]) : undefined;
};

/** Reads the summary that nearly every test runner prints: "7 passed", "1 failed". */
export function testResultOf(output: string): TestResult | undefined {
  const text = stripVTControlCharacters(output).slice(-6000);
  // Vitest and Jest count files as well. The line about the tests themselves comes last.
  const tests = [...text.matchAll(/^\s*Tests:?\s+.*$/gm)].pop()?.[0] ?? text;
  const passed = last(tests, /(\d+)\s+(?:passed|passing)\b/g) ?? last(text, /^. pass (\d+)$/gm);
  const failed = last(tests, /(\d+)\s+(?:failed|failing)\b/g) ?? last(text, /^. fail (\d+)$/gm);
  if (passed === undefined && failed === undefined) return undefined;
  return { passed: passed ?? 0, failed: failed ?? 0 };
}

/** How many type errors the compiler counted. */
export const typeErrorsIn = (output: string): number => (output.match(/error TS\d+/g) ?? []).length;
