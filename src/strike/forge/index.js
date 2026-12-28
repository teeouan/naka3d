// เอฟเฟกต์ชุดธาตุ 6 ท่า: สายฟ้า ผลึกน้ำแข็ง โล่ ประตูมิติ ลำแสง เปลวไฟ · เขียนใหม่บนชุดเครื่องมือเดียวกับ strike/two
// อัลกอริทึมสายฟ้าแบ่งครึ่ง ทรงผลึก และอักษรรูน ดัดแปลงจาก VFX Forge © 2026 Kevin Ngo (MIT) https://github.com/kevintngo/vfx-forge · สัญญาเต็มใน web/licenses.txt
import * as T from '../lite.js';
import { kit, instances, attribute, v, tau, step, env, pulse } from '../two/core.js';
import { particles, strips, decal, pressure } from '../two/emitter.js';
import lib from './shaders.js';

const spec = (id, color, hits) => { const h = hits.map(([at, x, z, radius, kind]) => ({ at, x, z, radius, kind })); return { id, title: id, color, hit: h.at(-1).at, hits: h, surface: 0 }; };
export const catalog = [
  spec('storm', [0.32, 0.5, 1.5], [[0.95, 2.4, 1.2, 1.7, 'bolt'], [1.3, -2.3, 0.9, 1.7, 'bolt'], [1.65, 0.5, -2.4, 1.7, 'bolt'], [2.3, 0, 0, 4, 'bolt']]),
  spec('frost', [0.3, 0.8, 1.1], [[0.75, 0, 0, 1.7, 'spike'], [1, 0, 0, 2.9, 'spike'], [1.25, 0, 0, 4, 'spike'], [3.6, 0, 0, 4.2, 'shatter']]),
  spec('aegis', [0.1, 0.55, 1.15], [[1.1, 0, 0, 3.2, 'push'], [3.6, 0, 0, 5, 'pulse']]),
  spec('gate', [0.34, 0.24, 1.35], [[2.2, 0, -1, 2, 'burst'], [2.4, 0, 1.2, 2.2, 'burst'], [2.6, 0, 3.4, 2.4, 'burst'], [2.85, 0, 5.4, 2.6, 'burst']]),
  spec('ray', [0.12, 0.62, 1.4], [[1.35, 0, 0, 2.4, 'beam'], [1.7, 0, 0, 2.4, 'beam'], [2.05, 0, 0, 2.4, 'beam'], [2.4, 0, 0, 2.4, 'beam'], [2.75, 0, 0, 4, 'collapse']]),
  spec('blaze', [1.4, 0.32, 0.03], [[0.9, 0, 0, 2.6, 'fire'], [1.4, 0, 0, 2.4, 'fire'], [1.9, 0, 0, 2.4, 'fire'], [2.4, 0, 0, 2.4, 'fire'], [2.9, 0, 0, 3.4, 'fire']]),
];

