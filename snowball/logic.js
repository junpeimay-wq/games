'use strict';
// ゆきだるまスノーボール 純粋ロジック（テスト対象）
export const FIELD = { width: 420, height: 640 };
export const START_RADIUS = 24;
export const MAX_RADIUS = 72;
export const DEATH_RADIUS = 13;
export const HAT_RADIUS = 40;
export const SCARF_RADIUS = 56;

export function speedAt(elapsed) {
  return Math.min(190 + elapsed * 2.4, 430);
}
export function scoreFor(distanceM, maxRadius, starBonus) {
  return Math.floor(distanceM) * 10 + Math.round(maxRadius) * 20 + starBonus;
}
export function applyHit(radius, kind) {
  if (kind === 'snow') return Math.min(radius + 3.5, MAX_RADIUS);
  if (kind === 'star') return Math.min(radius + 2, MAX_RADIUS);
  if (kind === 'tree' || kind === 'rock') return radius - 9;
  return radius;
}
export function isDead(radius, kind) {
  return kind === 'bigtree' || radius < DEATH_RADIUS;
}
// 出現種別: 雪多め、障害物は時間で少し増える
export function pickKind(rng, elapsed) {
  const obstacle = Math.min(0.30 + elapsed * 0.0015, 0.42);
  const r = rng();
  if (r < 0.10) return 'star';
  if (r < 0.10 + obstacle * 0.55) return 'tree';
  if (r < 0.10 + obstacle * 0.85) return 'rock';
  if (r < 0.10 + obstacle) return 'bigtree';
  return 'snow';
}
export function circlesHit(ax, ay, ar, bx, by, br, shrink = 0.82) {
  const dx = ax - bx, dy = ay - by, rr = (ar + br) * shrink;
  return dx * dx + dy * dy < rr * rr;
}
