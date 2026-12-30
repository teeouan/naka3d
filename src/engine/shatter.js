// ของแข็งแตกเป็นชิ้น เศษกระเด็น สายฟ้าแตกกิ่ง และรอยร้าวบนพื้น · ไม่แตะ WebGL ทดสอบใน node ได้
// วิธีตัดรูปทรงนูนด้วยระนาบ เศษที่เด้งแล้วหยุด และสายฟ้าแบบแบ่งครึ่ง ดัดแปลงจาก Bloodshot
// MIT License · Copyright (c) 2026 Anomaly · https://github.com/anomalyco/bloodshot
import { add, sub, mul, mad, dot, cross, norm, len, rng, qAxis, qMul, qNorm, mTRS, clamp } from './math.js';
const EPS = 1e-5, TAU = Math.PI * 2;
const near = (a, b) => len(sub(a, b)) < EPS * 4, uniq = (l, p) => { if (!l.some((q) => near(q, p))) l.push(p); };
/** รูปทรงนูน เก็บเป็นหน้าหลายเหลี่ยมที่หันออก · cap = หน้าที่เพิ่งถูกตัด */
export class Solid {
  constructor(f = []) { this.f = f; }
  static box([x, y, z]) { const p = (a, b, c) => [a * x / 2, b * y / 2, c * z / 2], F = (n, ...v) => ({ n, v, cap: false }); return new Solid([F([0, 0, 1], p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)), F([0, 0, -1], p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)), F([1, 0, 0], p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)), F([-1, 0, 0], p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)), F([0, 1, 0], p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)), F([0, -1, 0], p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1))]); }
  /** ตัดด้วยระนาบ เก็บฝั่ง dot(p, n) <= d แล้วปิดหน้าที่เปิด */
  clip(n, d) {
    const l = len(n); if (l < 1e-7) return this; n = mul(n, 1 / l); const out = [], cap = []; let any = false; const D = (p) => { const v = dot(p, n) - d; return Math.abs(v) <= EPS ? 0 : v; };
    for (const f of this.f) {
      const o = []; let a = f.v.at(-1), da = D(a);
      for (const b of f.v) { const db = D(b); if (da > 0 || db > 0) any = true; if ((da > 0) !== (db > 0) && da && db) { const h = mad(a, sub(b, a), clamp(da / (da - db))); uniq(o, h); uniq(cap, h); } if (db <= 0) { uniq(o, b); if (!db) uniq(cap, b); } a = b; da = db; }
      if (o.length > 2) out.push({ ...f, v: o });
    }
    if (any && cap.length > 2) { const c = mul(cap.reduce(add), 1 / cap.length), u = norm(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)), v = cross(n, u), A = (p) => { const r = sub(p, c); return Math.atan2(dot(r, v), dot(r, u)); }; out.push({ n, v: cap.sort((p, q) => A(p) - A(q)), cap: true }); }
    this.f = out; return this;
  }
  /** ปริมาตรกับจุดศูนย์ถ่วง */
  mass() { let V = 0, m = [0, 0, 0]; for (const { v } of this.f) for (let i = 1; i + 1 < v.length; i++) { const w = dot(v[0], cross(v[i], v[i + 1])) / 6; V += w; m = mad(m, add(add(v[0], v[i]), v[i + 1]), w / 4); } return { v: V, c: V > 1e-12 ? mul(m, 1 / V) : [0, 0, 0] }; }
  shift(o) { for (const f of this.f) f.v = f.v.map((p) => add(p, o)); return this; }
}
/** หั่นกล่องเป็นชิ้นตามจุดใกล้สุด ชิ้นต่อกันสนิทไม่มีช่องว่าง → [{ solid, at }] */
export function split(size, n, seed = 1) {
  const r = rng(seed), P = Array.from({ length: n }, () => size.map((s) => (r() - 0.5) * s * 0.92)), o = [];
  P.forEach((p, i) => { const s = Solid.box(size); P.forEach((q, k) => { if (k !== i && s.f.length) s.clip(sub(q, p), dot(mul(add(p, q), 0.5), norm(sub(q, p)))); }); const { v, c } = s.mass(); if (v > 1e-7) o.push({ solid: s.shift(mul(c, -1)), at: c, v }); }); return o;
}
/** โมเดลหน้าเรียบ: วัสดุแรก = ผิวนอก วัสดุสอง = เนื้อในตรงรอยแตก */
export function solidModel(s, mats, scale = 1) {
  const g = { pos: [], nrm: [], uv: [], col: [], idx: [], parts: [] }; let R = 0;
  [false, true].forEach((cap, k) => { const start = g.idx.length; for (const f of s.f) if (f.cap === cap) for (let i = 1; i + 1 < f.v.length; i++) for (const p of [f.v[0], f.v[i], f.v[i + 1]]) { const q = mul(p, scale); R = Math.max(R, len(q)); g.idx.push(g.pos.length / 3); g.pos.push(...q); g.nrm.push(...f.n); g.uv.push(q[0] + q[2], q[1]); g.col.push(1, 1, 1, 1); } if (g.idx.length > start) g.parts.push({ mat: mats[k], start, count: g.idx.length - start }); });
  return { geo: { pos: new Float32Array(g.pos), nrm: new Float32Array(g.nrm), uv: new Float32Array(g.uv), col: new Float32Array(g.col), idx: new Uint32Array(g.idx), jo: null, we: null, parts: g.parts }, bounds: { min: [-R, -R, -R], max: [R, R, R], c: [0, 0, 0], r: R }, skin: null, clips: {} };
}
const M = (base, o = {}) => ({ name: 'shard', base: [...base, 1], metal: 0, rough: 0.9, em: [0, 0, 0], map: null, mode: 0, cut: 0.5, two: false, ...o });
export const LOOK = {
  rock: { size: [1, 0.8, 1.1], mats: () => [M([0.3, 0.27, 0.25]), M([0.52, 0.45, 0.38])] },
  concrete: { size: [1, 0.8, 1.1], mats: () => [M([0.4, 0.39, 0.37]), M([0.56, 0.53, 0.49])] },
  ice: { size: [0.62, 1.5, 0.66], mats: () => [M([0.42, 0.72, 0.95], { rough: 0.16, em: [0.03, 0.1, 0.17] }), M([0.7, 0.9, 1], { rough: 0.1, em: [0.06, 0.17, 0.26] })] },
};
/** ชุดเศษ 6 แบบต่อชนิด ปรับให้รัศมีเท่ากัน เศษหลายร้อยชิ้นจึงวาดด้วยโมเดลไม่กี่ตัว */
export function shards(kind) { const L = LOOK[kind], m = L.mats(); return split(L.size, 9, kind === 'ice' ? 5 : 11).sort((a, b) => b.v - a.v).slice(0, 6).map((q) => { const R = Math.max(...q.solid.f.flatMap((f) => f.v.map(len))); return solidModel(q.solid, m, 1 / R); }); }

