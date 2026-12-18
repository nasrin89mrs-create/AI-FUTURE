import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTimeline,
  computeOverlayOpacity,
  computeHeroCardPose,
  computeStoryCardPose,
  computeManifestoCardPose,
  computeLineupCardPose,
  stepSpring,
  heroCenterScalePx,
} from './scrollMath';
import { AI_EDITIONS, WORLD_AI_DIRECTORY } from '../data/ais';

test('AI editions contain 16 distinct AIs with crisp artwork and global directory entries', () => {
  assert.equal(AI_EDITIONS.length, 16);
  const names = new Set(AI_EDITIONS.map((e) => e.name));
  assert.equal(names.size, 16);
  assert.ok(AI_EDITIONS.every((e) => e.previewImage.startsWith('/src/assets/images/')));
  assert.ok(WORLD_AI_DIRECTORY.length >= 30);
});

test('critically damped spring settles cleanly at target without overshoot', () => {
  let state = { value: 0, velocity: 0 };
  for (let i = 0; i < 180; i++) {
    state = stepSpring(state, 5, 5.6, 1 / 60);
    assert.ok(state.value <= 5.0001, `overshot target: ${state.value}`);
  }
  assert.ok(Math.abs(state.value - 5) < 0.001);
});

test('timeline phases map scroll Y across hero, story, manifesto, and lineup', () => {
  const start = computeTimeline(0);
  assert.equal(start.a, 0);
  assert.equal(start.s, 0);
  assert.equal(start.l, 0);

  const midStory = computeTimeline(2.0);
  assert.equal(midStory.a, 1);
  assert.ok(midStory.s > 0.4 && midStory.s < 0.6);
  assert.equal(midStory.b, 0);

  const endLineup = computeTimeline(7.05);
  assert.equal(endLineup.c, 1);
  assert.equal(endLineup.l, 1);
});

test('overlay opacities switch cleanly between hero, story, and manifesto', () => {
  const heroVisible = computeOverlayOpacity(0, 0.8);
  assert.equal(heroVisible.heroOpacity, 1);
  assert.equal(heroVisible.storyOpacity, 0);
  assert.equal(heroVisible.manifestoOpacity, 0);

  const heroHiddenBeforeIntro = computeOverlayOpacity(0, 0.5);
  assert.equal(heroHiddenBeforeIntro.heroOpacity, 0);

  const storyVisible = computeOverlayOpacity(1.5, 1);
  assert.equal(storyVisible.heroOpacity, 0);
  assert.equal(storyVisible.storyOpacity, 1);

  const manifestoVisible = computeOverlayOpacity(4.3, 1);
  assert.equal(manifestoVisible.heroOpacity, 0);
  assert.equal(manifestoVisible.storyOpacity, 0);
  assert.equal(manifestoVisible.manifestoOpacity, 1);
});

test('hero pose centers slot 0 and fans side cards symmetrically on desktop', () => {
  const center = computeHeroCardPose(0, 0, 1440, 900);
  const left = computeHeroCardPose(-1, -4, 1440, 900);
  const right = computeHeroCardPose(1, 3, 1440, 900);
  assert.equal(center.x, 0);
  assert.equal(center.rotY, 0);
  assert.ok(left.x < 0 && right.x > 0);
  assert.ok(center.scale > left.scale);
  assert.ok(heroCenterScalePx(1440, 900) >= 0.9);
});

test('story pose turns card 180deg to back spec sheet and shifts left on desktop', () => {
  const { pose, activeRow } = computeStoryCardPose(0.5, 0, 1440, 900);
  assert.ok(pose.x < -200, 'card should shift left on desktop');
  assert.ok(Math.abs(pose.rotY - 180) < 10, 'card should flip 180deg to show back face');
  assert.equal(activeRow, 1);
});

test('manifesto pose centers card and completes full 360deg rotation', () => {
  const m0 = computeManifestoCardPose(0, 1440, 900);
  const m1 = computeManifestoCardPose(1, 1440, 900);
  assert.equal(m0.x, 0);
  assert.equal(m0.rotY, 360);
  assert.equal(m1.rotY, 720);
});

test('lineup pose sweeps 2 slots left so third card lands at front-left at l=1', () => {
  const thirdAtEnd = computeLineupCardPose(2, 1, 1440, 900);
  const firstAtStart = computeLineupCardPose(0, 0, 1440, 900);
  assert.ok(Math.abs(thirdAtEnd.u) < 1e-6);
  assert.ok(Math.abs(thirdAtEnd.pose.x - firstAtStart.pose.x) < 1e-6);
});
