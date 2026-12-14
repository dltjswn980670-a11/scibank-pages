/* PIXELFX-PC START — pc-fx.js
 * 도트 효과 모음 (PC에서 만든 1차 그래픽 작업). 게임 본문과 떨어진 파일이라 합치기 쉽게 했다.
 * 효과 설계는 pixelfx(MIT, patch-gg/pixelfx)의 hit-spark·collect-burst를 참고해 새로 짰다
 *   (원 아이디어: Sprite Fusion 오픈소스 VFX, MIT, Copyright (c) 2026 Hugo Duprez).
 * 쓰는 법: 게임이 window.__pcfx.hit(scene,pos) / collect(scene,pos) / reward() 를 부른다.
 * 각 효과는 작은 캔버스에 점 단위로 그려 THREE.Sprite(가장 가까운 픽셀 필터)로 띄운다.
 * three.js는 게임과 같은 주소(0.170)를 불러와 같은 모듈을 함께 쓴다.
 */
/* (PC 작업본 pc-fx.js를 한 파일로 합침 · 12-09) */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const TAU = Math.PI * 2;
const hex = s => { const n = parseInt(s.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const PAL = {
  fire: ['#4a1712', '#c9281f', '#f2561d', '#ff8a2a', '#ffe26b', '#fff3a6', '#ffffff'].map(hex),  // 캐기·베기
  steel: ['#1b2440', '#3a4f86', '#5f86c9', '#8fb8f0', '#cfe6ff', '#eef7ff', '#ffffff'].map(hex), // 사냥(검)
  mint: ['#062a26', '#0f5a4c', '#1f9a7a', '#3fd0a0', '#8ff0c8', '#d2fff0', '#ffffff'].map(hex),  // 줍기
  gold: ['#3a1e06', '#7a4410', '#c07a18', '#f0b030', '#ffd860', '#fff2b0', '#ffffff'].map(hex),  // 보상
  blood: ['#2a0610', '#6a0e1e', '#b01e2e', '#e8443a', '#ff8a6a', '#ffd0b8', '#ffffff'].map(hex), // 내가 맞을 때
  water: ['#06203a', '#0e4a7a', '#1f7ac0', '#3fa8e8', '#8fd8ff', '#d6f4ff', '#ffffff'].map(hex), // 물보라
  heal: ['#06281a', '#0e5a30', '#1f9a4a', '#3fd06a', '#8ff09a', '#d8ffd8', '#ffffff'].map(hex),  // 회복
  warp: ['#0a1240', '#1e2a8a', '#3a5ad8', '#5aa0ff', '#8ff7ff', '#e0ffff', '#ffffff'].map(hex),  // 워프
};
const tint = c => { const b = hex(typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c), m = (k, f) => b.map(v => Math.max(0, Math.min(255, Math.round(v * f + k)))); return [m(-40, .35), m(-20, .6), m(0, .85), b, m(40, 1), m(110, 1), [255, 255, 255]]; };
const W = PAL.fire[6];
// 4×4 바이엘 행렬: 반투명을 '점이 듬성듬성 찍히는' 도트식 투명도로 바꾼다
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

/* ── 점 그리기 도구 ── */
class Painter {
  constructor(w, h) {
    this.w = w; this.h = h; this.ox = w >> 1; this.oy = h >> 1;
    this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h;
    this.cx = this.cv.getContext('2d'); this.img = this.cx.createImageData(w, h); this.d = this.img.data;
  }
  clear() { this.d.fill(0); }
  px(x, y, c, a = 1) {
    x = Math.round(x + this.ox); y = Math.round(y + this.oy);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    if (a < 1 && a <= BAYER[(y & 3) * 4 + (x & 3)]) return;
    const i = (y * this.w + x) * 4, d = this.d; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  disc(x, y, r, c, a = 1) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + .5) this.px(x + dx, y + dy, c, a); }
  glow(x, y, r, c, a) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const q = Math.hypot(dx, dy) / r; if (q < 1) this.px(x + dx, y + dy, c, a * (1 - q) * (1 - q)); } }
  ring(x, y, r, c, a = 1) { const n = Math.max(12, Math.ceil(r * 7)); for (let i = 0; i < n; i++) { const t = i / n * TAU; this.px(x + Math.cos(t) * r, y + Math.sin(t) * r, c, a); } }
  line(x0, y0, x1, y1, col, a = 1) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L * 2)); for (let i = 0; i <= n; i++) { const u = i / n; this.px(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, col(u), a); } }
  flush() { this.cx.putImageData(this.img, 0, 0); }
}
const rng = (a, b) => a + Math.random() * (b - a);

