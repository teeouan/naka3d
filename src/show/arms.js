// อาวุธของโหมดโชว์ท่า ปั้นด้วยโค้ด · ตั้งตามแกน +y ท้ายด้ามอยู่ที่ 0 · คม (หรือหน้าค้อน ทิศลูกศร) หันไปทาง +z
import { add, sub, cross, norm, lerp, clamp } from '../engine/math.js';
import { boundsOf } from '../engine/gltf.js';
const TAU = Math.PI * 2; export const mat = (o) => ({ name: 'อาวุธ', base: [1, 1, 1, 1], metal: 0, rough: 0.6, map: null, mr: null, nm: null, nmScale: 1, em: [0, 0, 0], emMap: null, cut: 0, blend: false, two: false, gl: null, ...o });
/** ตัวปั้น: lathe = กลึงรอบแกน y, box = กล่อง, slab = แผ่นใบมีดจากเส้นขอบ (สันหนา คมบาง) */
export class Maker {
  constructor(mats) { this.m = mats; this.P = mats.map(() => []); }
  quad(k, a, b, c, d) { this.P[k].push([a, b, c], [a, c, d]); }
  lathe(k, l, n = 10, at = [0, 0, 0]) { for (let j = 0; j + 1 < l.length; j++) { const [r0, y0] = l[j], [r1, y1] = l[j + 1]; for (let i = 0; i < n; i++) { const u = i / n * TAU, v = (i + 1) / n * TAU, q = (r, y, t) => add(at, [Math.cos(t) * r, y, -Math.sin(t) * r]); if (r0 > 1e-5) this.P[k].push([q(r0, y0, u), q(r0, y0, v), q(r1, y1, v)]); if (r1 > 1e-5) this.P[k].push([q(r0, y0, u), q(r1, y1, v), q(r1, y1, u)]); } } }
  /** กล่องลบมุม c = กลาง h = ครึ่งขนาด b = ลบมุม */
  box(k, c, h, b = 0) { const s = (x, y, z) => [c[0] + x, c[1] + y, c[2] + z], [X, Y, Z] = h; for (const [i, j, l] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const g of [1, -1]) { const H = [X, Y, Z], v = (a, e) => { const p = [0, 0, 0]; p[l] = g * H[l]; p[i] = a * (H[i] - b); p[j] = e * (H[j] - b); return s(...p); }, q = [v(-1, -1), v(1, -1), v(1, 1), v(-1, 1)]; g > 0 ? this.quad(k, ...q) : this.quad(k, ...q.reverse()); if (b) for (const e of [1, -1]) { const A = (t, o) => { const p = [0, 0, 0]; p[l] = g * (o ? H[l] - b : H[l]); p[i] = e * (o ? H[i] : H[i] - b); p[j] = t * (H[j] - b); return s(...p); }, w = [A(-1, 0), A(-1, 1), A(1, 1), A(1, 0)]; g * e > 0 ? this.quad(k, ...w) : this.quad(k, ...w.reverse()); } } }
  /** ใบมีดแบน: rows = [y, z สัน, z คม, ครึ่งหนา] · sg = คมหันไป +z หรือ -z */
  blade(k, rows, kE = k) { for (let i = 0; i + 1 < rows.length; i++) { const [y0, a0, b0, t0] = rows[i], [y1, a1, b1, t1] = rows[i + 1], f0 = lerp(a0, b0, 0.66), f1 = lerp(a1, b1, 0.66), sg = Math.sign(b0 - a0 || b1 - a1); for (const s of [1, -1]) { const q = [[s * t0, y0, a0], [s * t0, y0, f0], [s * t1, y1, f1], [s * t1, y1, a1]], e = [[s * t0, y0, f0], [0, y0, b0], [0, y1, b1], [s * t1, y1, f1]], fl = s * sg < 0; this.quad(k, ...(fl ? q : q.reverse())); this.quad(kE, ...(fl ? e : e.reverse())); } const b = [[t0, y0, a0], [-t0, y0, a0], [-t1, y1, a1], [t1, y1, a1]]; this.quad(k, ...(sg > 0 ? b.reverse() : b)); } }
  done(flat = null) {
    const all = this.P.flat(), n = all.length * 3, g = { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), jo: null, we: null, col: new Float32Array(n * 4).fill(1), idx: Uint32Array.from({ length: n }, (_, i) => i), parts: [] }; let o = 0;
    all.forEach((t, i) => { const m = norm(cross(sub(t[1], t[0]), sub(t[2], t[0]))); t.forEach((p, k) => { g.pos.set(p, i * 9 + k * 3); g.nrm.set(m, i * 9 + k * 3); }); });
    this.m.forEach((m, k) => { g.parts.push({ mat: m, start: o, count: this.P[k].length * 3 }); o += this.P[k].length * 3; }); g.parts = g.parts.filter((p) => p.count); return { geo: g, bounds: boundsOf(g.pos), skin: null, clips: {} };
  }
}
const WRAP = { base: [0.05, 0.02, 0.022, 1], rough: 0.62 }, GOLD = { base: [0.72, 0.42, 0.13, 1], metal: 0.75, rough: 0.34 }, STEEL = { base: [0.52, 0.56, 0.62, 1], metal: 0.7, rough: 0.26, two: true }, wrap = (M, k, r, a, b, n) => { for (let i = 0; i < n; i++) { const y = lerp(a, b, i / n), d = (b - a) / n; M.lathe(k, [[r, y], [r * 1.16, y + d * 0.35], [r * 1.16, y + d * 0.65], [r, y + d]], 8); } };
/** ดาบคมเดียว โค้งไปด้านหลังเล็กน้อย */
export function swordModel() {
  const M = new Maker([mat(WRAP), mat(GOLD), mat(STEEL), mat({ base: [0.8, 0.9, 1, 1], metal: 0.4, rough: 0.16, em: [0.05, 0.1, 0.17], two: true })]);
  M.lathe(1, [[0, 0], [0.016, 0.006], [0.019, 0.026], [0.0145, 0.036]]); wrap(M, 0, 0.0145, 0.036, 0.262, 9); M.lathe(1, [[0.016, 0.262], [0.05, 0.266], [0.056, 0.272], [0.05, 0.279], [0.018, 0.283], [0.015, 0.31]], 14);
  const R = []; for (let i = 0; i <= 14; i++) { const u = i / 14, bk = -0.075 * u * u, w = 0.034 * (1 - 0.22 * u); R.push([0.3 + 0.88 * u, bk - w / 2, bk + w / 2, 0.0042 * (1 - 0.3 * u)]); } const e = R.at(-1); R.push([1.215, e[1] + 0.004, e[1] + 0.017, 0.0022], [1.235, e[1] - 0.001, e[1], 0.0002]); M.blade(2, R, 3); return M.done();
}
/** ขวานยักษ์สองคม */
export function axeModel() {
  const M = new Maker([mat({ base: [0.1, 0.045, 0.022, 1], rough: 0.7 }), mat({ base: [0.46, 0.3, 0.14, 1], metal: 0.7, rough: 0.4 }), mat({ base: [0.2, 0.2, 0.23, 1], metal: 0.6, rough: 0.42, two: true }), mat({ base: [0.95, 0.72, 0.55, 1], metal: 0.45, rough: 0.2, em: [0.16, 0.05, 0.015], two: true })]);
  M.lathe(1, [[0, 0], [0.03, 0.02], [0.033, 0.05], [0.021, 0.07]]); M.lathe(0, [[0.0175, 0.07], [0.0185, 0.7], [0.0175, 1.36]]); wrap(M, 0, 0.019, 0.1, 0.42, 9); wrap(M, 0, 0.019, 0.72, 0.94, 6); for (const y of [0.46, 0.98]) M.lathe(1, [[0.018, y], [0.027, y + 0.008], [0.027, y + 0.024], [0.018, y + 0.032]]);
  M.box(1, [0, 1.24, 0], [0.034, 0.115, 0.045], 0.012); M.lathe(1, [[0.026, 1.35], [0.034, 1.37], [0.018, 1.4], [0.011, 1.45], [0, 1.52]]);
  for (const s of [1, -1]) { const R = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1, c = Math.sqrt(1 - Math.min(1, u * u) * 0.84); R.push([1.24 + u * 0.235, s * (0.035 + 0.11 * u * u), s * (0.02 + 0.265 * c), 0.013 * (1 - 0.45 * u * u)]); } M.blade(2, R, 3); }
  return M.done();
}
/** ค้อนศึกหัวเหลี่ยมใหญ่ */
export function hammerModel() {
  const M = new Maker([mat({ base: [0.16, 0.09, 0.045, 1], rough: 0.66 }), mat(GOLD), mat({ base: [0.42, 0.44, 0.49, 1], metal: 0.65, rough: 0.36 }), mat({ base: [1, 0.76, 0.32, 1], metal: 0.2, rough: 0.3, em: [1.1, 0.6, 0.14] })]);
  M.lathe(1, [[0, 0], [0.03, 0.018], [0.036, 0.05], [0.022, 0.08]]); M.lathe(0, [[0.0185, 0.08], [0.0195, 0.7], [0.0185, 1.2]]); wrap(M, 0, 0.02, 0.1, 0.44, 9); for (const y of [0.48, 0.84, 1.06]) M.lathe(1, [[0.019, y], [0.029, y + 0.008], [0.029, y + 0.026], [0.019, y + 0.034]]);
  M.lathe(1, [[0.024, 1.13], [0.048, 1.165], [0.048, 1.19]]); M.box(2, [0, 1.3, 0], [0.098, 0.105, 0.15], 0.02); for (const s of [1, -1]) { M.box(1, [0, 1.3, s * 0.165], [0.112, 0.119, 0.022], 0.012); M.box(2, [0, 1.3, s * 0.21], [0.104, 0.111, 0.03], 0.02); M.box(3, [s * 0.1, 1.3, 0], [0.004, 0.012, 0.09]); M.box(3, [s * 0.1, 1.3, 0], [0.004, 0.07, 0.012]); } M.lathe(1, [[0.055, 1.402], [0.05, 1.425], [0.024, 1.44], [0, 1.475]], 8); return M.done();
}
/** ขวานมือเดียว คมเดียวหันไป +z */
export function axe1Model() {
  const M = new Maker([mat({ base: [0.1, 0.045, 0.022, 1], rough: 0.7 }), mat({ base: [0.46, 0.3, 0.14, 1], metal: 0.7, rough: 0.4 }), mat({ base: [0.2, 0.2, 0.23, 1], metal: 0.6, rough: 0.42, two: true }), mat({ base: [0.95, 0.72, 0.55, 1], metal: 0.45, rough: 0.2, em: [0.16, 0.05, 0.015], two: true })]);
  M.lathe(1, [[0, 0], [0.024, 0.012], [0.027, 0.036], [0.017, 0.05]]); M.lathe(0, [[0.0155, 0.05], [0.0165, 0.4], [0.0155, 0.78]]); wrap(M, 0, 0.017, 0.06, 0.27, 7); M.lathe(1, [[0.016, 0.3], [0.024, 0.306], [0.024, 0.32], [0.016, 0.326]]);
  M.box(1, [0, 0.7, 0], [0.027, 0.075, 0.036], 0.01); M.lathe(1, [[0.02, 0.77], [0.027, 0.785], [0.012, 0.81], [0, 0.86]]); M.box(2, [0, 0.7, -0.06], [0.018, 0.035, 0.03], 0.008);
  const R = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1, c = Math.sqrt(1 - Math.min(1, u * u) * 0.8); R.push([0.68 + u * 0.165, 0.025 + 0.085 * u * u, 0.02 + 0.215 * c, 0.011 * (1 - 0.45 * u * u)]); } M.blade(2, R, 3); return M.done();
}
/** ค้อนมือเดียว หัวเหลี่ยม */
export function hammer1Model() {
  const M = new Maker([mat({ base: [0.16, 0.09, 0.045, 1], rough: 0.66 }), mat(GOLD), mat({ base: [0.42, 0.44, 0.49, 1], metal: 0.65, rough: 0.36 }), mat({ base: [1, 0.76, 0.32, 1], metal: 0.2, rough: 0.3, em: [1.1, 0.6, 0.14] })]);
  M.lathe(1, [[0, 0], [0.024, 0.012], [0.029, 0.038], [0.018, 0.055]]); M.lathe(0, [[0.016, 0.055], [0.017, 0.4], [0.016, 0.66]]); wrap(M, 0, 0.0175, 0.065, 0.28, 7); M.lathe(1, [[0.017, 0.31], [0.025, 0.317], [0.025, 0.332], [0.017, 0.339]]);
  M.lathe(1, [[0.02, 0.6], [0.038, 0.63], [0.038, 0.648]]); M.box(2, [0, 0.72, 0], [0.07, 0.075, 0.105], 0.015); for (const s of [1, -1]) { M.box(1, [0, 0.72, s * 0.116], [0.08, 0.085, 0.016], 0.009); M.box(2, [0, 0.72, s * 0.148], [0.074, 0.079, 0.021], 0.014); M.box(3, [s * 0.0715, 0.72, 0], [0.003, 0.009, 0.063]); M.box(3, [s * 0.0715, 0.72, 0], [0.003, 0.05, 0.009]); } M.lathe(1, [[0.038, 0.793], [0.034, 0.805], [0.016, 0.812], [0, 0.825]], 8); return M.done();
}
/** ลูกธนู หัวอยู่ +y */
export function arrowModel() { const M = new Maker([mat({ base: [0.24, 0.13, 0.06, 1], rough: 0.7 }), mat({ base: [0.75, 1, 0.55, 1], metal: 0.3, rough: 0.25, em: [0.35, 0.9, 0.25], two: true }), mat({ base: [0.8, 0.78, 0.66, 1], rough: 0.8, two: true })]); M.lathe(0, [[0.0055, 0], [0.0055, 0.72]], 6); M.lathe(1, [[0.012, 0.7], [0.017, 0.73], [0, 0.83]], 4); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, c = Math.cos(a), s = Math.sin(a), p = (r, y) => [c * r, y, s * r]; M.quad(2, p(0.005, 0.03), p(0.032, 0.02), p(0.03, 0.13), p(0.005, 0.18)); } return M.done(); }
/** คันธนูที่งอตามแรงน้าว: สูง 1.5 ม. มือจับที่ 0.75 สายพักห่างมือ 0.17 น้าวสุด 0.54 */
export const BOW = { len: 1.5, rest: 0.17, pull: 0.37 };
export class BowModel {
  constructor() {
    this.N = 25; this.K = 8; const n = this.N * this.K + 3 * 6, idx = [], col = []; for (let i = 0; i < this.N; i++) for (let k = 0; k < this.K; k++) { const u = Math.abs(i / (this.N - 1) * 2 - 1); col.push(...(u < 0.13 ? [0.05, 0.022, 0.018] : u > 0.93 || u > 0.13 && u < 0.18 || u > 0.55 && u < 0.6 ? [0.66, 0.4, 0.13] : [0.2, 0.085, 0.03]), 1); } for (let i = 0; i + 1 < this.N; i++) for (let k = 0; k < this.K; k++) { const a = i * this.K + k, b = i * this.K + (k + 1) % this.K; idx.push(a, b, b + this.K, a, b + this.K, a + this.K); } const lim = idx.length, s0 = this.N * this.K; for (let i = 0; i < 2; i++) for (let k = 0; k < 6; k++) { const a = s0 + i * 6 + k, b = s0 + i * 6 + (k + 1) % 6; idx.push(a, b, b + 6, a, b + 6, a + 6); } for (let i = 0; i < 18; i++) col.push(0.9, 1, 0.75, 1);
    this.model = { geo: { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), jo: null, we: null, col: new Float32Array(col), idx: new Uint32Array(idx), parts: [{ mat: mat({ rough: 0.4, metal: 0.1 }), start: 0, count: lim }, { mat: mat({ rough: 0.5, em: [0.12, 0.3, 0.08] }), start: lim, count: idx.length - lim }] }, bounds: { min: [-1, 0, -1], max: [1, 1.5, 1], c: [0, 0.75, 0], r: 1.2 }, skin: null, clips: {} }; this.set(0);
  }
  /** เส้นกลางคัน s = -1..1 */
  mid(s, d) { const u = Math.abs(s), b = lerp(0.16, 0.36, d), y = 0.75 * (u - d * 0.17 * u * u), z = 0.02 - (BOW.rest + 0.02 + d * 0.13) * u ** 1.7 * (1 + b) + b * (BOW.rest + 0.03) * u ** 5; return [0, 0.75 + Math.sign(s) * y, z]; }
  set(d) {
    d = clamp(d, -0.12, 1); if (this.d === d) return; this.d = d; const { pos, nrm } = this.model.geo; let o = 0; const put = (c, n) => { pos.set(c, o); nrm.set(n, o); o += 3; };
    for (let i = 0; i < this.N; i++) { const s = i / (this.N - 1) * 2 - 1, c = this.mid(s, d), t = norm(sub(this.mid(Math.min(1, s + 0.03), d), this.mid(Math.max(-1, s - 0.03), d))), z = norm(cross([1, 0, 0], t)), u = Math.abs(s), w = lerp(0.019, 0.008, u), h = u < 0.13 ? 0.02 : lerp(0.015, 0.006, u); for (let k = 0; k < this.K; k++) { const a = k / this.K * TAU, x = Math.cos(a), y = Math.sin(a), n = [x, z[1] * y, z[2] * y]; put([c[0] + x * w, c[1] + z[1] * y * h, c[2] + z[2] * y * h], n); } }
    const A = this.mid(-1, d), B = this.mid(1, d), P = [A, [0, 0.75, d > 0.001 ? -BOW.rest - BOW.pull * d : (A[2] + B[2]) / 2 - d * 0.25], B]; for (const p of P) for (let k = 0; k < 6; k++) { const a = -k / 6 * TAU, n = [Math.cos(a), 0, Math.sin(a)]; put([p[0] + n[0] * 0.003, p[1], p[2] + n[2] * 0.003], n); } this.dirty = true;
  }
  sync(gl) { if (!gl || !this.model.buf || !this.dirty) return; this.dirty = false; for (const [i, a] of [[0, this.model.geo.pos], [1, this.model.geo.nrm]]) { gl.bindBuffer(gl.ARRAY_BUFFER, this.model.buf[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a); } }
}
