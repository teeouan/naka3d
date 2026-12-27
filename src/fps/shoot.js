// ของที่ใช้ตอนยิง: เส้นกระสุน การตัดเส้นยิงกับแขนขา และรอยกระสุน · ไม่แตะ WebGL
import { add, sub, mul, mad, norm, dot, cross, len, dist, clamp } from '../engine/math.js';

const UP = [0, 1, 0];

/** เส้นยิง (o, d) โดนท่อน a-b รัศมี r ไหม คืนระยะ หรือ null */
export function rayLimb(o, d, a, b, r) {
  const u = sub(b, a), w = sub(a, o), uu = dot(u, u) || 1e-6, ud = dot(u, d), wd = dot(w, d), wu = dot(w, u), k = uu - ud * ud;
  const s = clamp(k > 1e-6 ? (ud * wd - wu) / k : 0), q = mad(a, u, s), t = dot(sub(q, o), d);
  if (t < 0) return null;
  const l = len(sub(mad(o, d, t), q));
  return l < r ? Math.max(0, t - Math.sqrt(r * r - l * l)) : null;
}

/** เมทริกซ์ของรอยกระสุนที่แนบผิว */
export function decal(p, n, k) {
  const x = norm(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : UP, n)), y = cross(n, x);
  return new Float32Array([...mul(x, k), 0, ...mul(y, k), 0, ...n, 0, ...mad(p, n, 0.004), 1]);
}

/** เส้นกระสุนที่วาดเป็นแถบบางหันหากล้อง (รูปแบบข้อมูลเดียวกับ Trail) */
export class Tracers {
  constructor() { this.l = []; this.data = new Float32Array(96 * 6 * 7); this.n = 0; }
  add(a, b, c = [3, 2.2, 1]) {
    const L = dist(a, b);
    if (L < 2.5) return;
    if (this.l.length > 90) this.l.shift();
    this.l.push({ a: [...a], d: norm(sub(b, a)), L, t: 0, c });
  }
  update(dt, eye) {
    const D = this.data; let o = 0;
    this.l = this.l.filter((q) => (q.t += dt) * 260 < q.L + 9);
    for (const q of this.l) {
      const h = Math.min(q.L, q.t * 260), s = Math.max(0, h - 9);
      if (h - s < 0.1) continue;
      const A = mad(q.a, q.d, s), B = mad(q.a, q.d, h), w = norm(cross(q.d, sub(A, eye))), wide = (p) => { const r = dist(p, eye); return Math.min(0.011 + 0.0006 * r, r * 0.0022); }, ka = wide(A), kb = wide(B);
      const v = (p, m, al) => { const e = add(p, mul(w, (p === A ? ka : kb) * m)); D.set([...e, ...q.c, al], o); o += 7; };
      v(A, 1, 0); v(A, -1, 0); v(B, 1, 0.9); v(B, 1, 0.9); v(A, -1, 0); v(B, -1, 0.9);
    }
    this.n = o / 7;
  }
}