// ---------- ชิ้นส่วนร่วม ----------
/** เส้นสายฟ้าแบบแบ่งครึ่งซ้ำ: เลื่อนจุดกลางลดลงทีละชั้น แล้วแตกกิ่ง */
export function bolt(out, a, b, r, rad, at, { levels = 6, jag = 0.16, forks = 5, bright = 1, life = 0.62, depth = 0 } = {}) {
  const span = Math.hypot(...a.map((x, i) => x - b[i]));
  let p = [a, b], amp = span * jag;
  for (let l = 0; l < levels; l++) {
    const n = [p[0]];
    for (let i = 1; i < p.length; i++) { const k = 0.35 + r() * 0.3; n.push(p[i - 1].map((x, c) => x + (p[i][c] - x) * k + (r() - 0.5) * amp * (c === 1 ? 0.35 : 1)), p[i]); }
    p = n; amp *= 0.54;
  }
  const n = p.length - 1, top = depth ? 0.35 : 0;
  for (let i = 0; i < n; i++) { const u = i / n, w = (0.7 + 0.6 * r()) * (depth ? 1 - 0.8 * u : 1); out.push({ a: p[i], b: p[i + 1], i: [rad * w, rad * w * 0.96, at, bright * (0.75 + 0.5 * r()) * (depth ? 1 - 0.7 * u : 1)], e: [top + u * (1 - top), life, 0, 0] }); }
  if (depth < 2) for (let k = 0; k < forks; k++) {
    const i = Math.min(n, 3 + Math.floor(r() * n * 0.8)), f = p[i], q = p[Math.min(n, i + 4)], d = [q[0] - f[0] + (r() - 0.5) * 1.8, q[1] - f[1] - r() * 0.4, q[2] - f[2] + (r() - 0.5) * 1.8], s = span * (0.12 + r() * 0.2) / (Math.hypot(...d) || 1);
    bolt(out, f, [f[0] + d[0] * s, Math.max(0.05, f[1] + d[1] * s), f[2] + d[2] * s], r, rad * 0.45, at, { levels: 4 - depth, jag: 0.24, forks: 2, bright: bright * 0.4, life: life * 0.7, depth: depth + 1 });
  }
  return out;
}
function bolts(fx, S, hue) {
  const g = instances(new T.PlaneGeometry(2, 2), S.length, fx.rng);
  attribute(g, 'pa', S.flatMap((s) => s.a), 3, true); attribute(g, 'pb', S.flatMap((s) => s.b), 3, true); attribute(g, 'info', S.flatMap((s) => s.i), 4, true); attribute(g, 'extra', S.flatMap((s) => s.e), 4, true);
  return fx.draw(g, 'bolt.vert', 'bolt.frag', { hue: v(...hue) }, 'add', 14);
}
/** วงเตือนบนพื้น เต็มพอดีตอนโดน */
const warn = (fx, x, z, size, until, hue) => decal(fx, size * 2.1, x, z, 'warn.frag', { until, size, hue: v(...hue) }, 'add', -2, 0.05);
const burn = (fx, x, z, size, at, hue, soot) => decal(fx, size * 2.4, x, z, 'burn.frag', { at, size, hue: v(...hue), soot: v(...soot) }, 'alpha', -4, 0.03);
/** ผลึกหกเหลี่ยม ผิวแบนทุกหน้า ปลายเยื้อง */
export function crystal(sides, r) {
  const top = [], low = [], p = [];
  for (let i = 0; i < sides; i++) { const a = -i / sides * tau, k = 0.85 + r() * 0.3; low.push([Math.cos(a) * k, 0, Math.sin(a) * k]); top.push([Math.cos(a) * k * 0.9, 0.8 + (r() - 0.5) * 0.12, Math.sin(a) * k * 0.9]); }
  const tip = [(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7], E = [];
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; for (const q of [low[i], low[j], top[j], low[i], top[j], top[i], top[i], top[j], tip]) p.push(...q); E.push(-1, 1, 1, 1, 1, 1, -1, 1, 1, 1, -1, 1, -1, 1, 1, 1, 0, 0); }
  const N = []; for (let i = 0; i < p.length; i += 9) { const a = [0, 1, 2].map((c) => p[i + 3 + c] - p[i + c]), b = [0, 1, 2].map((c) => p[i + 6 + c] - p[i + c]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) N.push(...n.map((x) => x / l)); }
  const g = new T.BufferGeometry(); attribute(g, 'position', p); attribute(g, 'normal', N); attribute(g, 'edge', E, 2); return g;
}

