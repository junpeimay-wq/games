'use strict';
// ゆきだるまスノーボール: 雪の坂を転がる雪玉を左右ドラッグで操り、
// 雪を集めて大きくする。木・岩で小さくなり、消えるか大木に当たると終了。
// スコア = 距離 + 最大サイズ + スター。自己ベスト更新時のみランキング自動記録。
import { loadHighScore, recordHighScore } from '../firebase-demo/score-service.js';
import { FIELD, START_RADIUS, MAX_RADIUS, HAT_RADIUS, SCARF_RADIUS, GOAL_M, nextMilestone, milestonesCrossed, speedAtDistance, spawnIntervalAt, meltRateAt, scoreFor, applyHit, isDead, pickKind, circlesHit } from './logic.js';

const W = FIELD.width, H = FIELD.height;
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const distEl = document.getElementById('dist');
const bestEl = document.getElementById('best');
const statusEl = document.getElementById('status');
const msgEl = document.getElementById('msg');

const BEST_KEY = 'snowball-best-score';
const BEST_DIST_KEY = 'snowball-best-distance';
let bestDist = Number.parseInt(localStorage.getItem(BEST_DIST_KEY) || '0', 10) || 0;
let best = Number.parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
bestEl.textContent = best;
loadHighScore('snowball').then((s) => {
  if (s !== null) { best = s; localStorage.setItem(BEST_KEY, String(best)); bestEl.textContent = best; }
}).catch((e) => console.error('Snowball cloud score error:', e));

let audioCtx = null;
function beep(freq, dur, type = 'sine', vol = 0.05, when = 0) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + when;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + dur);
  } catch {}
}
const sounds = {
  snow: () => beep(520 + Math.random() * 160, 0.07),
  star: () => { beep(880, 0.09); beep(1318, 0.12, 'sine', 0.05, 0.07); },
  hit: () => beep(150, 0.22, 'sawtooth', 0.06),
  end: () => { beep(523, 0.14); beep(392, 0.14, 'sine', 0.05, 0.14); beep(262, 0.28, 'sine', 0.05, 0.28); },
  goal: () => { beep(659, 0.1); beep(880, 0.1, 'sine', 0.05, 0.09); beep(1175, 0.16, 'sine', 0.05, 0.18); },
};

let phase = 'title'; // title | play | end
let elapsed = 0, distancePx = 0, starBonus = 0;
let ballX = W / 2, targetX = W / 2, radius = START_RADIUS, maxRadius = START_RADIUS;
let items = [], spawnTimer = 0, slowUntil = -1, shake = 0, recorded = false;
let prevDistM = 0, goalCleared = false, banner = null, confetti = [];
let flakes = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.4, v: 24 + Math.random() * 46 }));
let effects = [];
const keys = {};
const ballY = () => H - 150;
const distM = () => distancePx / 50;
const score = () => scoreFor(distM(), maxRadius, starBonus);

