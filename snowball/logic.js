'use strict';
// ゆきだるまスノーボール 純粋ロジック（テスト対象）
export const FIELD = { width: 420, height: 640 };
export const START_RADIUS = 24;
export const MAX_RADIUS = 72;
export const DEATH_RADIUS = 13;
export const HAT_RADIUS = 40;
export const SCARF_RADIUS = 56;

// ゴール: 500mで「ゆきだるま完成！」クリア、その後はエンドレスで記録更新
export const GOAL_M = 500;
export const MILESTONES = [50, 100, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000];

export function nextMilestone(distanceM) {
  for (const m of MILESTONES) if (distanceM < m) return m;
  return null;
}
export function milestonesCrossed(prevM, curM) {
  return MILESTONES.filter((m) => prevM < m && curM >= m);
}

// 難易度は距離で上がる: 速度 190→460px/s（500mで約415）
export function speedAtDistance(distanceM) {
  return Math.min(190 + distanceM * 0.45, 460);
}
export function speedAt(elapsed) { // 旧API互換
  return Math.min(190 + elapsed * 2.4, 430);
}
// 障害物の割合: 0mで28% → 300mで48% → 500m以降55%上限
export function obstacleRateAt(distanceM) {
  return Math.min(0.28 + distanceM * 0.00067, 0.55);
}
// 出現間隔（秒）: 0.85 → 0.38
export function spawnIntervalAt(distanceM) {
  return Math.max(0.38, 0.85 - distanceM * 0.00094);
}
// とける速さ（半径/秒）: 150mから少しずつ。雪だけでは維持しにくくなる
export function meltRateAt(distanceM) {
  if (distanceM < 150) return 0;
  return Math.min(0.35 + (distanceM - 150) * 0.0024, 1.6);
}
export function scoreFor(distanceM, maxRadius, starBonus) {
  return Math.floor(distanceM) * 10 + Math.round(maxRadius) * 20 + starBonus;
}
export function applyHit(radius, kind, distanceM = 0) {
  if (kind === 'snow') return Math.min(radius + 3.5, MAX_RADIUS);
  if (kind === 'star') return Math.min(radius + 2, MAX_RADIUS);
  // ぶつかった時の縮みは距離で少し増える（-9 → -12）
  if (kind === 'tree' || kind === 'rock') return radius - Math.min(9 + distanceM * 0.006, 12);
  return radius;
}
export function isDead(radius, kind) {
  return kind === 'bigtree' || radius < DEATH_RADIUS;
}
// 出現種別: 距離が伸びるほど障害物と大木が増える
export function pickKind(rng, distanceM) {
  const obstacle = obstacleRateAt(distanceM);
  const bigShare = Math.min(0.04 + distanceM * 0.00036, 0.22); // 大木の割合（障害物内）
  const r = rng();
  if (r < 0.10) return 'star';
  if (r < 0.10 + obstacle * (1 - bigShare) * 0.62) return 'tree';
  if (r < 0.10 + obstacle * (1 - bigShare)) return 'rock';
  if (r < 0.10 + obstacle) return 'bigtree';
  return 'snow';
}
export function circlesHit(ax, ay, ar, bx, by, br, shrink = 0.82) {
  const dx = ax - bx, dy = ay - by, rr = (ar + br) * shrink;
  return dx * dx + dy * dy < rr * rr;
}