// ---------- สายฟ้าฟาด ----------
function storm(fx) {
  const r = fx.rng, S = [], H = fx.spec.hits, blue = [0.3, 0.48, 1.6], { fan, finish } = particles(fx), fl = H.map(() => fx.flash([0.42, 0.6, 1.4], 0.3, 0.4));
  H.forEach((h, i) => {
    const big = i === 3, at = h.at - 0.14; warn(fx, h.x, h.z, h.radius, h.at, [0.12, 0.2, 0.62]); burn(fx, h.x, h.z, big ? 2.9 : 1.4, h.at, [0.5, 0.75, 2.2], [0.012, 0.012, 0.02]);
    bolt(S, [h.x + (r() - 0.5) * 3, big ? 17 : 14, h.z + (r() - 0.5) * 3], [h.x, 0.04, h.z], r, big ? 0.075 : 0.042, at, { forks: big ? 9 : 5, bright: big ? 1.35 : 0.9, life: big ? 0.8 : 0.58 });
    if (big) for (let k = 0; k < 2; k++) bolt(S, [(r() - 0.5) * 6, 16, (r() - 0.5) * 6], [(r() - 0.5) * 0.4, 0.04, (r() - 0.5) * 0.4], r, 0.04, at + 0.05 + k * 0.05, { forks: 4, bright: 0.8 });
    const n = big ? 11 : 6; for (let k = 0; k < n; k++) { const a = (k + r()) / n * tau, L = (big ? 3.4 : 1.4) * (0.6 + 0.5 * r()); bolt(S, [h.x, 0.1, h.z], [h.x + Math.cos(a) * L, 0.06, h.z + Math.sin(a) * L], r, 0.02, h.at + r() * 0.12, { levels: 4, jag: 0.2, forks: 1, bright: 0.55, life: 0.5 }); }
    pressure(fx, h.x, h.z, h.at, big ? 5.4 : 2.2, 0.5, blue, 1, big ? 1.2 : 0.7);
    fan(h.at, [h.x, 0.1, h.z], 'spark', big ? 420 : 130, { r: 0.024, color: [0.9, 1.3, 3], alternate: [2.6, 1.9, 1.2], speed: big ? 9 : 5.5, height: big ? 9 : 6, life: 0.8, gravity: 15, delay: 0.05 });
    fan(h.at + 0.04, [h.x, 0.1, h.z], 'mist', big ? 34 : 9, { r: big ? 1.3 : 0.7, color: [0.05, 0.06, 0.09], speed: big ? 4.2 : 2, height: 1.6, life: 1.5, gravity: -0.1, rim: 0.4 });
  });
  bolts(fx, S, blue); finish();
  fx.animate = (t) => { let sum = 0; H.forEach((h, i) => { const d = t - h.at, k = d < -0.02 ? 0 : (Math.exp(-Math.max(0, d) * 7) + 0.6 * pulse(d - 0.11, 0.03)) * (i === 3 ? 1.5 : 0.8); fl[i](h.x, 0.5, h.z, k * 0.8, i === 3 ? 4.6 : 2.6); fx.lamp(i, h.x, 1.4, h.z, i === 3 ? 6 : 3.4, [0.7, 1, 2.4], k * 2.4); sum += k; }); return sum; };
}