/** เศษกระเด็น: แรงโน้มถ่วง แรงต้านอากาศ เด้งตามพื้นเอียง แล้วหยุดนิ่งก่อนจมหาย */
export class Debris {
  constructor(H, max = 260) { this.H = H; this.max = max; this.l = []; this.acc = 0; }
  clear() { this.l.length = 0; }
  add(o) { if (this.l.length >= this.max) this.l.shift(); const q = { k: 'rock', i: 0, p: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], q: [0, 0, 0, 1], s: 0.1, sq: [1, 1, 1], drag: 0.05, life: 2.2, t: 0, rest: 0, ...o }; this.l.push(q); return q; }
  /** แตกกระจายจากจุดเดียว · up = สัดส่วนที่พุ่งขึ้น · size = [เล็ก, ใหญ่] เศษเล็กมีมากกว่า */
  burst(k, p, n, { sp = 5, up = 0.8, size = [0.05, 0.2], spread = 0.3, life = 2.2, dir = null } = {}) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, R = Math.random(), v = sp * (0.35 + 0.65 * Math.random()), s = size[0] + (size[1] - size[0]) * R ** 2.4, h = Math.sqrt(Math.random()); this.add({ k, i: (Math.random() * 6) | 0, p: [p[0] + Math.sin(a) * spread * h, p[1] + Math.random() * spread * 0.5, p[2] + Math.cos(a) * spread * h], v: [Math.sin(a) * v * (1 - up * 0.45) + (dir?.[0] || 0), v * up * (0.6 + 0.6 * Math.random()), Math.cos(a) * v * (1 - up * 0.45) + (dir?.[2] || 0)], w: [0, 0, 0].map(() => (Math.random() - 0.5) * 22), q: qAxis(norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() + 0.01]), Math.random() * TAU), s, sq: [0.75 + Math.random() * 0.5, 0.6 + Math.random() * 0.5, 0.75 + Math.random() * 0.5], drag: 0.02 / s ** 0.5, life: life * (0.75 + Math.random() * 0.5) }); }
  }
  /** แผ่นพื้นดันขึ้นมาเอียงออกจากศูนย์กลาง ค้างแล้วจมกลับ */
  slabs(k, x, z, r, n, s = 0.6, life = 1.5) { const a0 = Math.random() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i + Math.random() * 1.1) / n * TAU, R = r * (0.5 + Math.random() * 0.52), px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R; this.add({ k, i: i % 6, slab: 1, p: [px, this.H(px, pz), pz], q: qNorm(qMul(qAxis([Math.cos(a), 0, -Math.sin(a)], 0.35 + Math.random() * 0.45), qAxis([0, 1, 0], Math.random() * TAU))), s: s * (0.7 + Math.random() * 0.6), sq: [0.7, k === 'ice' ? 1.5 : 1.15, 0.6], life: life * (0.85 + Math.random() * 0.3), late: Math.random() * 0.07 }); } }
  update(dt) { this.acc = Math.min(this.acc + dt, 0.1); const h = 1 / 60; while (this.acc >= h) { this.acc -= h; this.step(h); } if (this.l.length) this.l = this.l.filter((q) => q.t < q.life + 0.5); }
  step(h) {
    for (const q of this.l) {
      q.t += h; if (q.slab || q.rest) continue; const v = q.v, sp = len(v), k = 1 / (1 + q.drag * sp * h); v[0] *= k; v[1] = v[1] * k - 15 * h; v[2] *= k; for (let c = 0; c < 3; c++) q.p[c] += v[c] * h;
      const wl = len(q.w); if (wl > 0.01) q.q = qNorm(qMul(qAxis(mul(q.w, 1 / wl), wl * h), q.q)); const R = q.s * 0.45, y = this.H(q.p[0], q.p[2]) + R;
      if (q.p[1] < y) { q.p[1] = y; const e = 0.25, n = norm([this.H(q.p[0] - e, q.p[2]) - this.H(q.p[0] + e, q.p[2]), 2 * e, this.H(q.p[0], q.p[2] - e) - this.H(q.p[0], q.p[2] + e)]), vn = dot(v, n); if (vn < 0) { const b = -vn * 0.34, t = mul(mad(v, n, -vn), 0.62); q.v = mad(t, n, b < 0.5 ? 0 : b); q.w = mul(q.w, 0.55); } if (len(q.v) < 0.45 && n[1] > 0.7) q.rest = 1; }
    }
  }
  /** ส่งให้ตัววาด · get(ชนิด, แบบ) → โมเดล */
  draw(ents, get) { for (const q of this.l) { let s = q.s, p = q.p; const out = clamp((q.t - q.life) / 0.5); if (q.slab) { const t = Math.max(0, q.t - q.late), up = 1 - (1 - clamp(t / 0.11)) ** 3, y = -0.95 + up - 1.05 * out * out; p = [p[0], p[1] + y * s, p[2]]; if (t <= 0) continue; } else if (out) { s *= 1 - out; p = [p[0], p[1] - out * q.s * 0.5, p[2]]; } if (s > 0.004) ents.push({ model: get(q.k, q.i), M: mTRS(p, q.q, mul(q.sq, s)), c: p, r: s * 1.6, tint: q.tint, noShadow: s < 0.12 }); } }
}

