// ต้นไม้ พุ่มไม้ เฟิร์น และเห็ดที่ปั้นด้วยโค้ด ไม่มีไฟล์ภาพ ไม่แตะ WebGL
// การแตกกิ่ง (มุม ระยะ การสับช่อง แรงดึงขึ้น) ดัดแปลงจาก ez-tree · MIT License · Copyright (c) 2024 Daniel Greenheck · https://github.com/dgreenheck/ez-tree
// ใบ เรือนยอด สน หลิว และการลงสีเขียนใหม่ให้เข้ากับฉากทรงเหลี่ยมของเรา
import { add, sub, mul, mad, norm, cross, dot, len, lerp, clamp, mix3, hex3, rng, qId, qAxis, qMul, qNorm, qRot } from './math.js';
import { boundsOf } from './gltf.js';

const UP = [0, 1, 0], X = [1, 0, 0], Z = [0, 0, 1], TAU = Math.PI * 2;
const mat = (two) => ({ name: two ? 'ใบ' : 'เปลือกไม้', base: [1, 1, 1, 1], metal: 0, rough: two ? 0.78 : 0.9, map: null, mr: null, nm: null, nmScale: 1, em: [0, 0, 0], emMap: null, cut: 0, blend: false, two, gl: null });

/** ที่เก็บจุด: 0 เปลือกไม้ 1 แกนทึบของพุ่ม (ใช้แทนทั้งพุ่มในเงาไกล) 2 ใบ (วาดสองหน้า) · ช่องสีที่ 4 = ใบไหวตามลมแค่ไหน */
class Buf {
  constructor() { this.p = []; this.n = []; this.c = []; this.ix = [[], [], []]; }
  v(p, n, c, a = 0) { this.p.push(...p); this.n.push(...n); this.c.push(...c, a); return this.p.length / 3 - 1; }
  t(k, ...i) { this.ix[k].push(...i); }
  model() { if (this.wc) return paintModel(this); const pos = new Float32Array(this.p), n = pos.length / 3, [a, s, l] = this.ix, b = [...s, ...l], parts = []; if (a.length) parts.push({ mat: mat(false), start: 0, count: a.length }); if (b.length) parts.push({ mat: mat(true), start: a.length, count: b.length, ...(s.length ? { low: [a.length, s.length] } : {}) }); return { geo: { pos, nrm: new Float32Array(this.n), uv: new Float32Array(n * 2), jo: null, we: null, col: new Float32Array(this.c), idx: Uint32Array.from([...a, ...b]), parts }, bounds: boundsOf(pos), skin: null, clips: {}, leaf: 2 }; }
}
const shuffle = (n, r) => { const a = Array.from({ length: n }, (_, i) => i); for (let k = n - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };

/** โตกิ่งทั้งต้น คืน {rods, tips} */
function grow(o, r) {
  const rods = [], tips = [], Q = [{ p: [0, -0.2, 0], q: qId(), L: o.len[0] + 0.2, R: o.rad[0], lv: 0 }], last = o.kids.length;
  for (let b; (b = Q.shift());) {
    const n = o.sec[b.lv], S = []; let { p, q } = b; const tp = o.taper?.[b.lv] ?? 0.7;
    for (let i = 0; i <= n; i++) {
      const R = Math.max(0.012, b.R * (1 - tp * i / n)); S.push({ p, q, r: b.lv === 0 && i === 0 ? R * (o.flare ?? 1.5) : R }); p = add(p, qRot(q, [0, b.L / n, 0]));
      const g = (o.gnarl[b.lv] ?? 0.1) * Math.max(1, Math.min(2.2, 0.35 / Math.sqrt(R))); q = qMul(q, qMul(qAxis(X, (r() * 2 - 1) * g), qAxis(Z, (r() * 2 - 1) * g)));
      const u = qRot(q, UP), ax = cross(u, UP), s = len(ax), f = o.pull?.[b.lv] ?? 0.05; if (s > 1e-5) { const full = Math.atan2(s, u[1]); q = qMul(qAxis(mul(ax, 1 / s), clamp(f, -(Math.PI - full), full)), q); } q = qNorm(q);
    }
    rods.push({ S, seg: o.seg[b.lv], lv: b.lv }); if (b.lv === last || b.lv === 0) tips.push({ p: S[n].p, lv: b.lv }); if (b.lv === last) continue;
    const k = o.kids[b.lv], off = r(), slot = shuffle(k, r), st = o.start[b.lv];
    for (let i = 0; i < k; i++) { const t = Math.min(0.98, st + (i + r()) * (1 - st) / k), h = t * n, j = Math.min(n - 1, Math.floor(h)), f = h - j, A = S[j], B = S[j + 1], phi = TAU * (off + (slot[i] + r() - 0.5) / k); Q.push({ p: mix3(A.p, B.p, f), q: qNorm(qMul(A.q, qMul(qAxis(UP, phi), qAxis(X, o.angle[b.lv] * (0.85 + r() * 0.3) * Math.PI / 180)))), L: o.len[b.lv + 1] * (0.8 + r() * 0.4) * (1 - (o.cone ?? 0.35) * (t - st) / (1 - st)), R: Math.min(o.rad[b.lv + 1], lerp(A.r, B.r, f) * 0.85), lv: b.lv + 1 }); }
  }
  return { rods, tips };
}
function bark(B, rods, r, [dark, light], spot) {
  for (const { S, seg } of rods) { let prev = null; const f = r() * TAU; S.forEach((s, i) => { const row = [], h = i / (S.length - 1); for (let k = 0; k <= seg; k++) { const a = k / seg * TAU + f, d = qRot(s.q, [Math.cos(a), 0, Math.sin(a)]), m = clamp(0.3 + 0.5 * h + 0.35 * Math.sin((k % seg) * 2.4 + i * 1.7)); let c = mix3(dark, light, m); if (spot && ((k % seg) * 7 + i * 5) % 11 < 2.2) c = spot; row.push(B.v(mad(s.p, d, s.r), d, c)); } if (prev) for (let k = 0; k < seg; k++) B.t(0, prev[k], row[k], prev[k + 1], prev[k + 1], row[k], row[k + 1]); prev = row; }); }
}
// ทรงกลมหยาบ 20 หน้า ใช้เป็นแกนทึบของพุ่มใบ
const G = (1 + Math.sqrt(5)) / 2, ICO = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]].map(norm), FACE = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];