// ---------- ผลึกน้ำแข็ง ----------
function frost(fx) {
  const r = fx.rng, H = fx.spec.hits, end = fx.spec.hit, { emit, fan, finish } = particles(fx), ice = [0.5, 1.2, 1.6], P = [], Q = [];
  warn(fx, 0, 0, 4, 0.75, [0.08, 0.34, 0.5]); decal(fx, 10.5, 0, 0, 'rime.frag', { size: 4.7 }, 'alpha', -4, 0.03);
  const put = (x, z, at, h, w, lean, az) => { P.push(x, z, at, h); Q.push(w, lean, az, r()); };
  put(0, 0, 0.72, 3.9, 0.52, 0.07, r() * tau); put(0.55, 0.2, 0.75, 2.8, 0.36, 0.26, Math.atan2(0.55, 0.2)); put(-0.5, 0.25, 0.77, 2.2, 0.32, 0.4, Math.atan2(-0.5, 0.25)); put(0.05, -0.55, 0.76, 2.5, 0.33, 0.3, Math.PI);
  for (const [n, d, at, h] of [[9, 1.35, 0.8, 1.9], [15, 2.4, 1, 1.5], [22, 3.45, 1.25, 1.15]]) for (let i = 0; i < n; i++) {
    const a = (i + r() * 0.7) / n * tau, k = d + (r() - 0.5) * 0.7, x = Math.sin(a) * k, z = Math.cos(a) * k, big = h * (0.6 + r() * 0.75); put(x, z, at + r() * 0.1 - 0.05, big, big * (0.1 + r() * 0.05), 0.25 + r() * 0.4, a);
    for (let c = 0; c < 2; c++) { const b = r() * tau; put(x + Math.sin(b) * 0.22, z + Math.cos(b) * 0.22, at + 0.05 + r() * 0.1, big * (0.3 + r() * 0.25), big * 0.08, 0.5 + r() * 0.4, b); }
  }
  const g = instances(crystal(6, r), P.length / 4, r); attribute(g, 'place', P, 4, true); attribute(g, 'shape', Q, 4, true); fx.draw(g, 'crystal.vert', 'crystal.frag', {}, 'solid');
  for (const h of H.slice(0, 3)) { fan(h.at, [0, 0.1, 0], 'glitter', 130, { r: 0.03, color: ice, speed: 2.4, height: 4.5, life: 1, rim: h.radius * 0.8, gravity: 6 }); fan(h.at, [0, 0.05, 0], 'mist', 20, { r: 1, color: [0.16, 0.24, 0.29], speed: 2.2, height: 0.7, life: 1.5, rim: h.radius * 0.8, gravity: 0 }); }
  for (let i = 0; i < P.length / 4; i++) for (let k = 0; k < 4; k++) { const a = r() * tau, s = 2 + r() * 5; emit('rock', end + r() * 0.14, [P[i * 4], P[i * 4 + 3] * r() * 0.8, P[i * 4 + 1]], [Math.sin(a) * s, 1 + r() * 4.5, Math.cos(a) * s], 0.05 + r() ** 2 * 0.24, 0.8 + r() * 0.5, [0.35 + r() * 0.4, 1.1, 1.5], 14, 0.6); }
  fan(end, [0, 0.4, 0], 'glitter', 520, { r: 0.04, color: ice, alternate: [1.5, 1.9, 2.1], speed: 6, height: 7, life: 1.2, rim: 2, gravity: 7 }); fan(end, [0, 0.2, 0], 'mist', 40, { r: 1.7, color: [0.2, 0.28, 0.33], speed: 5, height: 1.6, life: 1.4, rim: 1.8, gravity: 0 });
  pressure(fx, 0, 0, end, 6.4, 0.6, [0.3, 0.85, 1.2], 1, 1); pressure(fx, 0, 0, 0.75, 4.6, 0.7, [0.2, 0.6, 0.9], 0, 0.7); finish();
  const fl = fx.flash([0.4, 0.95, 1.25], 0.2, 0.3);
  fx.animate = (t) => { const a = pulse(t - 0.8, 0.12), b = t < end ? 0 : Math.exp(-(t - end) * 6), s = env(0.7, 1, end, end + 0.4, t); fl(0, 1.1, 0, 0.5 * a + 0.9 * b, 5); fx.lamp(0, 0, 1.6, 0, 4.6, [0.4, 1, 1.35], 0.35 * s + 1.6 * a + 2.6 * b); return s * 0.3 + b; };
}