/* ── 효과 1: 맞은 자리 불꽃 (캐기·베기·사냥) ── */
function hitSpark(C) {
  const A = rng(-.4, .4) - Math.PI / 2 + (Math.random() < .5 ? -.9 : .9); // 비스듬히 위로
  const rays = [[A, rng(16, 19), 1.8], [A + Math.PI, rng(4, 6), 1.8], [A - Math.PI / 2, rng(8, 10), 2], [A + Math.PI / 2, rng(6, 7), 1.8]];
  const ps = [];
  for (let i = 0; i < 8; i++) { const a = A + rng(-.7, .7), v = rng(80, 170); ps.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rng(.22, .4), age: 0, c: i < 5 ? W : C[4], tr: [] }); }
  for (let i = 0; i < 5; i++) { const a = A + rng(-1.2, .6), v = rng(40, 90); ps.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: rng(.3, .45), age: 0, c: C[[5, 4, 3][i % 3]], tr: [], grit: 1 }); }
  const ray = (p, a, L, w, from) => { const c = Math.cos(a), s = Math.sin(a); for (let d = from * L; d <= L; d += .5) { const u = d / L, hw = w * Math.pow(1 - u, 1.6), col = u < .3 ? W : u < .62 ? C[5] : u < .88 ? C[4] : C[3]; p.px(c * d, s * d, col); for (let o = .5; o <= hw; o += .5) { p.px(c * d - s * o, s * d + c * o, C[4]); p.px(c * d + s * o, s * d - c * o, C[4]); } } };
  const diamond = (p, r) => { for (let dy = -r - 1; dy <= r + 1; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) { const m = Math.abs(dx) + Math.abs(dy); if (m <= r) p.px(dx, dy, W); else if (m === r + 1) p.px(dx, dy, C[3]); } };
  let t = 0;
  return {
    size: 48, dur: .5,
    step(dt, p) {
      t += dt;
      for (const q of ps) { if (q.age > q.life) continue; q.age += dt; q.tr.unshift([q.x, q.y]); if (q.tr.length > 3) q.tr.pop(); q.vy += 380 * dt; q.vx *= 1 - dt * 3; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > 14) { q.y = 14; q.vy *= -.35; } }
      const pop = Math.exp(-t / .05); if (pop > .03) { p.glow(0, 0, 12, C[4], .55 * pop); p.glow(0, 0, 5, W, .5 * pop); }
      for (const q of ps) { if (q.age > q.life) continue; const k = 1 - q.age / q.life; if (!q.grit) q.tr.forEach(([x, y], i) => i && p.px(x, y, i < 2 ? C[4] : C[3], k)); p.px(q.x, q.y, k > .5 ? q.c : C[3]); }
      if (t < .035) { rays.forEach(r => ray(p, r[0], r[1], r[2], 0)); diamond(p, 3); }
      else if (t < .07) { rays.forEach(r => ray(p, r[0], r[1] * 1.2, r[2] * .55, .12)); diamond(p, 2); }
      else if (t < .11) { const r = rays[0]; ray(p, r[0], r[1] * 1.3, .5, .45); }
      return t < .5;
    },
  };
}