/** เรือนยอด: พุ่มใบหลายก้อน แต่ละก้อนมีแกนทึบสีเข้มและใบจริงหุ้มรอบ */
function crown(B, C, r, { cols: [deep, base, tip], n = 88, size = 0.31, flat = 0.8, bloom = null, bloomK = 0.2 }) {
  let lo = 1e9, hi = -1e9; const mid = [0, 0, 0]; for (const c of C) { lo = Math.min(lo, c.p[1] - c.r * flat); hi = Math.max(hi, c.p[1] + c.r * flat); for (let i = 0; i < 3; i++) mid[i] += c.p[i] / C.length; } mid[1] = lerp(lo, hi, 0.3);
  const shade = (y, up) => clamp(0.12 + 0.62 * (y - lo) / (hi - lo) + 0.3 * up), col = (k) => (k < 0.5 ? mix3(deep, base, k * 2) : mix3(base, tip, k * 2 - 1));
  for (const c of C) {
    const id = ICO.map((d) => { const R = c.r * (0.46 + r() * 0.2), q = [c.p[0] + d[0] * R, c.p[1] + d[1] * R * flat, c.p[2] + d[2] * R]; return B.v(q, norm(add(d, mul(norm(sub(q, mid)), 0.8))), mul(col(shade(q[1], d[1]) * 0.75), 0.82), 0.4); }); for (let i = 0; i < 60; i += 3) B.t(1, id[FACE[i]], id[FACE[i + 1]], id[FACE[i + 2]]);
    const m = Math.round(n * c.r * c.r), f = r() * TAU; for (let i = 0; i < m; i++) {
      const y = 1 - (i + 0.5) / m * 1.82, k = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + f, d = [Math.cos(a) * k, y, Math.sin(a) * k], R = c.r * (0.66 + r() * 0.38), p = [c.p[0] + d[0] * R, c.p[1] + d[1] * R * flat, c.p[2] + d[2] * R]; if (C.some((q) => q !== c && Math.hypot(p[0] - q.p[0], (p[1] - q.p[1]) / flat, p[2] - q.p[2]) < q.r * 0.7)) continue;
      const w = r() * TAU, s1 = norm(cross(d, Math.abs(d[1]) > 0.9 ? X : UP)), s2 = cross(d, s1), t = norm([s1[0] * Math.cos(w) + s2[0] * Math.sin(w) + d[0] * 0.55, s1[1] * Math.cos(w) + s2[1] * Math.sin(w) + d[1] * 0.55 - 0.3, s1[2] * Math.cos(w) + s2[2] * Math.sin(w) + d[2] * 0.55]), e = norm(cross(d, t)), s = size * (0.7 + r() * 0.6), N = norm(add(add(mul(d, 0.9), mul(norm(sub(p, mid)), 0.8)), [0, 0.25, 0])), fl = bloom && r() < bloomK, cc = mul(fl ? bloom : col(shade(p[1], d[1])), 0.84 + r() * 0.32), dn = mul(d, -s * 0.16), w2 = s * 0.36;
      const q0 = B.v(mad(p, t, -s * 0.5), N, mul(cc, 0.72), 0.5), q1 = B.v(add(mad(p, e, w2), dn), N, cc, 1), q2 = B.v(mad(p, t, s * 0.55), N, mul(cc, 1.12), 1), q3 = B.v(add(mad(p, e, -w2), dn), N, cc, 1); B.t(2, q0, q1, q2, q0, q2, q3);
    }
  }
}
/** ช่อใบเรียว (กิ่งสน ใบเฟิร์น ริ้วหลิว): แกนโค้งกับแฉกสองข้าง */
function frond(B, p, d, L, W, { droop, cols: [a, b], n = 4, lift = 0, teeth = 0.55, nUp = 1 }) {
  const side = norm(cross(d, Math.abs(d[1]) > 0.95 ? X : UP)); let q = p, v = d, prev = null; for (let i = 0; i <= n; i++) { const t = i / n, N = norm([d[0] * 0.55, nUp, d[2] * 0.55]), c = mix3(a, b, t), sp = B.v(q, N, c, t); if (prev !== null) { const w = W * (1 - t * 0.82) * 0.5, m = mad(prev.q, v, L / n * teeth), l = B.v([m[0] + side[0] * w, m[1] - w * 0.35, m[2] + side[2] * w], N, mul(c, 1.08), t), r = B.v([m[0] - side[0] * w, m[1] - w * 0.35, m[2] - side[2] * w], N, mul(c, 0.94), t); B.t(2, prev.i, l, sp, prev.i, sp, r); } prev = { q, i: sp }; v = norm([v[0], v[1] - droop / n + (i === 0 ? lift : 0), v[2]]); q = mad(q, v, L / n); }
}
const H = (...l) => l.map(hex3), BARK = H('#3b2a20', '#7a5a41'), GREY = H('#3a3532', '#857a70');