// ---------- โล่รวงผึ้ง ----------
function aegis(fx) {
  const r = fx.rng, end = fx.spec.hit, blue = [0.08, 0.5, 1.15], { fan, finish } = particles(fx), R = 3.2;
  const imp = [1.35, 1.75, 2.1, 2.5, 2.8, 3.1].map((t) => { const a = r() * tau, y = 0.3 + r() * 0.5, k = Math.sqrt(1 - y * y); return new T.Vector4(Math.cos(a) * k, y, Math.sin(a) * k, t); });
  fx.draw(new T.SphereGeometry(1, 72, 40), 'dome.vert', 'dome.frag', { hue: v(...blue), ...Object.fromEntries(imp.map((q, i) => ['imp' + i, q])) }, 'add', 8);
  pressure(fx, 0, 0, 0.75, 4.4, 0.7, blue, 0, 1); pressure(fx, 0, 0, end, 8, 0.7, [0.3, 0.8, 1.4], 1, 1.7); pressure(fx, 0, 0, end + 0.08, 5.5, 0.6, blue, 2, 1);
  for (const q of imp) fan(q.w, [q.x * R, q.y * R, q.z * R], 'spark', 46, { r: 0.024, color: [0.6, 1.4, 2.6], alternate: [2.4, 1.6, 0.8], speed: 3.4, height: 3, life: 0.6, gravity: 10, delay: 0.03 });
  fan(0.1, [0, 0.05, 0], 'glitter', 220, { r: 0.028, color: [0.2, 0.8, 1.7], speed: 0.4, height: 2.4, life: 1.5, rim: R, gravity: -0.4, delay: 0.7 }); fan(end, [0, 0.6, 0], 'spark', 620, { r: 0.03, color: [0.5, 1.3, 2.6], speed: 13, height: 5, life: 0.8, rim: R * 0.9, gravity: 6, delay: 0.05 }); finish();
  const fl = fx.flash([0.3, 0.8, 1.4], 0.15, 0.2), ih = imp.map(() => fx.flash([0.5, 1, 1.5], 0.5, r() * 3));
  fx.animate = (t) => {
    const s = env(0.1, 0.8, end, end + 0.35, t), b = t < end ? 0 : Math.exp(-(t - end) * 7); fl(0, 1.4, 0, 0.5 * b, 5); fx.lamp(0, 0, 1.5, 0, 5.2, blue, 0.55 * s + 1.8 * b);
    imp.forEach((q, i) => { const d = t - q.w, k = d < 0 ? 0 : Math.exp(-d * 9); ih[i](q.x * R, q.y * R, q.z * R, 0.6 * k, 1.5); if (i < 5) fx.lamp(i + 1, q.x * R, q.y * R, q.z * R, 2.6, [0.5, 1, 1.7], 1.5 * k); }); return s * 0.4 + b;
  };
}