/* ── 효과 2: 줍는 순간 반짝 (번쩍 → 고리 → 휘어 나가는 별) ── */
function collectBurst(C) {
  const stars = Array.from({ length: 10 }, (_, i) => ({ x: 0, y: 0, a: i / 10 * TAU + rng(-.2, .2), sp: rng(70, 110) * (i % 3 ? .85 : 1.1), turn: (i % 2 ? 1 : -1) * rng(2.5, 5), life: rng(.6, .95), age: 0, big: i % 3 === 0, c: i % 4 === 0 ? W : i % 2 ? C[5] : C[4], ph: rng(0, TAU), tr: [] }));
  let t = 0;
  const glint = (p, x, y, r, c) => { p.px(x, y, W); for (let i = 1; i <= r; i++) { const col = i < r ? c : C[3]; p.px(x + i, y, col); p.px(x - i, y, col); p.px(x, y + i, col); p.px(x, y - i, col); } };
  return {
    size: 64, dur: 1,
    step(dt, p) {
      t += dt;
      for (const s of stars) { if (s.age > s.life) continue; s.age += dt; s.tr.unshift([s.x, s.y]); if (s.tr.length > 4) s.tr.pop(); s.a += s.turn * dt * Math.max(0, 1 - s.age * 1.5); s.sp -= s.sp * 4.3 * dt; s.x += Math.cos(s.a) * s.sp * dt; s.y += Math.sin(s.a) * s.sp * dt + 6 * s.age * dt; }
      if (t < .07) p.disc(0, 0, Math.round(4 * (1 - t / .07)) + 1, W);
      if (t < .16) { const k = 1 - t / .16, L = 14 * k; for (const [dx, dy, l] of [[1, 0, 1], [-1, 0, 1], [0, 1, .6], [0, -1, .6]]) p.line(0, 0, dx * L * l, dy * L * l, u => u < .3 ? W : u < .65 ? C[5] : C[4]); p.glow(0, 0, Math.round(10 * k + 3), C[4], .6 * k); }
      const u1 = t / .32; if (u1 < 1) p.ring(0, 0, 2 + 13 * (1 - Math.pow(2, -10 * u1)), u1 < .3 ? W : C[5], 1.3 - u1 * 1.2);
      const u2 = (t - .04) / .5; if (u2 > 0 && u2 < 1) p.ring(0, 0, 2 + 9 * (1 - Math.pow(1 - u2, 3)), C[4], 1 - u2);
      for (const s of stars) {
        if (s.age > s.life) continue; const k = 1 - s.age / s.life;
        s.tr.forEach(([x, y], i) => i && p.px(x, y, i < 2 ? C[4] : C[3], (1 - i / 4) * k * 1.4));
        if (k < .3 && Math.sin(s.age * 40 + s.ph) < 0) continue;
        glint(p, s.x, s.y, s.big && k > .4 ? 2 : 1, s.c);
      }
      return t < 1;
    },
  };
}

/* ── 효과 3: 보상 받기 (화면 가운데 햇살 + 반짝이) ── */
function sunburst(C) {
  const n = 12, rays = Array.from({ length: n }, (_, i) => ({ a: i / n * TAU + rng(-.08, .08), L: i % 2 ? rng(26, 32) : rng(40, 48) }));
  const sp = Array.from({ length: 22 }, () => { const a = rng(0, TAU), v = rng(40, 110); return { x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: rng(.7, 1.3), age: 0, c: Math.random() < .3 ? W : C[Math.random() < .5 ? 5 : 4], ph: rng(0, TAU) }; });
  let t = 0;
  return {
    size: 128, dur: 1.4,
    step(dt, p) {
      t += dt; const spin = t * .6;
      const grow = Math.min(1, t / .18), fade = t < .9 ? 1 : Math.max(0, 1 - (t - .9) / .5);
      p.glow(0, 0, Math.round(30 * grow) + 2, C[4], .6 * fade);
      for (const r of rays) { const a = r.a + spin, L = r.L * grow; p.line(0, 0, Math.cos(a) * L, Math.sin(a) * L, u => u < .25 ? W : u < .6 ? C[5] : C[4], fade * (1 - .0)); }
      p.disc(0, 0, Math.round(6 * grow * (t < .5 ? 1 : fade)), W, fade);
      p.ring(0, 0, 8 + t * 60, C[5], Math.max(0, 1 - t * 1.4));
      for (const s of sp) { if (s.age > s.life) continue; s.age += dt; s.vy += 60 * dt; s.vx *= 1 - dt * 1.5; s.x += s.vx * dt; s.y += s.vy * dt; const k = 1 - s.age / s.life; if (k < .35 && Math.sin(s.age * 40 + s.ph) < 0) continue; p.px(s.x, s.y, s.c); if (k > .5) { p.px(s.x + 1, s.y, s.c, .6); p.px(s.x - 1, s.y, s.c, .6); p.px(s.x, s.y + 1, s.c, .6); p.px(s.x, s.y - 1, s.c, .6); } }
      return t < 1.4;
    },
  };
}