function reset() {
  elapsed = 0; distancePx = 0; starBonus = 0;
  ballX = targetX = W / 2; radius = maxRadius = START_RADIUS;
  items = []; spawnTimer = 0.5; slowUntil = -1; shake = 0; recorded = false; effects = [];
  prevDistM = 0; goalCleared = false; banner = null; confetti = [];
}
function start() {
  reset(); phase = 'play';
  msgEl.textContent = `ゴールは${GOAL_M}m！ ドラッグで左右にうごかそう！`;
  statusEl.textContent = 'プレイ中';
}
function end(reason) {
  phase = 'end'; sounds.end();
  const s = score();
  const d = Math.floor(distM());
  const next = nextMilestone(d);
  const toBest = bestDist - d;
  msgEl.textContent = `スコア ${s}点・${d}m！ ${next ? `つぎは${next}m` : ''}${toBest > 0 ? `（ベストまであと${toBest}m）` : ' ベスト更新！'} タップでもう一回`;
  if (d > bestDist) { bestDist = d; localStorage.setItem(BEST_DIST_KEY, String(bestDist)); }
  statusEl.textContent = reason;
  if (s > best && !recorded) {
    recorded = true; best = s;
    localStorage.setItem(BEST_KEY, String(best)); bestEl.textContent = best;
    recordHighScore('snowball', best).catch((e) => console.error('Snowball score record error:', e));
  }
}
function spawn() {
  const kind = pickKind(Math.random, distM());
  const r = kind === 'bigtree' ? 46 : kind === 'tree' ? 30 : kind === 'rock' ? 24 : kind === 'star' ? 18 : 26;
  items.push({ kind, x: 36 + Math.random() * (W - 72), y: -60, r, hit: false });
}
function update(dt) {
  for (const f of flakes) { f.y += f.v * dt; f.x += Math.sin(elapsed * 2 + f.y * 0.02) * 12 * dt; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } }
  if (phase !== 'play') return;
  elapsed += dt;
  if (keys.ArrowLeft || keys.a) targetX -= 380 * dt;
  if (keys.ArrowRight || keys.d) targetX += 380 * dt;
  targetX = Math.max(radius * 0.6, Math.min(W - radius * 0.6, targetX));
  ballX += (targetX - ballX) * Math.min(1, dt * 10);
  const speed = speedAtDistance(distM()) * (elapsed < slowUntil ? 0.45 : 1);
  distancePx += speed * dt;
  // とける（150m以降）: 雪を集め続けないと小さくなる
  radius -= meltRateAt(distM()) * dt;
  if (isDead(radius, null)) { end('とけて消えちゃった…'); }
  // マイルストーン到達: お祝い＋少し大きくなる（スコア計算は変えない）
  for (const m of milestonesCrossed(prevDistM, distM())) {
    sounds.goal();
    radius = Math.min(radius + 3, MAX_RADIUS); maxRadius = Math.max(maxRadius, radius);
    const clear = m === GOAL_M && !goalCleared;
    if (clear) goalCleared = true;
    banner = { text: clear ? '🎉 ゆきだるま完成！' : `🚩 ${m}m とうたつ！`, sub: clear ? 'クリア！ そのままエンドレスで記録に挑戦' : 'ボーナスで少し大きくなった', life: 2.2 };
    for (let i = 0; i < 36; i++) confetti.push({ x: Math.random() * W, y: -10 - Math.random() * 120, vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 130, r: 3 + Math.random() * 4, color: ['#ff5da2', '#4dd8ff', '#ffd23f', '#3dffc8'][i % 4] });
  }
  prevDistM = distM();
  if (banner) { banner.life -= dt; if (banner.life <= 0) banner = null; }
  for (const c of confetti) { c.x += c.vx * dt; c.y += c.vy * dt; }
  confetti = confetti.filter((c) => c.y < H + 16);
  spawnTimer -= dt;
  if (spawnTimer <= 0) { spawn(); spawnTimer = spawnIntervalAt(distM()) * (0.75 + Math.random() * 0.5); }
  for (const it of items) {
    it.y += speed * dt;
    if (!it.hit && circlesHit(ballX, ballY(), radius, it.x, it.y, it.r, it.kind === 'snow' || it.kind === 'star' ? 0.95 : 0.72)) {
      it.hit = true;
      if (it.kind === 'star') { starBonus += 300; sounds.star(); effects.push({ x: it.x, y: it.y, text: '+300', life: 0.9, color: '#ffd23f' }); }
      else if (it.kind === 'snow') sounds.snow();
      else { sounds.hit(); shake = 0.35; slowUntil = elapsed + 0.7; effects.push({ x: ballX, y: ballY() - radius, text: 'いたっ！', life: 0.8, color: '#ff6b6b' }); }
      radius = applyHit(radius, it.kind, distM());
      maxRadius = Math.max(maxRadius, radius);
      if (isDead(radius, it.kind)) { end(it.kind === 'bigtree' ? '大木にぶつかっちゃった…' : '雪玉が消えちゃった…'); }
    }
  }
  items = items.filter((it) => it.y < H + 80 && !(it.hit && (it.kind === 'snow' || it.kind === 'star')));
  for (const e of effects) { e.y -= 42 * dt; e.life -= dt; }
  effects = effects.filter((e) => e.life > 0);
  shake = Math.max(0, shake - dt);
  scoreEl.textContent = score();
  distEl.textContent = Math.floor(distancePx / 50);
}