const broad = (o) => (B, r) => { const { rods, tips } = grow(o, r); bark(B, rods, r, o.bark || BARK, o.spot); const C = tips.map((t) => ({ p: t.p, r: o.puff * (0.8 + r() * 0.45) * (t.lv ? 1 : 1.15) })); crown(B, C, r, o.leaf); if (o.strands) for (const c of C) for (let i = 0; i < o.strands; i++) { const a = (i + r()) / o.strands * TAU, R = c.r * (0.72 + r() * 0.3), p = [c.p[0] + Math.cos(a) * R, c.p[1] - c.r * 0.1, c.p[2] + Math.sin(a) * R], L = Math.min(p[1] - 0.35, 1.5 + r() * 1.7); if (L > 0.5) frond(B, p, norm([Math.cos(a) * 0.4, -1, Math.sin(a) * 0.4]), L, 0.34, { droop: 0.4, cols: [o.leaf.cols[1], o.leaf.cols[2]], n: 4, nUp: 0.5 }); } };
const pine = (o) => (B, r) => { const S = Array.from({ length: 5 }, (_, i) => ({ p: [0, -0.2 + i / 4 * o.h * 0.97, 0], q: qId(), r: o.rad * (i ? 1 - i / 4.2 : 1.45) })); bark(B, [{ S, seg: 6 }], r, BARK); const [deep, base, tip] = o.cols; for (let t = 0; t < o.tiers; t++) { const f = t / (o.tiers - 1), y = lerp(o.low, o.h * 0.93, f ** 0.88), W = (o.w * (1 - f) ** 0.86 + 0.3) * (0.92 + r() * 0.16), k = Math.max(5, Math.round(o.n * (1 - f * 0.45))), off = r() * TAU, cn = []; const sh = mul(deep, 0.62 + f * 0.5); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; cn.push(B.v([Math.cos(a) * W * 0.62, y - W * 0.3, Math.sin(a) * W * 0.62], [Math.cos(a), 0.4, Math.sin(a)], sh, 0.2)); } const top = B.v([0, y + W * 0.5 + 0.22, 0], UP, sh, 0.2); for (let i = 0; i < 7; i++) B.t(1, cn[i], top, cn[(i + 1) % 7]); for (let i = 0; i < k; i++) { const a = off + (i + (r() - 0.5) * 0.5) / k * TAU, L = W * (0.88 + r() * 0.3); frond(B, [Math.cos(a) * 0.06, y + W * 0.16 + r() * 0.08, Math.sin(a) * 0.06], norm([Math.cos(a), 0.12 - (1 - f) * 0.16, Math.sin(a)]), L, L * 0.62 + 0.16, { droop: 0.62, cols: [mix3(deep, base, 0.3 + f * 0.4), mix3(base, tip, 0.35 + f * 0.5 + r() * 0.15)], n: 4 }); } } if (o.snow) for (let i = 2; i < B.c.length / 4; i++) { const a = B.c[i * 4 + 3], w = B.n[i * 3 + 1] < 0.6 || a === 0 ? 0 : a < 0.3 ? 0.6 : a < 0.8 ? 0.85 : 0.25; for (let k = 0; k < 3; k++) B.c[i * 4 + k] = lerp(B.c[i * 4 + k], [0.72, 0.78, 0.86][k], w); } };
const dead = (o) => (B, r) => bark(B, grow(o, r).rods, r, o.bark || GREY);
const bush = (o) => (B, r) => { const C = Array.from({ length: o.k }, (_, i) => { const a = i / o.k * TAU + r(), d = i ? o.w * (0.55 + r() * 0.35) : 0; return { p: [Math.cos(a) * d, o.r * (i ? 0.42 : 0.62), Math.sin(a) * d], r: o.r * (i ? 0.7 + r() * 0.3 : 1) }; }); crown(B, C, r, o.leaf); };
const fern = (o) => (B, r) => { for (let i = 0; i < o.n; i++) { const a = i / o.n * TAU + r() * 0.5, up = i % 2 ? 2.6 : 1.3; frond(B, [Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04], norm([Math.cos(a), up, Math.sin(a)]), o.L * (0.8 + r() * 0.4), o.W, { droop: 1.05, cols: o.cols, n: 5, teeth: 0.75 }); } };
const mush = (o) => (B, r) => { for (let i = 0; i < o.n; i++) { const a = i / o.n * TAU + r(), d = i ? 0.2 + r() * 0.22 : 0, h = (i ? 0.22 + r() * 0.24 : 0.62), R = h * 0.52, x = Math.cos(a) * d, z = Math.sin(a) * d, P = [[0.09, -0.05, 0], [0.06, h * 0.8, 0], [R, h * 0.74, 1], [R * 0.86, h * 0.95, 1], [R * 0.45, h * 1.14, 1], [0.001, h * 1.2, 1]]; let prev = null; P.forEach(([q, y, k], j) => { const row = []; for (let s = 0; s <= 9; s++) { const b = s / 9 * TAU, D = [Math.cos(b), 0, Math.sin(b)]; row.push(B.v([x + D[0] * q, y, z + D[2] * q], norm([D[0], k ? (j - 2) * 0.6 - 0.1 : 0, D[2]]), k ? mul(o.cap, 0.7 + 0.12 * j) : o.stem)); } if (prev) for (let s = 0; s < 9; s++) B.t(1, prev[s], row[s], prev[s + 1], prev[s + 1], row[s], row[s + 1]); prev = row; }); } };