/* ── 12-09 추가 효과 (같은 점 그리기 방식, pixelfx의 poof·splash·heal·warp-in·level-up을 참고해 새로 짬) ── */
/* 효과 4: 괴물이 쓰러질 때 — 연기 뭉치 + 몸 색 조각 */
function poof(C) {
  const puffs = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU + rng(-.3, .3), v = rng(18, 34); return { x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 10, r: rng(3, 6), life: rng(.45, .7), age: 0 }; });
  const bits = Array.from({ length: 14 }, () => { const a = rng(0, TAU), v = rng(60, 130); return { x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: rng(.4, .7), age: 0, c: C[[3, 4, 2][Math.floor(rng(0, 3))]] }; });
  const SM = [[255, 255, 255], [220, 220, 228], [170, 172, 186], [120, 120, 138]];
  let t = 0;
  return { size: 64, step(dt, p) {
    t += dt;
    if (t < .06) p.disc(0, 0, 7, SM[0]);
    for (const q of puffs) { if (q.age > q.life) continue; q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 3; q.vy *= 1 - dt * 3; const k = q.age / q.life, r = Math.round(q.r * (1 + k * .8)); p.disc(q.x, q.y, r, SM[Math.min(3, Math.floor(k * 4))], 1.2 - k); if (k < .5) p.disc(q.x - 1, q.y - 1, Math.max(1, r - 2), SM[0], 1 - k * 2); }
    for (const q of bits) { if (q.age > q.life) continue; q.age += dt; q.vy += 300 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const k = 1 - q.age / q.life; p.px(q.x, q.y, q.c); if (k > .5) p.px(q.x + 1, q.y, q.c); }
    return t < .75; } };
}
/* 효과 5: 물보라 (낚시로 건질 때) */
function splash(C) {
  const drops = Array.from({ length: 18 }, (_, i) => { const a = -Math.PI / 2 + rng(-.9, .9), v = rng(70, 140); return { x: rng(-3, 3), y: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rng(.45, .75), age: 0, c: C[[4, 5, 6, 3][i % 4]], tr: [] }; });
  let t = 0;
  return { size: 64, step(dt, p) {
    t += dt;
    const u = t / .5; if (u < 1) { const rx = 4 + 20 * (1 - Math.pow(1 - u, 2)); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; p.px(Math.cos(a) * rx, 10 + Math.sin(a) * rx * .3, u < .4 ? C[5] : C[4], 1.2 - u); } }
    if (t < .12) { for (let y = 0; y > -18 * (1 - t / .12); y -= .5) p.px(0, 8 + y, C[6]); p.disc(0, 8, 3, C[5]); }
    for (const q of drops) { if (q.age > q.life) continue; q.age += dt; q.tr.unshift([q.x, q.y]); if (q.tr.length > 3) q.tr.pop(); q.vy += 330 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const k = 1 - q.age / q.life; q.tr.forEach(([x, y], i) => i && p.px(x, y, C[3], k)); p.px(q.x, q.y, q.c); }
    return t < .8; } };
}
/* 효과 6: 회복 — 초록 십자가가 떠오르며 반짝 */
function healUp(C) {
  const pl = Array.from({ length: 7 }, (_, i) => ({ x: rng(-14, 14), y: rng(4, 14), vy: rng(-32, -20), d: rng(0, .35), life: rng(.6, .9), age: 0, big: i % 3 === 0 }));
  let t = 0;
  const cross = (p, x, y, r, k) => { for (let i = -r; i <= r; i++) { p.px(x + i, y, Math.abs(i) < r ? C[5] : C[3], k); p.px(x, y + i, Math.abs(i) < r ? C[5] : C[3], k); } p.px(x, y, C[6], k); };
  return { size: 48, step(dt, p) {
    t += dt;
    const u = t / .45; if (u < 1) { p.ring(0, 10, 4 + 14 * u, C[4], 1 - u); p.glow(0, 4, 12, C[3], .4 * (1 - u)); }
    for (const q of pl) { if (t < q.d || q.age > q.life) continue; q.age += dt; q.y += q.vy * dt; const k = 1 - q.age / q.life; cross(p, q.x, q.y, q.big ? 3 : 2, Math.min(1, k * 1.6)); }
    return t < 1.3; } };
}
/* 효과 7: 워프 도착 — 안으로 감기는 빛 알갱이 + 바닥 고리 */
function warpIn(C) {
  const ps = Array.from({ length: 24 }, (_, i) => ({ a: i / 24 * TAU, r: rng(20, 28), h: rng(-22, 8), sp: rng(3, 5), c: C[[4, 5, 6][i % 3]] }));
  let t = 0;
  return { size: 64, step(dt, p) {
    t += dt; const u = Math.min(1, t / .55);
    for (const q of ps) { q.a += q.sp * dt; const r = q.r * (1 - u), x = Math.cos(q.a) * r, y = q.h * (1 - u * .7) + Math.sin(q.a) * r * .25; p.px(x, y, q.c); if (u < .6) p.px(x, y + 1, C[3], .6); }
    if (u >= 1) { const v = (t - .55) / .35; if (v < 1) { p.ring(0, 14, 4 + 22 * v, C[5], 1 - v); p.disc(0, 0, Math.round(5 * (1 - v)), C[6]); for (let y = -28; y < 14; y++) p.px(0, y, C[5], (1 - v) * .9); } }
    return t < .9; } };
}
/* 효과 8: 레벨업 (화면 가운데) — 금빛 고리 두 겹 + 위로 솟는 빛줄기와 별 */
function levelUp(C) {
  const cols = Array.from({ length: 9 }, (_, i) => ({ x: (i - 4) * 9 + rng(-2, 2), d: rng(0, .25), L: rng(30, 55) }));
  const st = Array.from({ length: 26 }, () => ({ x: rng(-50, 50), y: rng(10, 40), vy: rng(-90, -40), life: rng(.6, 1.2), age: 0, d: rng(0, .4), ph: rng(0, TAU), c: Math.random() < .3 ? [255, 255, 255] : C[Math.random() < .5 ? 5 : 4] }));
  let t = 0;
  return { size: 128, step(dt, p) {
    t += dt; const fade = t < 1.1 ? 1 : Math.max(0, 1 - (t - 1.1) / .5);
    for (const c of cols) { const u = Math.max(0, Math.min(1, (t - c.d) / .35)); if (u <= 0) continue; const top = 30 - c.L * u; for (let y = 30; y > top; y -= 1) { const k = (30 - y) / c.L; p.px(c.x, y, k < .3 ? C[6] : k < .7 ? C[5] : C[4], fade * (1 - k * .6)); } }
    const u1 = Math.min(1, t / .4); p.ring(0, 30, 6 + 40 * u1, C[5], (1.2 - u1) * fade); p.ring(0, 30, 4 + 26 * u1, C[4], (1 - u1 * .5) * fade);
    for (const s of st) { if (t < s.d || s.age > s.life) continue; s.age += dt; s.y += s.vy * dt; const k = 1 - s.age / s.life; if (k < .3 && Math.sin(s.age * 40 + s.ph) < 0) continue; p.px(s.x, s.y, s.c); if (k > .5) { p.px(s.x + 1, s.y, s.c, .7); p.px(s.x - 1, s.y, s.c, .7); p.px(s.x, s.y - 1, s.c, .7); p.px(s.x, s.y + 1, s.c, .7); } }
    return t < 1.6; } };
}
/* 효과 9: 동전이 튀어 오름 */
function coinPop(C) {
  const cs = Array.from({ length: 5 }, (_, i) => ({ x: 0, y: 0, vx: (i - 2) * rng(14, 22), vy: rng(-140, -100), age: 0, life: rng(.55, .75), ph: rng(0, TAU) }));
  let t = 0;
  return { size: 48, step(dt, p) {
    t += dt;
    for (const q of cs) { if (q.age > q.life) continue; q.age += dt; q.vy += 380 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const w = Math.max(0, Math.round(Math.abs(Math.cos(q.age * 14 + q.ph)) * 3)); for (let dy = -3; dy <= 3; dy++) for (let dx = -w; dx <= w; dx++) if (dx * dx / ((w + .5) * (w + .5)) + dy * dy / 12.25 <= 1) p.px(q.x + dx, q.y + dy, dx === -w || Math.abs(dy) === 3 ? C[2] : dx > 0 ? C[4] : C[5]); if (w > 1) p.px(q.x - 1, q.y - 1, C[6]); }
    return t < .8; } };
}

