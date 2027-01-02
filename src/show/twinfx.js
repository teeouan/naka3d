// ส่วนเสริมของคอมโบดาบคู่: เงาค้าง หุ่นฟางที่โดนฟันแล้วขาด ภาพตัดเข้าตา เฟรมหมึก ตัวนับจังหวะ · ทุกอย่างคิดจากเวลาในคอมโบ จึงหยุดและเลื่อนได้
import { mTRS, add, sub, mul, mad, norm, clamp, smooth } from '../engine/math.js';
import { Maker, mat } from './arms.js';
import { CUT, INK, BREAK } from './twin.js';
import { h } from '../editor/dom.js';
const GAP = 0.065, KEEP = 0.26, I4 = [0, 0, 0, 1];

/** ดาบสั้นใบโค้ง ด้ามพันผ้าแดง ใช้ทั้งสองมือ */
export function twinModel() {
  const M = new Maker([mat({ base: [0.3, 0.018, 0.022, 1], rough: 0.72 }), mat({ base: [0.09, 0.08, 0.09, 1], metal: 0.7, rough: 0.4 }), mat({ base: [0.5, 0.55, 0.64, 1], metal: 0.72, rough: 0.24, two: true }), mat({ base: [0.8, 0.92, 1, 1], metal: 0.4, rough: 0.14, em: [0.06, 0.16, 0.26], two: true })]);
  M.lathe(1, [[0, 0], [0.018, 0.006], [0.02, 0.028], [0.014, 0.038]]); M.lathe(0, [[0.0155, 0.038], [0.0168, 0.13], [0.015, 0.232]]); for (let i = 0; i < 7; i++) M.lathe(0, [[0.0158, 0.05 + i * 0.026], [0.0192, 0.057 + i * 0.026], [0.0158, 0.064 + i * 0.026]]);
  M.box(1, [0, 0.242, 0.006], [0.013, 0.011, 0.055], 0.005); M.lathe(1, [[0.014, 0.25], [0.017, 0.262], [0.01, 0.28]]);
  const R = []; for (let i = 0; i <= 16; i++) { const u = i / 16, bk = -0.13 * u * u + 0.012 * u, w = 0.04 + 0.016 * Math.sin(u * 2.5); R.push([0.266 + 0.72 * u, bk - w / 2, bk + w / 2, 0.0046 * (1 - 0.35 * u)]); } const e = R.at(-1); R.push([1.03, e[1] - 0.006, e[1] + 0.014, 0.002], [1.06, e[1] - 0.016, e[1] - 0.012, 0.0002]); M.blade(2, R, 3);
  return M.done();
}
/** หุ่นฟาง: ตัดครึ่งที่ y = 1 ได้สองชิ้น ท่อนบนเก็บพิกัดจากรอยตัด */
function dummy(top) {
  const S = mat({ base: [0.42, 0.28, 0.11, 1], rough: 0.95 }), D = mat({ base: [0.24, 0.14, 0.055, 1], rough: 0.95 }), W = mat({ base: [0.12, 0.065, 0.032, 1], rough: 0.8 }), C = mat({ base: [0.34, 0.035, 0.03, 1], rough: 0.85 }), M = new Maker([S, D, W, C]), o = top ? 1 : 0, L = (k, l, n, at) => M.lathe(k, l.map(([r, y]) => [r, y - o]), n, at);
  if (!top) { L(2, [[0, 0], [0.3, 0.01], [0.3, 0.06], [0.07, 0.09], [0.055, 0.5]], 8); L(0, [[0.06, 0.42], [0.2, 0.46], [0.225, 0.62], [0.2, 0.8], [0.215, 1], [0, 1]], 12); L(1, [[0.205, 0.66], [0.245, 0.69], [0.205, 0.72]], 12); return M.done(); }
  L(0, [[0, 1], [0.215, 1], [0.24, 1.14], [0.21, 1.3], [0.1, 1.38], [0.085, 1.42]], 12); L(3, [[0.22, 1.08], [0.262, 1.11], [0.22, 1.14]], 12); L(0, [[0.06, 1.4], [0.13, 1.46], [0.15, 1.56], [0.12, 1.67], [0.03, 1.74], [0, 1.74]], 10); L(1, [[0.1, 1.4], [0.135, 1.425], [0.1, 1.45]], 10); L(3, [[0.14, 1.585], [0.162, 1.605], [0.14, 1.625]], 10);
  M.box(2, [0, 0.22, 0], [0.03, 0.03, 0.55], 0.008); for (const s of [1, -1]) { M.box(0, [0, 0.22, s * 0.42], [0.065, 0.065, 0.12], 0.03); M.box(1, [0, 0.22, s * 0.3], [0.072, 0.072, 0.018], 0.01); } return M.done();
}
// หุ่น: [x, z, หัน, จังหวะที่โดน, ขาดตอนไหน] ตัวหลักอยู่ในแนวพุ่ง ตัวอื่นอยู่ฝั่งไกลกล้อง ไม่บังท่า
const FOES = [[-0.7, -0.95, 20, [0, 2, 3], 1.44], [0.5, -0.85, -24, [1, 4], 1.56], [2.95, 0, 0, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], BREAK]];
export class TwinFx {
  constructor(G) { this.G = G; this.top = dummy(true); this.low = dummy(false); for (const m of [this.top, this.low]) G.app.R.upload(m); this.pal = new Map(); }
  /** เงาค้าง: ท่าที่ช่วงเวลาคงที่ จำไว้ใช้ซ้ำ ไม่ต้องอบใหม่ทุกเฟรม */
  ghosts(chars, M) {
    const G = this.G, i1 = Math.floor(G.t / GAP), red = G.t > 6.2; let moved = 0;
    for (let i = i1; i > i1 - 6 && i > 0; i--) {
      const t = i * GAP, age = G.t - t; if (age < 0.02 || age > KEEP) continue; const v = Math.max(G.speed(t), G.speed2(t)), dx = Math.abs(G.B.hip(t)[0] - G.B.hip(t - 0.03)[0]) / 0.03, k = Math.max(smooth(2.2, 6, dx), smooth(15, 24, v) * 0.8) * (1 - age / KEEP); if (k < 0.06 || Math.hypot(...sub(G.B.hip(t), G.B.hip(G.t))) < 0.34) continue;
      let p = this.pal.get(i); if (!p) { if (this.pal.size > 40) this.pal.clear(); G.pose(t); moved = 1; this.pal.set(i, p = G.anim.pal.slice()); }
      const hip = G.world(G.B.hip(t)); chars.push({ model: G.model, anim: { pal: p }, M, c: hip, r: 1.7, dis: 1.95 - 0.5 * k, tint: red ? [7, 1.1, 0.7, 2.2] : [0.9, 4.6, 6.4, 2.2] });
    } if (moved) G.pose(G.t);
  }
  draw(ents, chars, M) {
    const G = this.G; this.blades = ents.filter((e) => e.model === G.sp); if (this.cut(G.t)) return; if (!this.ink(G.t)) this.ghosts(chars, M);
    for (const [x, z, ry, hs, brk] of FOES) {
      let a = 0, fl = 0; for (const i of hs) { const [t, p] = G.hits[i], u = G.t - t; if (u < 0) continue; a += p * 0.34 * Math.exp(-u * 5.5) * Math.cos(u * 17) * smooth(0, 0.03, u); fl = Math.max(fl, 1 - u / 0.09); } a = clamp(a, -0.5, 0.5);
      const base = [x, 0, z], tint = [1 + fl * 0.6, 1 + fl * 0.9, 1 + fl * 1.1, fl * 0.9], q = [0, Math.sin(ry / 114.6), 0, Math.cos(ry / 114.6)], lean = (k) => qm([0, 0, Math.sin(-a * k / 2), Math.cos(-a * k / 2)], q), u = G.t - brk, put = (m, p, r, d = 0) => { const w = G.world(p); ents.push({ model: m, M: mTRS(w, r, [1, 1, 1]), c: w, r: 1.2, tint, dis: d }); };
      const k0 = lean(0.5); put(this.low, base, k0); const slit = brk === BREAK && G.t > 6.38 ? 0.05 * smooth(6.5, 7.1, G.t) : 0;
      if (u < 0) { const n = a * 0.5; put(this.top, [x + Math.sin(n) + slit, Math.cos(n), z], lean(0.9)); continue; }
      if (u > 1.5) continue; const big = brk === BREAK ? 1.3 : 1, y = 1 + 2.9 * big * u - 5.6 * u * u, fx = brk === BREAK ? -1 : Math.sign(x) || 1, sp = (brk === BREAK ? 1.2 : 2.3) * u, gy = Math.max(0.16, y), sl = y < 0.16 ? 1 : 0, an = Math.min(u, 0.72) * 7.5; put(this.top, [x + fx * sp, gy, z + (z ? Math.sign(z) : 0.5) * sp * 0.8], qm([0, 0, Math.sin(-fx * an / 2), Math.cos(-fx * an / 2)], q), u > 1 ? 1 + (u - 1) * 2 : 0);
    }
  }
  ink(t) { return t >= INK[0] && t < INK[1]; }
  cut(t) { return t >= CUT[0] && t < CUT[1]; }
  /** กล้องเข้าตาระหว่างภาพตัด */
  eye() { const G = this.G, u = (G.t - CUT[0]) / (CUT[1] - CUT[0]), a = G.anim, hd = G.world(a.bone('Head')), f = a.mat('Head'), z = norm([f[8], f[9], f[10]]), e = mad(add(hd, [0, 0.095, 0]), z, 0.1), s = norm([z[2], 0, -z[0]]), d = 0.62 - 0.05 * u, p = mad(mad(e, z, d), s, 0.13 - 0.05 * u); return { p: [p[0], p[1] + 0.01, p[2]], dir: norm(sub(e, p)), fov: innerHeight > innerWidth ? 0.62 : 0.34 }; }
  extra(sc) { const G = this.G, t = G.t, c = G.world([2.95, 1, 0]); sc.ink = this.ink(t) ? { mode: globalThis.__ink || 2, k: 0.8, p: c, seed: 7, also: this.blades } : null; const w = []; for (const i of [4, 6, 13, 15]) { const u = t - G.hits[i][0]; if (u > 0 && u < 0.4) { const h0 = G.world(G.tip(G.hits[i][0], 0.8)); w.push({ p: h0, r: 0.3 + u * 7, k: 0.5 * G.hits[i][1] * (1 - u / 0.4) }); } } sc.waves = w; }
  events(a, b) {
    const G = this.G, f = G.fx, hit = (t) => a < t && b >= t;
    for (const [x, z, , hs, brk] of FOES) {
      for (const i of hs) if (hit(G.hits[i][0])) { const p = G.hits[i][1], w = G.world([x - (z ? 0 : 0.2), 1.15, z * 0.85]); f.burst(w, Math.round(10 + 16 * p), { sp: 4 + 4 * p, up: 0.5, life: 0.35, s0: 0.035, s1: 0.005, drag: 2, c: i === 15 ? [5, 1.6, 0.4] : [1.4, 3.4, 4.6], kind: 0 }); f.burst(w, Math.round(5 + 9 * p), { sp: 2.6, up: 1.2, life: 0.9, s0: 0.045, s1: 0.03, g: 7, drag: 1, c: [0.45, 0.3, 0.12], a: 1, kind: 3, vr: 9 }); f.add({ p: w, life: 0.09, s0: 0.1, s1: 0.3 + 0.4 * p, c: [0.5, 1.1, 1.5], kind: 2 }); }
      if (hit(brk)) { const w = G.world([x, 1, z]), B = brk === BREAK; f.burst(w, B ? 90 : 26, { sp: B ? 7 : 4, up: 1, life: 1.2, s0: 0.07, s1: 0.04, g: 8, drag: 0.8, c: [0.5, 0.33, 0.13], a: 1, kind: 3, vr: 9 }); if (B) { f.burst(w, 70, { sp: 8, up: 0.8, life: 0.8, s0: 0.05, s1: 0.01, g: 5, drag: 1, c: [6, 2.4, 0.5], kind: 0 }); f.add({ p: [w[0], w[1] + 0.35, w[2]], life: 0.2, s0: 0.3, s1: 0.95, c: [2.4, 1, 0.25], kind: 2 }); G.bang = { t: brk, p: 1.2 }; G.S.fx('boom', 0.8); } }
    }
  }
}
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
/** ตัวนับและกรอบภาพตัดบนจอ */
export class TwinHud {
  constructor(root) { this.root = root; for (const n of ['pointermove', 'pointerdown', 'keydown']) addEventListener(n, () => { this.idle = 0; }); this.n = h('b'); this.c = h('div.thc', { 'aria-hidden': 'true' }, this.n, h('span', null, 'จังหวะ')); this.k = h('div.tcut', { 'aria-hidden': 'true' }, h('i'), h('i'), h('em', null, 'สองเงา')); root.append(this.k, this.c); this.v = -1; }
  tick(G, dt = 0) { const T = G.twin && G.D.twin, n = T ? G.hits.filter(([t]) => t <= G.t).length : 0, show = T && n && !G.twin.cut(G.t) && G.t < 7.9; if (n !== this.v) { this.v = n; this.n.textContent = n; this.c.classList.toggle('end', n === 16); this.c.classList.remove('pop'); void this.c.offsetWidth; this.c.classList.add('pop'); } this.c.classList.toggle('on', !!show); const clean = !!(T && (G.twin.cut(G.t) || G.twin.ink(G.t))); this.k.classList.toggle('on', !!(T && G.twin.cut(G.t))); this.idle = T && !G.paused ? (this.idle || 0) + dt : 0; this.root.classList.toggle('idle', clean || this.idle > 1.8); }
}