// ---------- ประตูมิติ ----------
function gate(fx) {
  const r = fx.rng, violet = [0.36, 0.25, 1.4], Z = -2.6, Y = 2.35, H = fx.spec.hits, { emit, fan, finish } = particles(fx), S = [];
  const disc = (sz, z, frag, u, mode, order) => { const m = fx.draw(new T.PlaneGeometry(sz, sz), 'plane.vert', frag, u, mode, order); m.position.set(0, Y, z); return m; };
  const A = disc(4.6, Z, 'abyss.frag', { open: 0 }, 'alpha', 4), B = disc(6.2, Z + 0.02, 'runes.frag', { open: 0, burst: 0, hue: v(...violet) }, 'add', 9);
  for (let i = 0; i < 420; i++) { const t = 0.4 + r() * 1.7, a = r() * tau, k = 2.2 + r() * 1.4, life = 0.4 + r() * 0.35; emit('spark', t, [Math.cos(a) * k, Y + Math.sin(a) * k * 0.9, Z + 0.3 + r() * 1.8], [-Math.cos(a) * k / life * 0.8, -Math.sin(a) * k * 0.9 / life * 0.8, -1.5 - r() * 2], 0.012 + r() * 0.02, life, [0.7 + r(), 0.6, 2.8], 0, 0, 1); }
  for (let i = 0; i < 560; i++) { const t = 2.1 + r() * 0.75, a = r() * tau, k = Math.sqrt(r()) * 1.2, s = 9 + r() * 9; emit(r() < 0.75 ? 'spark' : 'star', t, [Math.cos(a) * k, Y + Math.sin(a) * k, Z + 0.1], [Math.cos(a) * k * 1.1, -0.9 + Math.sin(a) * k * 0.7, s], 0.02 + r() * 0.05, 0.45 + r() * 0.5, r() < 0.5 ? [0.9, 0.7, 3.4] : [0.5, 1.6, 3], 2, 0.7, 1.2); }
  for (let i = 0; i < 60; i++) emit('mist', 2.1 + r() * 0.8, [(r() - 0.5) * 1.4, Y - 0.6 + r() * 0.8, Z + 0.2], [(r() - 0.5) * 2, -0.9, 6 + r() * 6], 0.7 + r() * 0.8, 1 + r() * 0.6, [0.06, 0.05, 0.16], 0.4, 1.1);
  for (let i = 0; i < 9; i++) bolt(S, [(r() - 0.5) * 1.6, Y + (r() - 0.5) * 1.6, Z], [(r() - 0.5) * 3, 0.05, 1 + r() * 5], r, 0.03, 2.06 + r() * 0.6, { levels: 5, forks: 3, bright: 0.8, life: 0.42 });
  for (let i = 0; i < 12; i++) { const a = r() * tau, b = a + 0.5 + r() * 0.7; bolt(S, [Math.cos(a) * 1.75, Y + Math.sin(a) * 1.75, Z + 0.05], [Math.cos(b) * 1.75, Y + Math.sin(b) * 1.75, Z + 0.15], r, 0.013, 0.5 + i * 0.22, { levels: 4, forks: 1, bright: 0.45, life: 0.4 }); }
  bolts(fx, S, violet);
  for (const h of H) { warn(fx, h.x, h.z, h.radius * 0.8, h.at, [0.1, 0.075, 0.36]); pressure(fx, h.x, h.z, h.at, 2.6, 0.45, violet, 1, 0.45); fan(h.at, [h.x, 0.1, h.z], 'spark', 90, { r: 0.026, color: [0.9, 0.7, 3], speed: 5, height: 5, life: 0.7, bias: [0, 0, 4] }); }
  finish(); const fl = fx.flash([0.5, 0.4, 1.5], 0.3, 0);
  fx.animate = (t) => {
    const open = 1.75 * step(0.15, 0.95, t) * (1 + 0.12 * pulse(t - 2.15, 0.16)) * (1 - step(3.5, 4.1, t)), b = env(2.05, 2.15, 2.6, 3.1, t); A.u.open.value = open; B.u.open.value = open; B.u.burst.value = b; A.visible = B.visible = open > 0.01;
    fl(0, Y, Z + 0.3, 0.3 * b, 3.4); fx.lamp(0, 0, Y, Z + 0.8, 5, violet, 0.5 * open + 2.4 * b); H.forEach((h, i) => fx.lamp(i + 1, h.x, 1, h.z, 2.8, [0.6, 0.5, 1.8], 1.6 * pulse(t - h.at, 0.14))); return open * 0.3 + b;
  };
}