// ---------- ต้นไม้สีน้ำ ----------
// แนวคิดจากงานของ oters1225 (ใบสีเรียบ 3 สีเลือกตามทิศแสงและความลึกในพุ่ม โมเดลเงาแยก แผ่นใบหันหากล้อง) เขียนใหม่ทั้งหมด ไม่ได้ใช้โค้ดหรือไฟล์ของเขา
// ใบเก็บเป็น "จุดกลาง + มุม" แล้วกางในเชเดอร์: pos = กลางใบ, uv = [ความลึก 0 ใน 1 นอก, เลขสุ่ม], col = [มุม x, มุม y, องศา, ไหว]
const LEAF = [[0, 0.55], [0.27, 0.02], [0.15, -0.42], [-0.15, -0.42], [-0.27, 0.02]], LEAFT = [0, 1, 4, 1, 2, 4, 2, 3, 4];
function painted(B, C, r, { cols, n = 1050, size = 0.108, flat = 0.8 }) {
  const mid = [0, 0, 0]; let lo = 1e9, hi = -1e9, span = 0; for (const c of C) { for (let i = 0; i < 3; i++) mid[i] += c.p[i] / C.length; lo = Math.min(lo, c.p[1] - c.r * flat); hi = Math.max(hi, c.p[1] + c.r * flat); } mid[1] = lerp(lo, hi, 0.3); for (const c of C) span = Math.max(span, Math.hypot(c.p[0] - mid[0], c.p[1] - mid[1], c.p[2] - mid[2]) + c.r);
  const u = [], put = (p, N, d, q, c) => { u[B.p.length / 3] = [d, q]; return B.v(p, N, c.slice(0, 3), c[3]); }, deep = (p) => clamp(Math.hypot(p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]) / span * 0.75 + 0.35 * (p[1] - lo) / (hi - lo)), ball = (c, k, list) => { const id = ICO.map((d) => { const p = [c.p[0] + d[0] * c.r * k, c.p[1] + d[1] * c.r * k * flat, c.p[2] + d[2] * c.r * k]; return put(p, norm(add(d, mul(norm(sub(p, mid)), 0.5))), deep(p) * 0.55, 0.3, [0, 0, 0, 0.4]); }); for (let i = 0; i < 60; i++) list.push(id[FACE[i]]); };
  const core = [], proxy = [], leaves = []; for (const c of C) { ball(c, 0.8, core); ball(c, 0.98, proxy); }
  for (const c of C) { const m = Math.round(n * c.r * c.r), f = r() * TAU; for (let i = 0; i < m; i++) { const y = 1 - (i + 0.5) / m * 1.86, k = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + f, d = [Math.cos(a) * k, y, Math.sin(a) * k], q = c.r * (0.74 + r() * 0.34), p = [c.p[0] + d[0] * q, c.p[1] + d[1] * q * flat, c.p[2] + d[2] * q]; if (C.some((o) => o !== c && Math.hypot(p[0] - o.p[0], (p[1] - o.p[1]) / flat, p[2] - o.p[2]) < o.r * 0.68)) continue; leaves.push([p, norm(add(d, mul(norm(sub(p, mid)), 0.28))), size * (0.6 + r() ** 2 * 1.0)]); } }
  // สลับลำดับทั้งต้น ใบช่วงต้นรายการจึงกระจายทั่วพุ่ม ระยะไกลวาดแค่ช่วงต้นแล้วขยายใบ
  const leaf = []; for (const i of shuffle(leaves.length, r)) { const [p, N, s] = leaves[i], q = r(), w = r() * TAU, d = deep(p), id = LEAF.map(([x, y]) => put(p, N, d, q, [x * s, y * s, w, 1])); for (const k of LEAFT) leaf.push(id[k]); }
  B.wc = { u, core, proxy, leaf, span: span * 2, pal: cols.flat() };
}
function paintModel(B) {
  const { u, core, proxy, leaf, span, pal } = B.wc, pos = new Float32Array(B.p), n = pos.length / 3, uv = new Float32Array(n * 2), wood = B.ix[0]; u.forEach((q, i) => { if (q) uv.set(q, i * 2); }); const a = wood.length, b = a + core.length, c = b + proxy.length, lod = [1, 0.36, 0.13].map((k) => Math.floor(leaf.length / 9 * k) * 9);
  return { geo: { pos, nrm: new Float32Array(B.n), uv, jo: null, we: null, col: new Float32Array(B.c), idx: Uint32Array.from([...wood, ...core, ...proxy, ...leaf]), full: c, parts: [{ mat: mat(false), start: 0, count: a }, { mat: mat(true), start: a, count: core.length, seen: 1 }, { mat: mat(true), start: b, count: proxy.length, cast: 1 }, { mat: mat(true), start: c, count: leaf.length, seen: 1, lod }] }, bounds: boundsOf(pos), skin: null, clips: {}, leaf: 3, span, pal, hull: { pos, idx: Uint32Array.from([...wood, ...proxy]) } };
}
const water = (o) => (B, r) => { const { rods, tips } = grow(o, r); bark(B, rods, r, o.bark || H('#6a5c5a', '#b79c84'), o.spot); const far = Math.max(...tips.map((t) => Math.hypot(t.p[0], t.p[2]))), top = Math.max(...tips.map((t) => t.p[1])); painted(B, tips.map((t) => { const k = Math.hypot(t.p[0], t.p[2]) / far; return { p: [t.p[0], Math.max(t.p[1], top * 0.5) + (o.dome ?? 1.3) * (1 - k * k) - 0.25 * k, t.p[2]], r: o.puff * (0.7 + r() * 0.5) * (t.lv ? 1.12 - 0.3 * k : 1.25) }; }), r, o.leaf); };
const waterBush = (o) => (B, r) => { const C = Array.from({ length: o.k }, (_, i) => { const a = i / o.k * TAU + r(), d = i ? o.w * (0.55 + r() * 0.35) : 0; return { p: [Math.cos(a) * d, o.r * (i ? 0.42 : 0.62), Math.sin(a) * d], r: o.r * (i ? 0.7 + r() * 0.3 : 1) }; }); painted(B, C, r, o.leaf); };