function drawTree(x, y, r, big) {
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - r * 0.14, y + r * 0.4, r * 0.28, r * 0.7);
  ctx.fillStyle = big ? '#14532d' : '#1d6b45';
  for (let i = 0; i < 3; i++) {
    const w = r * (1.15 - i * 0.26), top = y - r * (0.5 + i * 0.55);
    ctx.beginPath(); ctx.moveTo(x - w, top + r * 0.85); ctx.lineTo(x + w, top + r * 0.85); ctx.lineTo(x, top); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath(); ctx.arc(x, y - r * 1.55, r * 0.18, 0, 7); ctx.fill();
}
function draw() {
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#bfe3ff'); grad.addColorStop(0.45, '#eaf6ff'); grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad; ctx.fillRect(-12, -12, W + 24, H + 24);
  // 遠くの山
  ctx.fillStyle = '#9fc7e8';
  const off = (distancePx * 0.15) % 240;
  for (let i = -1; i < 3; i++) {
    const x = i * 240 - off + 60;
    ctx.beginPath(); ctx.moveTo(x - 130, 150); ctx.lineTo(x, 40); ctx.lineTo(x + 130, 150); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 34, 82); ctx.lineTo(x, 40); ctx.lineTo(x + 34, 82); ctx.lineTo(x + 12, 72); ctx.lineTo(x, 84); ctx.lineTo(x - 14, 70); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9fc7e8';
  }
  // 坂のすじ
  ctx.strokeStyle = 'rgba(140,190,230,.45)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const laneOff = distancePx % 90;
  for (const lx of [70, 210, 350]) for (let y = -90 + laneOff; y < H; y += 90) { ctx.beginPath(); ctx.moveTo(lx, y); ctx.lineTo(lx, y + 42); ctx.stroke(); }
  for (const it of items) {
    if (it.kind === 'snow') {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#9cc8ec'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(it.x - it.r * 0.55, it.y + it.r * 0.28, it.r * 0.52, Math.PI, 0);
      ctx.arc(it.x, it.y + it.r * 0.28, it.r * 0.72, Math.PI, 0);
      ctx.arc(it.x + it.r * 0.55, it.y + it.r * 0.28, it.r * 0.52, Math.PI, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('❄', it.x, it.y + 2);
    } else if (it.kind === 'star') {
      ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#e09f00'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? it.r * 0.48 : it.r; const x = it.x + Math.cos(a) * rr, y = it.y + Math.sin(a) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (it.kind === 'rock') {
      ctx.fillStyle = '#8b93a1'; ctx.strokeStyle = '#646c7a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(it.x - it.r, it.y + it.r * 0.7); ctx.lineTo(it.x - it.r * 0.5, it.y - it.r * 0.6); ctx.lineTo(it.x + it.r * 0.4, it.y - it.r * 0.85); ctx.lineTo(it.x + it.r, it.y + it.r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(it.x, it.y - it.r * 0.72, it.r * 0.42, it.r * 0.2, 0, 0, 7); ctx.fill();
    } else drawTree(it.x, it.y, it.r, it.kind === 'bigtree');
  }
  // 雪玉
  const y = ballY(), r = radius;
  ctx.fillStyle = 'rgba(120,170,215,.35)';
  ctx.beginPath(); ctx.ellipse(ballX, y + r * 0.92, r * 0.95, r * 0.24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#a9cdea'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(ballX, y, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8f5ff'; ctx.beginPath(); ctx.arc(ballX - r * 0.34, y - r * 0.38, r * 0.34, 0, 7); ctx.fill();
  // 顔
  ctx.fillStyle = '#263238';
  ctx.beginPath(); ctx.arc(ballX - r * 0.34, y - r * 0.12, Math.max(2.6, r * 0.09), 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ballX + r * 0.34, y - r * 0.12, Math.max(2.6, r * 0.09), 0, 7); ctx.fill();
  ctx.fillStyle = '#ff8c42';
  ctx.beginPath(); ctx.moveTo(ballX, y + r * 0.02); ctx.lineTo(ballX + r * 0.52, y + r * 0.16); ctx.lineTo(ballX, y + r * 0.24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,150,170,.75)';
  ctx.beginPath(); ctx.arc(ballX - r * 0.58, y + r * 0.22, r * 0.17, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ballX + r * 0.58, y + r * 0.22, r * 0.17, 0, 7); ctx.fill();
  if (radius >= SCARF_RADIUS) { // マフラー
    ctx.fillStyle = '#e63950';
    ctx.beginPath(); ctx.ellipse(ballX, y + r * 0.78, r * 0.82, r * 0.24, 0, 0, 7); ctx.fill();
    ctx.fillRect(ballX + r * 0.42, y + r * 0.82, r * 0.3, r * 0.62);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(ballX + r * 0.42, y + r * 1.12, r * 0.3, r * 0.12);
  }
  if (radius >= HAT_RADIUS) { // 帽子
    ctx.fillStyle = '#e63950';
    ctx.beginPath(); ctx.ellipse(ballX, y - r * 0.86, r * 0.78, r * 0.22, -0.08, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(ballX, y - r * 0.9, r * 0.52, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ballX + r * 0.52, y - r * 1.18, r * 0.2, 0, 7); ctx.fill();
  }
  // 降る雪
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  for (const f of flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
  ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
  for (const e of effects) { ctx.fillStyle = e.color; ctx.strokeStyle = 'rgba(38,50,56,.6)'; ctx.lineWidth = 4; ctx.strokeText(e.text, e.x, e.y); ctx.fillText(e.text, e.x, e.y); }
  // ゴール表示（常時）: 次のマイルストーンまでの進み具合
  if (phase === 'play') {
    const d = distM(), next = nextMilestone(d);
    ctx.fillStyle = 'rgba(20,40,70,.72)';
    ctx.beginPath(); ctx.roundRect(12, 10, W - 24, 58, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(next ? `🚩 つぎのゴール ${next}m` : '🚩 エンドレス挑戦中', 24, 36);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(next ? `あと ${Math.max(0, Math.ceil(next - d))}m` : `${Math.floor(d)}m`, W - 24, 36);
    // 進捗バー（前のマイルストーン→次）
    const prev = next ? (d < 50 ? 0 : [50,100,200,300,400,500,750,1000,1500,2000].filter((m) => m < next).pop() || 0) : 0;
    const ratio = next ? Math.min(1, (d - prev) / (next - prev)) : 1;
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ctx.beginPath(); ctx.roundRect(24, 46, W - 48, 12, 6); ctx.fill();
    ctx.fillStyle = '#3dffc8';
    if (ratio > 0) { ctx.beginPath(); ctx.roundRect(24, 46, (W - 48) * ratio, 12, 6); ctx.fill(); }
    ctx.fillStyle = 'rgba(20,40,70,.72)';
    ctx.beginPath(); ctx.roundRect(12, 74, 250, 30, 10); ctx.fill();
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#bfe3ff';
    const toBest = bestDist - Math.floor(d);
    ctx.fillText(bestDist > 0 ? (toBest > 0 ? `ベスト ${bestDist}m まで あと${toBest}m` : '🏆 ベスト更新中！') : `ゴール ${GOAL_M}m でゆきだるま完成`, 24, 94);
  }
  for (const c of confetti) { ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill(); }
  if (banner && phase === 'play') {
    ctx.fillStyle = 'rgba(20,40,70,.78)';
    ctx.beginPath(); ctx.roundRect(36, 150, W - 72, 92, 16); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 32px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(banner.text, W / 2, 196);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif';
    ctx.fillText(banner.sub, W / 2, 226);
  }
  if (phase === 'title') {
    ctx.fillStyle = 'rgba(20,40,70,.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif';
    ctx.fillText('⛄ ゆきだるま', W / 2, 240);
    ctx.fillText('スノーボール', W / 2, 292);
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('雪をあつめて 大きくなろう！', W / 2, 340);
    ctx.font = 'bold 20px sans-serif'; ctx.fillStyle = '#ffd23f';
    ctx.fillText(`🚩 ゴール ${GOAL_M}m でゆきだるま完成！`, W / 2, 378);
    ctx.font = '17px sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText('50m・100m・200m…と進むほど難しくなるよ', W / 2, 406);
    if (bestDist > 0) ctx.fillText(`ベスト ${bestDist}m`, W / 2, 434);
    ctx.font = '19px sans-serif';
    ctx.fillText('タップでスタート', W / 2, 472);
  } else if (phase === 'end') {
    ctx.fillStyle = 'rgba(20,40,70,.5)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 34px sans-serif';
    ctx.fillText('おしまい！', W / 2, 252);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`スコア ${score()} 点`, W / 2, 306);
    ctx.font = '19px sans-serif';
    const dEnd = Math.floor(distM()), nextEnd = nextMilestone(dEnd);
    ctx.fillText(`${dEnd}m すすんだよ${goalCleared ? '（クリア済み🎉）' : ''}`, W / 2, 340);
    ctx.font = 'bold 20px sans-serif'; ctx.fillStyle = '#ffd23f';
    ctx.fillText(nextEnd ? `つぎの目標 🚩 ${nextEnd}m（あと${nextEnd - dEnd}m）` : 'エンドレス記録に挑戦中！', W / 2, 374);
    ctx.font = '17px sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(bestDist > dEnd ? `ベスト ${bestDist}m まで あと${bestDist - dEnd}m` : '🏆 ベスト更新！', W / 2, 402);
    ctx.font = '19px sans-serif';
    ctx.fillText('タップでもう一回', W / 2, 440);
  }
  ctx.restore();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  update(dt); draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function pointerX(e) {
  const rect = canvas.getBoundingClientRect();
  return (e.clientX - rect.left) / rect.width * W;
}
let dragging = false;
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (phase !== 'play') { start(); return; }
  dragging = true; targetX = pointerX(e);
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => { if (dragging && phase === 'play') targetX = pointerX(e); });
canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointercancel', () => { dragging = false; });
window.addEventListener('keydown', (e) => {
  keys[e.key] = true;
  if ((e.key === 'Enter' || e.key === ' ') && phase !== 'play') { e.preventDefault(); start(); }
  if (e.key.startsWith('Arrow')) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.key] = false; });