// ---------- ลำแสงฟ้า ----------
function ray(fx) {
  const r = fx.rng, cyan = [0.1, 0.6, 1.45], on = 1.3, off = 2.75, S = [], { emit, fan, finish } = particles(fx);
  warn(fx, 0, 0, 2.6, on, [0.05, 0.3, 0.62]); burn(fx, 0, 0, 3, on, [0.3, 1, 2.2], [0.01, 0.016, 0.022]);
  const beam = fx.draw(new T.PlaneGeometry(2, 2), 'pillar.vert', 'pillar.frag', { wide: 0, tall: 22, power: 0, hue: v(...cyan) }, 'add', 11), coil = strips(fx, 7, 90, 1, 'coil.vert', 'coil.frag', { wide: 1, power: 0, hue: v(...cyan) }, 'add', 12);
  for (let i = 0; i < 300; i++) { const t = r() * 1.15, a = r() * tau, k = 1.6 + r() * 2, life = 0.35 + r() * 0.3; emit('spark', t, [Math.cos(a) * k, 0.15 + r() * 2, Math.sin(a) * k], [-Math.cos(a) * k / life * 0.85, 0.6, -Math.sin(a) * k / life * 0.85], 0.014, life, [0.4, 1.5, 2.8], 0, 0, 1); }
  for (let i = 0; i < 780; i++) { const t = on + r() * (off - on), a = r() * tau, s = 3 + r() * 8; emit('spark', t, [Math.cos(a) * 0.6, 0.1, Math.sin(a) * 0.6], [Math.cos(a) * s, 1.5 + r() * 6, Math.sin(a) * s], 0.012 + r() * 0.028, 0.4 + r() * 0.5, r() < 0.7 ? [0.5, 1.7, 3] : [2.6, 2.2, 1.5], 13, 0.6, 1); }
  for (let i = 0; i < 60; i++) { const a = r() * tau, s = 2 + r() * 3; emit('mist', on + r() * (off - on), [Math.cos(a), 0.1, Math.sin(a)], [Math.cos(a) * s, 0.6 + r(), Math.sin(a) * s], 0.6 + r() * 0.7, 1.1, [0.05, 0.1, 0.13], 0, 1); }
  for (let i = 0; i < 26; i++) { const a = r() * tau, L = 1.6 + r() * 2; bolt(S, [Math.cos(a) * 0.5, 0.1 + r() * 0.8, Math.sin(a) * 0.5], [Math.cos(a) * L, 0.05, Math.sin(a) * L], r, 0.018, on + r() * (off - on - 0.2), { levels: 4, forks: 2, bright: 0.6, life: 0.3 }); }
  bolts(fx, S, cyan); pressure(fx, 0, 0, on, 5.6, 0.6, cyan, 1, 1.3); for (const t of [1.7, 2.05, 2.4]) pressure(fx, 0, 0, t, 4, 0.5, cyan, 0, 0.6); pressure(fx, 0, 0, off, 6.6, 0.7, [0.4, 1, 1.6], 1, 1.5);
  fan(off, [0, 0.2, 0], 'spark', 360, { r: 0.03, color: [0.6, 1.7, 3], speed: 10, height: 10, life: 1, gravity: 14, delay: 0.05 }); finish(); const fl = fx.flash([0.35, 0.9, 1.5], 0.35, 0.2);
  fx.animate = (t) => {
    const charge = t < on ? step(0.1, on, t) : 0, main = env(on - 0.02, on + 0.08, off - 0.08, off + 0.16, t), w = 0.03 * charge + main * (0.75 + 0.06 * Math.sin(t * 47) + 0.35 * pulse(t - on - 0.05, 0.1) + 0.3 * pulse(t - off + 0.03, 0.08)), c = t < off ? 0 : Math.exp(-(t - off) * 7);
    beam.visible = w > 0.004; beam.u.wide.value = w; beam.u.power.value = charge * 0.35 + main; coil.visible = main > 0.01; coil.u.power.value = main * 0.9; coil.u.wide.value = 0.4 + w * 0.6;
    fl(0, 0.35, 0, 0.12 * charge + 0.55 * main + 0.9 * c, 3.6); fx.lamp(0, 0, 1, 0, 5.5, [0.3, 1, 1.9], 0.3 * charge + 2.6 * main + 2.4 * c); fx.lamp(1, 0, 6, 0, 6, [0.3, 1, 1.9], 1.4 * main); return main + c;
  };
}