const stone = (B, p, s, c, r) => { const id = ICO.map((d) => { const k = 0.85 + r() * 0.3; return B.v([p[0] + d[0] * s * k, p[1] + d[1] * s * 0.7 * k, p[2] + d[2] * s * k], d, mul(c, 0.8 + 0.3 * d[1])); }); for (let i = 0; i < 60; i += 3) B.t(0, id[FACE[i]], id[FACE[i + 1]], id[FACE[i + 2]]); };
function fire(B, r) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; stone(B, [Math.cos(a) * 0.62, 0.06, Math.sin(a) * 0.62], 0.17 + r() * 0.05, hex3('#8d8880'), r); } stone(B, [0, -0.06, 0], 0.42, hex3('#2a211d'), r); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3, q = qMul(qAxis(UP, a), qAxis(X, 0.72)), p = [-Math.sin(a) * 0.42, 0.04, -Math.cos(a) * 0.42]; bark(B, [{ S: [0, 0.4, 0.8].map((h) => ({ p: add(p, qRot(q, [0, h, 0])), q, r: 0.07 })), seg: 6 }], r, H('#1d130e', '#5a3c26')); } }

const OAK = { len: [2.5, 2.05, 1.05], rad: [0.27, 0.13, 0.06], sec: [5, 4, 2], seg: [8, 5, 4], kids: [5, 2], start: [0.55, 0.4], angle: [52, 42], gnarl: [0.07, 0.12, 0.14], pull: [0.05, 0.1, 0.04], taper: [0.45, 0.6, 0.7], puff: 0.92 };
const GREEN = H('#1c3a16', '#4a7f26', '#a4c24a'), WC = H('#1d431f', '#476b2b', '#7f9f48', '#9db95a'), WIDE = { ...OAK, len: [2.2, 2.7, 1.25], kids: [7, 3], angle: [64, 44], rad: [0.36, 0.16, 0.07], flare: 1.9, puff: 0.86 };
/** ชื่อในคลัง: [ป้าย, ตัวปั้น, เลขสุ่ม, ค่าเสริมของของในคลัง] */
export const TREES = {
  oak_a: ['โอ๊กใหญ่', broad({ ...OAK, leaf: { cols: GREEN } }), 11], oak_b: ['โอ๊กพุ่มกว้าง', broad({ ...OAK, len: [2, 2.5, 1.1], kids: [6, 2], angle: [62, 40], leaf: { cols: H('#1f3d1a', '#567f28', '#b6c552') } }), 29],
  birch: ['เบิร์ช', broad({ len: [4.1, 1.25], rad: [0.15, 0.06], sec: [7, 3], seg: [7, 4], kids: [9], start: [0.42], angle: [56], gnarl: [0.035, 0.12], pull: [0.03, 0.1], taper: [0.6, 0.7], cone: 0.5, flare: 1.25, puff: 0.66, bark: H('#b9b4a8', '#efece2'), spot: hex3('#3a3634'), leaf: { cols: H('#3d5a1c', '#86a238', '#dcd66a'), size: 0.26, n: 105, flat: 0.92 } }), 7],
  maple: ['เมเปิลแดง', broad({ ...OAK, len: [2.4, 1.8, 0.95], leaf: { cols: H('#4a150f', '#a33c1c', '#e08a33') } }), 41], sakura: ['ซากุระ', broad({ ...OAK, len: [1.8, 2.3, 1.1], kids: [5, 2], angle: [58, 46], gnarl: [0.14, 0.2, 0.2], bark: H('#33231f', '#6d4b41'), leaf: { cols: H('#a8506c', '#e59ab0', '#fbe0e4'), size: 0.27, n: 100 } }), 17],
  willow: ['หลิว', broad({ ...OAK, len: [2.9, 1.7, 0.8], rad: [0.32, 0.13, 0.06], angle: [60, 50], gnarl: [0.12, 0.16, 0.2], strands: 9, puff: 0.86, leaf: { cols: H('#24401f', '#5d8436', '#a9bf5c'), n: 62 } }), 5],
  pine_a: ['สนสูง', pine({ h: 7.4, w: 1.6, rad: 0.2, low: 1.35, tiers: 11, n: 9, cols: H('#1d3d2a', '#3f7548', '#8db862') }), 3], pine_b: ['สนพุ่ม', pine({ h: 4.8, w: 1.95, rad: 0.18, low: 0.7, tiers: 8, n: 9, cols: H('#214627', '#4b8443', '#a0c263') }), 8], pine_dusk: ['สนหม่น', pine({ h: 6.6, w: 1.6, rad: 0.2, low: 1.5, tiers: 8, n: 8, cols: H('#1b3038', '#3b5f62', '#7a9c98') }), 13], pine_snow: ['สนหิมะ', pine({ h: 6.4, w: 1.7, rad: 0.2, low: 1.1, tiers: 8, n: 9, snow: 1, cols: H('#12291f', '#2c5a44', '#6f9a7e') }), 23],
  gnarl_a: ['ไม้แห้งกิ่งหงิก', dead({ len: [2.9, 2, 1.15, 0.7], rad: [0.27, 0.13, 0.06, 0.03], sec: [6, 5, 4, 2], seg: [7, 5, 4, 3], kids: [6, 3, 2], start: [0.4, 0.3, 0.3], angle: [58, 48, 40], gnarl: [0.16, 0.24, 0.26, 0.2], pull: [0.04, 0.09, 0.05, 0], taper: [0.6, 0.7, 0.75, 0.8], flare: 1.9 }), 19], gnarl_b: ['ไม้แห้งเอน', dead({ len: [2.3, 2.5, 1.3], rad: [0.3, 0.15, 0.06], sec: [6, 6, 4], seg: [7, 5, 3], kids: [4, 4], start: [0.5, 0.3], angle: [66, 50], gnarl: [0.24, 0.24, 0.24], pull: [0.02, 0.1, 0.05], taper: [0.45, 0.75, 0.85], flare: 2 }), 37],
  bush_a: ['พุ่มไม้', bush({ k: 4, r: 0.62, w: 0.72, leaf: { cols: GREEN, size: 0.27, n: 105 } }), 2, { col: 'none', role: 'deco' }], bush_rose: ['พุ่มดอกไม้', bush({ k: 4, r: 0.58, w: 0.66, leaf: { cols: H('#1f3f1c', '#4b7a2c', '#8fae48'), size: 0.25, n: 110, bloom: hex3('#f0b4c4'), bloomK: 0.24 } }), 6, { col: 'none', role: 'deco' }], bush_dusk: ['พุ่มหม่น', bush({ k: 4, r: 0.6, w: 0.75, leaf: { cols: H('#1f3036', '#45605c', '#8a9d90'), size: 0.27, n: 95 } }), 9, { col: 'none', role: 'deco' }],
  fern: ['เฟิร์น', fern({ n: 11, L: 0.95, W: 0.3, cols: H('#25421c', '#7fa142') }), 4, { col: 'none', role: 'deco' }], mush_glow: ['เห็ดเรืองแสง', mush({ n: 5, cap: hex3('#2b8f9c'), stem: hex3('#8fa8a4') }), 12, { col: 'none', role: 'deco', sway: 0, glow: 0.5 }],
  wc_oak: ['ไม้ใหญ่สีน้ำ', water({ ...WIDE, leaf: { cols: WC } }), 31], wc_tall: ['ไม้สูงสีน้ำ', water({ ...OAK, len: [3.4, 1.9, 1], kids: [6, 2], leaf: { cols: H('#1b4534', '#40733a', '#76994a', '#9dba66') } }), 53],
  wc_gold: ['ไม้ทองสีน้ำ', water({ ...WIDE, kids: [6, 2], leaf: { cols: H('#7a3f28', '#bd7230', '#e0a545', '#f0c76a') } }), 71], wc_sakura: ['ซากุระสีน้ำ', water({ ...WIDE, kids: [6, 2], leaf: { cols: H('#8d4a72', '#cf7f9f', '#eeb0c0', '#fad6da'), size: 0.1 } }), 17],
  wc_bush: ['พุ่มไม้สีน้ำ', waterBush({ k: 5, r: 0.66, w: 0.8, leaf: { cols: WC, size: 0.085, n: 1500 } }), 2, { col: 'none', role: 'deco' }],
  campfire: ['กองไฟ', fire, 15, { group: 'prop', sway: 0, col: 'none', light: { c: '#ff9a3c', i: 20, r: 10 } }],
};
/** ปั้นหนึ่งแบบ ได้โมเดลเหมือนเดิมทุกครั้ง */
export function makeTree(k) { const [, f, seed] = TREES[k], B = new Buf(); f(B, rng(seed * 7919)); return B.model(); }
