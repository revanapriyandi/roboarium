import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Bone, Group } from 'three';

import { createLimbs, SIT } from './limbs.ts';

test('a bone that no animation writes is bent once, and not further with every picture', () => {
  const [model, hips, thigh] = [new Group(), new Bone(), new Bone()];
  thigh.name = 'Bip01_L_Thigh';
  hips.add(thigh);
  model.add(hips);
  const limbs = createLimbs(model);
  const picture = (): number => {
    limbs.reset();
    limbs.bend(0, SIT);
    limbs.bend(0, [['Bip01_L_Thigh', 0.1]], 0.5);
    return thigh.quaternion.w;
  };
  const first = picture();
  for (let i = 0; i < 50; i++) picture();
  assert.ok(Math.abs(picture() - first) < 1e-9);
  limbs.reset();
  assert.equal(thigh.quaternion.w, 1);
});