/* ── 실행기: 효과마다 캔버스 하나 + 스프라이트 하나, 끝나면 정리 ── */
const live = [];
function spawn(scene, pos, fx, world) {
  if (!scene || !pos) return;
  const p = new Painter(fx.size, fx.size), tex = new THREE.CanvasTexture(p.cv);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.NoColorSpace; // 게임과 같은 색 공간
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, alphaTest: .5 }); // 합칠 때: 캐릭터에 가리지 않게 깊이 검사 끔
  const s = new THREE.Sprite(mat); s.position.copy(pos); s.scale.setScalar(world); s.renderOrder = 10; s.frustumCulled = false;
  scene.add(s); live.push({ fx, p, tex, s, scene });
}
let overlay = null;
function overlayCanvas() {
  if (overlay) return overlay;
  const p = new Painter(128, 128); const c = p.cv;
  Object.assign(c.style, { position: 'fixed', left: '50%', top: '38%', width: 'min(70vw,420px)', height: 'auto', transform: 'translate(-50%,-50%)', imageRendering: 'pixelated', pointerEvents: 'none', zIndex: 60 });
  return overlay = { p, fx: null };
}
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick); // 효과 하나가 오류를 내도 반복은 멈추지 않게 먼저 예약
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  for (let i = live.length - 1; i >= 0; i--) {
    const e = live[i]; let on = false;
    try { e.p.clear(); on = e.fx.step(dt, e.p); e.p.flush(); e.tex.needsUpdate = true; } catch (err) { console.error('[pc-fx]', err); }
    if (!on || !e.s.parent) { e.scene.remove(e.s); e.tex.dispose(); e.s.material.dispose(); live.splice(i, 1); }
  }
  if (overlay && overlay.fx) { const o = overlay; let on = false; try { o.p.clear(); on = o.fx.step(dt, o.p); o.p.flush(); } catch (err) { console.error('[pc-fx]', err); } if (!on) { o.fx = null; o.p.cv.remove(); } }
}
requestAnimationFrame(tick);