const h01 = (k) => { let x = Math.imul(k ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 8) / 16777216; };
/** แนวสายฟ้า: แบ่งครึ่งทีละชั้น ปลายสองข้างอยู่ที่เดิมเสมอ seed เดิมได้รูปเดิม · n ต้องเป็นกำลังสอง */
export function channel(a, b, { seed = 1, n = 32, wander = 0.13 } = {}) {
  const d = sub(b, a), L = len(d), ax = L > 1e-6 ? mul(d, 1 / L) : [0, 1, 0], u = norm(cross(ax, Math.abs(ax[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0])), v = cross(u, ax), P = Array(n + 1); P[0] = [...a]; P[n] = [...b]; let s = wander * L;
  for (let w = n; w > 1; w /= 2) { for (let i = 0; i < n; i += w) { const j = i + w / 2, k = seed * 8191 + (j * 128 / n | 0) * 379, t = TAU * h01(k), r = s * (0.33 + 0.82 * h01(k ^ 91)); P[j] = mad(mad(mul(add(P[i], P[i + w]), 0.5), u, r * Math.cos(t)), v, r * Math.sin(t)); } s *= 0.6; } return P;
}
/** สายฟ้าทั้งต้น: [{ p: จุด, w: ความหนา, al: ความสว่าง }] กิ่งงอกจากจุดบนเส้นหลักจริง */
export function lightning(a, b, { seed = 1, forks = 5, wander = 0.13, w = 0.1, n = 32 } = {}) {
  const P = channel(a, b, { seed, n, wander }), d = sub(b, a), L = len(d), o = [{ p: P, w, al: 1 }];
  for (let i = 0; i < forks; i++) { const k = seed * 131 + (i + 1) * 7247, j = Math.round(n * (0.1 + 0.75 * h01(k))), g = 0.09 + 0.24 * h01(k ^ 4), e = [1, 2, 3].map((q) => h01(k ^ (q * 977)) - 0.5); o.push({ p: channel(P[j], add(add(P[j], mul(d, g)), mul(e, 1.7 * g * L)), { seed: k, n: 8, wander: wander * 1.2 }), w: w * (0.35 + 0.3 * h01(k ^ 5)), al: 0.7, from: j / n }); } return o;
}
/** รอยร้าวบนพื้นรอบจุดกระแทก: [{ p: [[x, z]...], w: [ความกว้างที่แต่ละจุด], d: ระยะเริ่มจากกลาง 0–1 }] */
export function cracks(x, z, r, seed = 1, n = 8) {
  const o = [], R = rng(seed), go = (px, pz, a, L, w, d, deep) => { const p = [[px, pz]], W = [w], N = Math.max(3, Math.ceil(L / (r * 0.13))); for (let i = 1; i <= N; i++) { a += (R() - 0.5) * 0.95; px += Math.sin(a) * L / N; pz += Math.cos(a) * L / N; p.push([px, pz]); W.push(w * (1 - i / N) ** 0.8); if (deep && i > 1 && i < N && R() < 0.34) go(px, pz, a + (R() < 0.5 ? -1 : 1) * (0.55 + R() * 0.5), L * (0.25 + R() * 0.25), W[i] * 0.7, d + (1 - d) * i / N, 0); } o.push({ p, w: W, d }); };
  const a0 = R() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i + (R() - 0.5) * 0.6) / n * TAU; go(x + Math.sin(a) * r * 0.06, z + Math.cos(a) * r * 0.06, a, r * (0.62 + R() * 0.42), r * 0.032, 0, 1); } return o;
}
