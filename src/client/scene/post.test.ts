import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ANGER, createPost, ENOUGH, FAR, NEAR, SCAN } from './post.ts';

const near = {
  distance: NEAR - 1,
  isInside: false,
  isAtDoor: true,
  hasAccess: true,
  isPushing: false,
};

test('the guard blocks the way until the visitor shows a card', () => {
  const post = createPost();
  assert.equal(post.tick(0.1, { ...near, distance: NEAR + 1 }), 'patrol');
  assert.equal(post.present(), false);
  assert.equal(post.tick(0.1, near), 'demand');
  // Waiting does not open the door, and a card is only read by a guard who is there.
  assert.equal(post.tick(600, near), 'demand');
  assert.equal(post.present(), true);
  assert.equal(post.tick(600, { ...near, isAtDoor: false }), 'demand');
  assert.equal(post.tick(0.1, near), 'scan');
  assert.equal(post.tick(SCAN + 0.1, near), 'welcome');
});

test('the door closes behind the visitor, and the next time the card is needed again', () => {
  const post = createPost();
  post.tick(0.1, near);
  post.present();
  post.tick(0.1, near);
  post.tick(SCAN + 0.1, near);
  assert.equal(post.tick(0.1, { ...near, distance: FAR - 0.1 }), 'welcome');
  assert.equal(post.tick(0.1, { ...near, distance: FAR + 0.1 }), 'patrol');
  assert.equal(post.tick(0.1, near), 'demand');
});

test('strangers stay outside, and whoever comes from inside is let out', () => {
  const stranger = { ...near, hasAccess: false };
  const post = createPost();
  post.tick(0.1, stranger);
  post.present();
  post.tick(0.1, stranger);
  assert.equal(post.tick(SCAN + 0.1, stranger), 'refuse');
  assert.equal(post.present(), false);
  assert.equal(post.tick(60, stranger), 'refuse');
  assert.equal(createPost().tick(0.1, { ...near, isInside: true }), 'welcome');
  assert.equal(createPost().tick(0.1, { ...stranger, isInside: true }), 'demand');
});

test('whoever pushes makes the guard angry, and a card or patience calms it down', () => {
  const pushing = { ...near, isPushing: true };
  const post = createPost();
  post.tick(0.1, near);
  // Bumping into it once is forgiven.
  assert.equal(post.tick(ENOUGH / 2, pushing), 'demand');
  assert.equal(post.tick(ENOUGH, near), 'demand');
  post.tick(ENOUGH, pushing);
  assert.equal(post.tick(0.1, pushing), 'angry');
  // It stays angry for a while, and longer when somebody goes on.
  assert.equal(post.tick(ANGER - 0.5, near), 'angry');
  assert.equal(post.tick(0.1, pushing), 'angry');
  assert.equal(post.tick(ANGER - 0.5, near), 'angry');
  assert.equal(post.tick(1, near), 'demand');

  post.tick(ENOUGH, pushing);
  assert.equal(post.tick(0.1, pushing), 'angry');
  assert.equal(post.present(), true);
  assert.equal(post.tick(0.1, pushing), 'scan');
});

test('nobody pushes past a guard who has said no', () => {
  const stranger = { ...near, hasAccess: false };
  const post = createPost();
  post.tick(0.1, stranger);
  post.present();
  post.tick(0.1, stranger);
  assert.equal(post.tick(SCAN + 0.1, stranger), 'refuse');
  post.tick(ENOUGH, { ...stranger, isPushing: true });
  assert.equal(post.tick(0.1, { ...stranger, isPushing: true }), 'angry');
});
