// ปั้นโมเดลแบบดินน้ำมัน: รวมก้อนด้วยสูตรระยะ (SDF) ให้ขอบกลืนกัน แล้วหุ้มผิวเป็นสามเหลี่ยม (surface nets)
// ใช้ได้ทั้งในเบราว์เซอร์และ node · lump = { c: เลขสี, k: ความกลืน, add, cut, and, n: ความละเอียดด้านยาวสุด, w: ความบุบ }
import { qEuler, qConj, qRot } from './math.js';
const V = (a) => (typeof a === 'number' ? [a, a, a] : a), rotOf = (r) => (r ? qConj(qEuler(r)) : null);
const loc = (p, c, q) => { const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; return q ? qRot(q, d) : d; };
const prim = (f, c, R) => ({ f, a: c.map((v, i) => v - V(R)[i]), b: c.map((v, i) => v + V(R)[i]) });
export const sph = (c, r) => prim((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r, c, r);
export const ell = (c, r, rot) => { const q = rotOf(rot); return prim((p) => { const d = loc(p, c, q), x = d[0] / r[0], y = d[1] / r[1], z = d[2] / r[2], k = Math.hypot(x, y, z); return k < 1e-6 ? -Math.min(...r) : k * (k - 1) / Math.hypot(x / r[0], y / r[1], z / r[2]); }, c, rot ? Math.max(...r) : r); };
/** แท่งปลายมน รัศมีสองข้างต่างกันได้ */
export const cap = (a, b, r1, r2 = r1) => { const d = b.map((v, i) => v - a[i]), L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], R = Math.max(r1, r2); return { f: (p) => { const e = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = Math.max(0, Math.min(1, (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / L)); return Math.hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t) - (r1 + (r2 - r1) * t); }, a: a.map((v, i) => Math.min(v, b[i]) - R), b: a.map((v, i) => Math.max(v, b[i]) + R) }; };
export const box = (c, h, r = 0.04, rot) => { const q = rotOf(rot); return prim((p) => { const d = loc(p, c, q), x = Math.abs(d[0]) - h[0] + r, y = Math.abs(d[1]) - h[1] + r, z = Math.abs(d[2]) - h[2] + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; }, c, rot ? Math.hypot(...h) : h); };
/** ทรงกระบอกแกน y ครึ่งสูง h */
export const cyl = (c, R, h, r = 0.03, rot) => { const q = rotOf(rot); return prim((p) => { const d = loc(p, c, q), x = Math.hypot(d[0], d[2]) - R + r, y = Math.abs(d[1]) - h + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - r; }, c, rot ? Math.hypot(R, h) : [R, h, R]); };
/** ห่วงแกน y */
export const tor = (c, R, r, rot) => { const q = rotOf(rot); return prim((p) => { const d = loc(p, c, q); return Math.hypot(Math.hypot(d[0], d[2]) - R, d[1]) - r; }, c, rot ? R + r : [R + r, r, R + r]); };
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export function field(l) {
  const k = l.k ?? 0.05, w = l.w ?? 0.007, { add, cut, and } = l;
  return (p) => { let d = 1e9; for (const o of add) d = smin(d, o.f(p), k); if (cut) for (const o of cut) d = -smin(-d, o.f(p), 0.02); if (and) for (const o of and) d = Math.max(d, o.f(p)); return w ? d + w * (Math.sin(p[0] * 9.1 + p[1] * 4.3) + Math.sin(p[1] * 8.3 + p[2] * 5.7) + Math.sin(p[2] * 9.7 - p[0] * 3.9)) * 0.6 : d; };
}
/** หุ้มผิวก้อนเดียว คืน { pos, nrm, idx } · pad = ขอบเผื่อของตาข่าย ต้องมากขึ้นเมื่อ k ใหญ่ เพราะรอยหลอมพองเลยกรอบของชิ้นส่วน */
export function skin(l) {
  const f = field(l), pad = l.pad ?? 0.035, lo = [0, 1, 2].map((i) => Math.min(...l.add.map((o) => o.a[i])) - pad), hi = [0, 1, 2].map((i) => Math.max(...l.add.map((o) => o.b[i])) + pad);
  if (l.and) for (let i = 0; i < 3; i++) { lo[i] = Math.max(lo[i], Math.max(...l.and.map((o) => o.a[i])) - pad); hi[i] = Math.min(hi[i], Math.min(...l.and.map((o) => o.b[i])) + pad); }
  const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / (l.n || 15), N = [0, 1, 2].map((i) => Math.max(3, Math.ceil((hi[i] - lo[i]) / s) + 2)), [X, Y, Z] = N, g = new Float32Array(X * Y * Z), at = (x, y, z) => x + X * (y + Y * z);
  for (let i = 0; i < 3; i++) lo[i] -= (N[i] - 1) * s / 2 - (hi[i] - lo[i]) / 2;
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) g[at(x, y, z)] = f([lo[0] + x * s, lo[1] + y * s, lo[2] + z * s]);
  const pos = [], nrm = [], idx = [], id = new Int32Array(X * Y * Z).fill(-1), e = 0.004;
  for (let z = 0; z + 1 < Z; z++) for (let y = 0; y + 1 < Y; y++) for (let x = 0; x + 1 < X; x++) {
    let n = 0, a = 0, b = 0, c = 0; const v = (i) => g[at(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))];
    for (let i = 0; i < 8; i++) for (const k of [1, 2, 4]) if (!(i & k)) { const p = v(i), q = v(i | k); if (p < 0 !== q < 0) { const t = p / (p - q); a += (i & 1) + (k === 1 ? t : 0); b += ((i >> 1) & 1) + (k === 2 ? t : 0); c += (i >> 2) + (k === 4 ? t : 0); n++; } }
    if (!n) continue; const p = [lo[0] + (x + a / n) * s, lo[1] + (y + b / n) * s, lo[2] + (z + c / n) * s]; let G;
    for (let r = 0; r < 3; r++) { const d = f(p); G = [f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]; const L = Math.hypot(...G) || 1; G = G.map((q) => q / L); if (r < 2) for (let i = 0; i < 3; i++) p[i] -= G[i] * Math.max(-s * 0.5, Math.min(s * 0.5, d)); }
    id[at(x, y, z)] = pos.length / 3; pos.push(...p); nrm.push(...G);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let z = 1; z + 1 < Z; z++) for (let y = 1; y + 1 < Y; y++) for (let x = 1; x + 1 < X; x++) {
    const o = g[at(x, y, z)] < 0;
    if (o !== g[at(x + 1, y, z)] < 0) quad(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y, z)], id[at(x, y - 1, z)], !o);
    if (o !== g[at(x, y + 1, z)] < 0) quad(id[at(x - 1, y, z - 1)], id[at(x - 1, y, z)], id[at(x, y, z)], id[at(x, y, z - 1)], !o);
    if (o !== g[at(x, y, z + 1)] < 0) quad(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x, y, z)], id[at(x - 1, y, z)], !o);
  }
  return { pos, nrm, idx };
}
/** กล่องมุมมนแผ่นใหญ่ (ผนัง พื้น) ใช้สามเหลี่ยมน้อย · c = กลาง h = ครึ่งขนาด */
export function slab(c, h, r = 0.08, m = 3) {
  const pos = [], nrm = [], idx = [], G = h.map((v) => [...Array(m + 1).keys()].map((i) => -v + r * i / m).concat([...Array(m + 1).keys()].map((i) => v - r + r * i / m)));
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, A = G[u], B = G[v], b0 = pos.length / 3; for (const b of B) for (const a of A) { const P = [0, 0, 0]; P[ax] = sg * h[ax]; P[u] = a; P[v] = b; const q = P.map((t, i) => Math.max(-h[i] + r, Math.min(h[i] - r, t))), d = P.map((t, i) => t - q[i]), L = Math.hypot(...d) || 1; for (let i = 0; i < 3; i++) { pos.push(c[i] + q[i] + d[i] / L * r); nrm.push(d[i] / L); } } const n = A.length; for (let j = 0; j + 1 < B.length; j++) for (let i = 0; i + 1 < n; i++) { const o = b0 + j * n + i; if (sg > 0) idx.push(o, o + 1, o + n + 1, o, o + n + 1, o + n); else idx.push(o, o + n + 1, o + 1, o, o + n, o + n + 1); } }
  return { pos, nrm, idx };
}
/** กลึงรอบแกน y จากเส้น [[รัศมี, สูง], ...] จากล่างขึ้นบน ขอบเนียนกว่าหุ้มผิวเมื่อชิ้นใหญ่ */
export function lathe(pr, seg = 64) {
  const pos = [], nrm = [], idx = []; for (let i = 0; i + 1 < pr.length; i++) { const [r0, y0] = pr[i], [r1, y1] = pr[i + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l, o = pos.length / 3; for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(c * r0, y0, s * r0, c * r1, y1, s * r1); nrm.push(c * nr, ny, s * nr, c * nr, ny, s * nr); } for (let k = 0; k < seg; k++) { const a = o + k * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } } return { pos, nrm, idx };
}
/** รวมทุกก้อนเป็นโมเดลเดียว: เลขสีต่อจุด แล้วค่อยลงสีตอนโหลด */
export function sculpt(lumps) {
  const pos = [], nrm = [], ci = [], idx = [];
  for (const l of lumps) { const m = l.slab ? slab(...l.slab) : l.lathe ? lathe(...l.lathe) : skin(l), o = pos.length / 3; for (const v of m.pos) pos.push(v); for (const v of m.nrm) nrm.push(v); for (let i = 0; i < m.pos.length / 3; i++) ci.push(l.c || 0); for (const i of m.idx) idx.push(i + o); }
  return { pos, nrm, ci, idx };
}
/** หากลุ่มทรงกลมแทนรูปทรงสำหรับฟิสิกส์: เลือกลูกที่คลุมผิวได้มากสุดทีละลูก */
export function balls(lumps, max = 9, tol = 0.05) {
  const F = lumps.filter((l) => !l.slab && !l.skip).map((l) => field({ ...l, w: 0, cut: null })), f = (p) => { let d = 1e9; for (const g of F) d = Math.min(d, g(p)); return d; }, m = sculpt(lumps.filter((l) => !l.skip).map((l) => ({ ...l, cut: null }))), S = [];
  for (let i = 0; i < m.pos.length; i += 3) { const p = [m.pos[i], m.pos[i + 1], m.pos[i + 2]]; if (f(p) > -0.02) S.push(p); }
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of S) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); }
  const C = [], st = 0.045; for (let x = lo[0]; x <= hi[0]; x += st) for (let y = lo[1]; y <= hi[1]; y += st) for (let z = lo[2]; z <= hi[2]; z += st) { const d = -f([x, y, z]); if (d > 0.05) C.push([x, y, z, d + 0.012]); }
  const cov = new Uint8Array(S.length), out = [], total = S.length; let left = total;
  while (out.length < max && left > total * 0.04) { let bs = 0, bc = null; for (const c of C) { let n = 0; for (let i = 0; i < total; i++) if (!cov[i] && Math.abs(Math.hypot(S[i][0] - c[0], S[i][1] - c[1], S[i][2] - c[2]) - c[3]) < tol) n++; const sc = n * (1 + c[3] * 0.4); if (sc > bs) { bs = sc; bc = c; } } if (!bc || bs < 3) break; out.push(bc.map((v) => +v.toFixed(3))); for (let i = 0; i < total; i++) if (!cov[i] && Math.abs(Math.hypot(S[i][0] - bc[0], S[i][1] - bc[1], S[i][2] - bc[2]) - bc[3]) < tol) { cov[i] = 1; left--; } }
  return { s: out, cover: 1 - left / total };
}
