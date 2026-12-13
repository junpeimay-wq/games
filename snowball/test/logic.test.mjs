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