// ---------- เสาเพลิง ----------
function blaze(fx) {
  const r = fx.rng, on = 0.85, off = 3, P = [], Q = [], hot = [3.4, 0.85, 0.12], { emit, fan, finish } = particles(fx);
  warn(fx, 0, 0, 2.6, on, [0.6, 0.12, 0.015]); burn(fx, 0, 0, 3.1, on, [2.4, 0.5, 0.05], [0.014, 0.01, 0.008]);
  const put = (k, y, a, at, w, h, life, end) => { P.push(Math.cos(a) * k, y, Math.sin(a) * k, at); Q.push(w, h, life, end); };
  for (let i = 0; i < 26; i++) put(Math.sqrt(r()) * 0.75, 0, r() * tau, on + r() * 0.35, 0.85 + r() * 0.5, 3 + r() * 2.4, 0.55 + r() * 0.35, off - 0.2 + r() * 0.3);
  for (let i = 0; i < 12; i++) put(r() * 0.5, 1.6 + r() * 1.4, r() * tau, on + 0.2 + r() * 0.4, 0.8 + r() * 0.4, 3 + r() * 1.4, 0.6 + r() * 0.3, off - 0.4);
  for (let i = 0; i < 26; i++) put(1.6 + r() * 0.8, 0, (i + r()) / 26 * tau, on + 0.1 + r() * 0.4, 0.4 + r() * 0.25, 1 + r() * 0.8, 0.5 + r() * 0.3, off + 0.2 + r() * 0.6);
  const g = instances(new T.PlaneGeometry(2, 2), P.length / 4, r); attribute(g, 'place', P, 4, true); attribute(g, 'shape', Q, 4, true); fx.draw(g, 'flame.vert', 'flame.frag', {}, 'add', 10);
  for (let i = 0; i < 620; i++) { const t = on + r() * (off - on), a = r() * tau, k = r() * 1.4; emit('star', t, [Math.cos(a) * k, 0.2 + r() * 2, Math.sin(a) * k], [-Math.sin(a) * 1.8 + (r() - 0.5) * 2, 2.5 + r() * 5, Math.cos(a) * 1.8 + (r() - 0.5) * 2], 0.012 + r() * 0.024, 0.7 + r() * 0.9, hot, -0.8, 0.7, 1); }
  for (let i = 0; i < 46; i++) { const a = r() * tau; emit('mist', on + 0.3 + r() * (off - on), [Math.cos(a) * 0.6, 3 + r() * 2, Math.sin(a) * 0.6], [Math.cos(a) * 0.8, 2 + r() * 1.6, Math.sin(a) * 0.8], 0.9 + r() * 0.9, 1.3 + r() * 0.7, [0.03, 0.022, 0.018], -0.2, 0.5); }
  for (const t of [on, 2.9]) { pressure(fx, 0, 0, t, 5.3, 0.6, [1.2, 0.35, 0.06], 1, 1.2); fan(t, [0, 0.3, 0], 'spark', 310, { r: 0.03, color: hot, speed: 8, height: 7.5, life: 0.9, gravity: 13, delay: 0.07 }); } finish();
  const fl = fx.flash([1, 0.36, 0.06], 0, 0);
  fx.animate = (t) => { const s = env(on, on + 0.25, off, off + 0.8, t), k = 0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 37), b = pulse(t - on - 0.03, 0.1) + 0.7 * pulse(t - 2.93, 0.12); fl(0, 1.3, 0, 0.16 * s * k + 0.7 * b, 5); fx.lamp(0, 0, 1.7, 0, 5.2, [2, 0.62, 0.1], 1.5 * s * k + 2 * b); fx.lamp(1, 0, 4.2, 0, 4.4, [1.7, 0.5, 0.08], 0.8 * s * k); return s + b; };
}

const make = { storm, frost, aegis, gate, ray, blaze };
export function createAttack(id, options = {}) {
  const s = catalog.find((e) => e.id === id); if (!s) throw new RangeError('Unknown attack ' + id);
  const fx = kit(id, { ...options, lib }, s); make[id](fx); return fx.seek(0);
}
