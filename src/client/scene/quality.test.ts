import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createQuality, LEVELS, sharpnessOf } from './quality.ts';

/** A screen with this many beats per second, on a device that needs so long for each level. */
function watch(hertz: number, costs: number[], seconds: number) {
  const quality = createQuality(0);
  const beat = 1000 / hertz;
  const pictures: { at: number; level: number }[] = [];
  for (let now = 1000; now < 1000 + seconds * 1000;) {
    const level = LEVELS.indexOf(quality.level());
    const isDrawn = quality.isDue(now);
    if (isDrawn) pictures.push({ at: now, level });
    now += Math.max(Math.ceil((isDrawn ? costs[level]! : 0) / beat), 1) * beat;
  }
  const last = pictures.filter(({ at }) => at > 1000 + (seconds - 10) * 1000);
  const gaps = last.slice(1).map(({ at }, i) => at - last[i]!.at);
  return {
    perSecond: 1000 / (gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length),
    unevenness: Math.max(...gaps) - Math.min(...gaps),
    level: last.at(-1)!.level,
  };
}

test('a fast device keeps everything, at an even pace on every screen', () => {
  for (const [hertz, wanted] of [
    [60, 60],
    [75, 75],
    [120, 60],
    [144, 72],
  ] as const) {
    const { perSecond, unevenness, level } = watch(hertz, [5, 4, 4, 3, 2], 40);
    assert.ok(Math.abs(perSecond - wanted) < 1, `${perSecond} at ${hertz}`);
    assert.ok(unevenness < 0.1);
    assert.equal(level, 0);
  }
});

test('a slower device gives up shadows and extras, and keeps 60', () => {
  const { perSecond, unevenness, level } = watch(60, [30, 24, 20, 14, 9], 60);
  assert.ok(Math.abs(perSecond - 60) < 1);
  assert.ok(unevenness < 0.1);
  assert.equal(level, 3);
});

test('a very slow device gets an even 30, and not a mix of 60 and 20', () => {
  const { perSecond, unevenness } = watch(60, [70, 60, 45, 35, 25], 120);
  assert.ok(Math.abs(perSecond - 30) < 1, `${perSecond}`);
  assert.ok(unevenness < 0.1);
});

test('no level is blurred', () => {
  for (const level of LEVELS) {
    for (const screen of [1, 1.25, 1.5, 2, 3]) assert.ok(sharpnessOf(level, screen) >= 1);
  }
});
