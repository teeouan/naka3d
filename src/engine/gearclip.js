// ของประกอบท่า (ประตู ลัง ลิ้นชัก เครื่องมือ) ที่ขยับไปพร้อมตัวละคร: อัด/อ่านไบต์ และสร้างตาข่าย · ไม่แตะ WebGL
// หนึ่งคลิป = ของหลายชิ้น แต่ละชิ้นมีชิ้นส่วน (กล่องหรือทรงกลึง) กับเส้นทาง · พิกัดเป็นเมตรของโครงต้นทาง +x = ซ้ายของตัวละคร
import { keys, angOf, nlerp, lerpV } from './sportclip.js';
import { qRot, qNorm, cross, sub, norm } from './math.js';
const I16 = (v, k) => Math.round(Math.max(-32767, Math.min(32767, v * k))), U16 = (v, k) => Math.round(Math.max(0, Math.min(65535, v * k)));
class Out { constructor() { this.b = []; } u8(v) { this.b.push(v & 255); } u16(v) { this.b.push(v & 255, (v >> 8) & 255); } i16(v) { this.u16(v & 65535); } }
class In { constructor(u) { this.d = new DataView(u.buffer, u.byteOffset, u.byteLength); this.o = 0; } u8() { return this.d.getUint8(this.o++); } u16() { const v = this.d.getUint16(this.o, true); this.o += 2; return v; } i16() { const v = this.d.getInt16(this.o, true); this.o += 2; return v; } }
/** g = { props: [{ still, parts: [{ c, s, rgb, q?, f?, pr? }], p: เฟรม[3], q: เฟรม[4], s: เฟรม[3] | null }], touch: [[มือ 0=ซ้าย 1=ขวา, เฟรมเริ่ม, เฟรมจบ, ตำแหน่งข้อมือทุกเฟรมในช่วงนั้น]] } */
export function packGear(g) {
  const w = new Out(), prof = [], find = (p) => { const k = JSON.stringify(p); let i = prof.findIndex((x) => x[0] === k); if (i < 0) i = prof.push([k, p]) - 1; return i; }; for (const o of g.props) for (const a of o.parts) if (a.pr) a.pi = find(a.pr); if (prof.length > 255 || g.props.length > 255) throw new Error('ของประกอบเยอะเกินรูปแบบไฟล์');
  w.u8(prof.length); for (const [, p] of prof) { w.u8(p.length); for (const [y, r] of p) { w.i16(I16(y, 1e4)); w.u16(U16(r, 1e4)); } }
  w.u8(g.touch.length); for (const [h, a, b, V] of g.touch) { w.u8(h); w.u16(a); w.u16(b); const K = keys(V, (x, y) => Math.hypot(...x.map((v, i) => v - y[i])), lerpV, 0.006); w.u16(K.length); let l = 0; for (const i of K) { w.u8(i - l); l = i; V[i].forEach((x) => w.i16(I16(x, 1000))); } }
  w.u8(g.props.length); for (const o of g.props) {
    w.u8((o.still ? 1 : 0) | (o.s ? 2 : 0)); w.u16(o.parts.length);
    for (const a of o.parts) { w.u8((a.q ? 1 : 0) | (a.pr ? 2 : 0)); for (const v of a.c) w.i16(I16(v, 2000)); if (a.pr) { w.u8(a.pi); w.u8(a.f); } else for (const v of a.s) w.u16(U16(v, 1e4)); for (const v of a.rgb) w.u8(Math.round(Math.max(0, Math.min(1, v)) * 255)); if (a.q) for (const v of a.q) w.i16(I16(v, 32767)); }
    const T = [[o.p, keys(o.p, (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), lerpV, 0.003), (v) => v.forEach((x) => w.i16(I16(x, 1000)))], [o.q, keys(o.q, angOf, nlerp, 1), (v) => v.forEach((x) => w.i16(I16(x, 32767)))]]; if (o.s) T.push([o.s, keys(o.s, (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))), lerpV, 0.01), (v) => v.forEach((x) => w.u16(U16(x, 8192)))]);
    for (const [V, K, put] of T) { w.u16(K.length); let l = 0; for (const i of K) { w.u8(i - l); l = i; put(V[i]); } }
  }
  return Uint8Array.from(w.b);
}
export function readGear(u) {
  const r = new In(u), prof = Array.from({ length: r.u8() }, () => Array.from({ length: r.u8() }, () => [r.i16() / 1e4, r.u16() / 1e4])), T3 = (f) => [f(), f(), f()], tr = (get) => { const k = r.u16(), t = [], v = []; let l = 0; for (let i = 0; i < k; i++) { l += r.u8(); t.push(l); v.push(get()); } return { t, v }; }, touch = Array.from({ length: r.u8() }, () => [r.u8(), r.u16(), r.u16(), tr(() => T3(() => r.i16() / 1000))]);
  const props = Array.from({ length: r.u8() }, () => { const f = r.u8(), n = r.u16(), parts = Array.from({ length: n }, () => { const g = r.u8(), c = T3(() => r.i16() / 2000), a = g & 2 ? { c, pr: prof[r.u8()], f: r.u8() } : { c, s: T3(() => r.u16() / 1e4) }; a.rgb = T3(() => r.u8() / 255); if (g & 1) a.q = qNorm([...T3(() => r.i16() / 32767), r.i16() / 32767]); return a; }); return { still: !!(f & 1), parts, p: tr(() => T3(() => r.i16() / 1000)), q: tr(() => qNorm([...T3(() => r.i16() / 32767), r.i16() / 32767])), s: f & 2 ? tr(() => T3(() => r.u16() / 8192)) : null }; });
  return { props, touch };
}
/** ค่าของเส้นทาง ณ เฟรม f (ทศนิยมได้) */
export function trackAt(T, f, mix = lerpV) { const t = T.t, n = t.length; if (n < 2 || f <= t[0]) return T.v[0]; if (f >= t[n - 1]) return T.v[n - 1]; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t[m] <= f) a = m; else b = m; } return mix(T.v[a], T.v[b], (f - t[a]) / (t[b] - t[a])); }
export const gearAt = (o, f) => ({ p: trackAt(o.p, f), q: trackAt(o.q, f, nlerp), s: o.s ? trackAt(o.s, f) : [1, 1, 1] });
/** ระยะจากจุด v (พิกัดของชิ้น) ถึงผิวชิ้นส่วน 0 = อยู่ข้างใน */
export function partDist(a, v) { let d = sub(v, a.c); if (a.q) d = qRot([-a.q[0], -a.q[1], -a.q[2], a.q[3]], d); const h = a.pr ? (() => { const y = a.pr.map((x) => x[0]), R = Math.max(...a.pr.map((x) => x[1])), lo = Math.min(...y), hi = Math.max(...y); d = [d[0], d[1] - (lo + hi) / 2, d[2]]; return [R, (hi - lo) / 2, R]; })() : a.s.map((x) => x / 2); return Math.hypot(...d.map((x, i) => Math.max(0, Math.abs(x) - h[i]))); }
const lin = (v) => Math.pow(v, 2.2);
/** ตาข่ายของหนึ่งชิ้น: กล่องแข็งขอบ + ทรงกลึง ลงสีต่อจุด */
export function gearMesh(parts) {
  const pos = [], nrm = [], col = [], idx = [];
  for (const a of parts) {
    const C = a.rgb.map(lin), put = (p, n) => { const r = a.q ? (v) => qRot(a.q, v) : (v) => v, P = r(p), N = r(n); pos.push(P[0] + a.c[0], P[1] + a.c[1], P[2] + a.c[2]); nrm.push(...N); col.push(...C, 1); return pos.length / 3 - 1; };
    if (a.pr) { /* เส้นกลึงต้องไล่ทวนทิศเดียวกันเสมอ: ปริมาตรติดลบ = ไล่จากบนลงล่าง ให้กลับเส้น ผิวจึงหันออก ส่วนผนังด้านในของถ้วยยังหันเข้าแกน */ let vol = 0; for (let i = 1; i < a.pr.length; i++) { const [y0, r0] = a.pr[i - 1], [y1, r1] = a.pr[i]; vol += (y1 - y0) * (r0 * r0 + r0 * r1 + r1 * r1); } const pr = vol < 0 ? [...a.pr].reverse() : a.pr, k = a.f; for (let i = 1; i < pr.length; i++) { const [y0, r0] = pr[i - 1], [y1, r1] = pr[i], l = Math.hypot(y1 - y0, r0 - r1); if (l < 1e-6) continue; const b = pos.length / 3, ny = (r0 - r1) / l, nr = (y1 - y0) / l; for (let j = 0; j <= k; j++) { const t = j / k * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); put([r0 * c, y0, r0 * s], [nr * c, ny, nr * s]); put([r1 * c, y1, r1 * s], [nr * c, ny, nr * s]); } for (let j = 0; j < k; j++) { const q = b + j * 2; if (r0 > 1e-5) idx.push(q, q + 1, q + 2); if (r1 > 1e-5) idx.push(q + 2, q + 1, q + 3); } } continue; }
    const h = a.s.map((v) => Math.max(0.0004, v / 2)); for (let x = 0; x < 3; x++) for (const g of [-1, 1]) { const u = (x + 1) % 3, w = (x + 2) % 3, n = [0, 0, 0]; n[x] = g; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([A, B]) => { const p = [0, 0, 0]; p[x] = g * h[x]; p[u] = A * h[u]; p[w] = B * h[w]; return put(p, n); }); if (g > 0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  }
  // ลำดับจุดของสามเหลี่ยมต้องตรงกับทิศผิว ไม่งั้นการ์ดจอจะตัดทิ้งเป็นด้านหลัง
  const V = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]]; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]], n = norm(cross(sub(V(pos, b), V(pos, a)), sub(V(pos, c), V(pos, a)))), m = V(nrm, a); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { idx[i + 1] = c; idx[i + 2] = b; } }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), uv: new Float32Array(pos.length / 3 * 2), col: new Float32Array(col), idx: Uint32Array.from(idx) };
}