window.__pcfx = {
  // 맞은 자리 불꽃. kind: 'fire'(캐기·베기, 기본) | 'steel'(사냥)
  hit(scene, pos, kind) { spawn(scene, pos, hitSpark(PAL[kind] || PAL.fire), 5); /* 게임 카메라가 멀어서 3.4→5 */ },
  // 물건을 주웠을 때
  collect(scene, pos) { spawn(scene, pos, collectBurst(PAL.mint), 6); },
  // 퀘스트 보상을 받았을 때 (화면 가운데)
  reward() { const o = overlayCanvas(); o.fx = sunburst(PAL.gold); if (!o.p.cv.isConnected) document.body.appendChild(o.p.cv); },
  // 12-09 추가
  poof(scene, pos, col, big) { spawn(scene, pos, poof(col ? tint(col) : PAL.steel), big ? 16 : 11); },
  hurt(scene, pos) { spawn(scene, pos, hitSpark(PAL.blood), 6); },
  splash(scene, pos) { spawn(scene, pos, splash(PAL.water), 10); },
  heal(scene, pos) { spawn(scene, pos, healUp(PAL.heal), 8); },
  warp(scene, pos) { spawn(scene, pos, warpIn(PAL.warp), 12); },
  coins(scene, pos) { spawn(scene, pos, coinPop(PAL.gold), 8); },
  levelUp() { const o = overlayCanvas(); o.fx = levelUp(PAL.gold); if (!o.p.cv.isConnected) document.body.appendChild(o.p.cv); },
};
/* PIXELFX-PC END */

