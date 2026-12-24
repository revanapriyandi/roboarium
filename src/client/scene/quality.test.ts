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

test('another program that is busy does not lock the world at 30', () => {
  const quality = createQuality(0);
  let [now, seen, half] = [1000, 0, 0];
  // Every third beat comes late, whatever is drawn.
  for (let i = 0; now < 121_000; i++) {
    const from = now;
    if (quality.isDue(now)) seen += 1;
    now += i % 3 ? 1000 / 60 : 2000 / 60;
    if (now - from > 20) half += 1;
  }
  // A picture for every beat that there was, also after two minutes.
  const most = 120 * 60 - half;
  assert.ok(seen > most * 0.9, `${seen} of ${most}`);
});

test('after a busy moment the full pace is back within seconds', () => {
  const quality = createQuality(0);
  let last = 0;
  for (let now = 1000; now < 60_000;) {
    const isDrawn = quality.isDue(now);
    if (isDrawn) last = now;
    // Something else takes the whole computer from second 10 to 18.
    now += now > 10_000 && now < 18_000 && isDrawn ? 100 : 1000 / 60;
    if (now > 28_000) assert.ok(now - last < 20, `${now}`);
  }
});

test('what somebody chose stays', () => {
  const quality = createQuality(0);
  quality.choose('low');
  for (let now = 1000; now < 60_000; now += 1000 / 60) quality.isDue(now);
  assert.equal(quality.level(), LEVELS.at(-1));
  quality.choose('auto');
  assert.equal(quality.level(), LEVELS[0]);
});

test('no level is blurred', () => {
  for (const level of LEVELS) {
    for (const screen of [1, 1.25, 1.5, 2, 3]) assert.ok(sharpnessOf(level, screen) >= 1);
  }
});
