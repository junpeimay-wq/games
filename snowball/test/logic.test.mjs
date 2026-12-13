import test from 'node:test';
import assert from 'node:assert/strict';
import { speedAt, scoreFor, applyHit, isDead, pickKind, circlesHit, MAX_RADIUS } from '../logic.js';

test('speed increases and caps', () => {
  assert.ok(speedAt(60) > speedAt(0));
  assert.equal(speedAt(10000), 430);
});
test('score combines distance, size, stars', () => {
  assert.equal(scoreFor(100.9, 50, 300), 1000 + 1000 + 300);
});
test('snow and star grow, obstacles shrink', () => {
  assert.ok(applyHit(24, 'snow') > 24);
  assert.ok(applyHit(24, 'tree') < 24);
  assert.equal(applyHit(MAX_RADIUS, 'snow'), MAX_RADIUS);
});
test('death by big tree or shrinking away', () => {
  assert.equal(isDead(60, 'bigtree'), true);
  assert.equal(isDead(12, 'tree'), true);
  assert.equal(isDead(30, 'tree'), false);
});
test('pickKind returns known kinds', () => {
  for (const r of [0.05, 0.2, 0.35, 0.45, 0.9]) {
    assert.ok(['star','tree','rock','bigtree','snow'].includes(pickKind(() => r, 30)));
  }
  assert.equal(pickKind(() => 0.99, 0), 'snow');
});
test('circle collision', () => {
  assert.equal(circlesHit(0, 0, 20, 10, 0, 20), true);
  assert.equal(circlesHit(0, 0, 20, 100, 0, 20), false);
});

import { GOAL_M, nextMilestone, milestonesCrossed, speedAtDistance, obstacleRateAt, spawnIntervalAt, meltRateAt } from '../logic.js';

test('milestones and goal', () => {
  assert.equal(GOAL_M, 500);
  assert.equal(nextMilestone(0), 50);
  assert.equal(nextMilestone(50), 100);
  assert.equal(nextMilestone(499), 500);
  assert.equal(nextMilestone(500), 750);
  assert.deepEqual(milestonesCrossed(49, 101), [50, 100]);
  assert.deepEqual(milestonesCrossed(100, 100), []);
});
test('difficulty rises with distance', () => {
  assert.ok(speedAtDistance(300) > speedAtDistance(0));
  assert.equal(speedAtDistance(10000), 460);
  assert.ok(obstacleRateAt(300) > obstacleRateAt(0));
  assert.equal(obstacleRateAt(10000), 0.55);
  assert.ok(spawnIntervalAt(500) < spawnIntervalAt(0));
  assert.equal(meltRateAt(100), 0);
  assert.ok(meltRateAt(500) > meltRateAt(200));
});
test('hit shrink grows with distance, snow unchanged', () => {
  assert.ok(applyHit(50, 'tree', 500) < applyHit(50, 'tree', 0));
  assert.equal(applyHit(24, 'snow', 500), applyHit(24, 'snow', 0));
});
test('obstacles dominate late game', () => {
  let snow = 0, obstacle = 0;
  for (let i = 0; i < 1000; i++) {
    const k = pickKind(() => i / 1000, 500);
    if (k === 'snow') snow++; else if (k !== 'star') obstacle++;
  }
  assert.ok(obstacle > snow, `obstacle ${obstacle} snow ${snow}`);
});
