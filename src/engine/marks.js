// เอฟเฟกต์แผ่น: วงเตือน ทางพุ่ง คลื่น ลำแสง เส้นกระสุน รวมในบัฟเฟอร์เดียว วาดครั้งเดียวต่อเฟรมไม่ว่ามีกี่ชิ้น
// ส่งให้ตัวเรนเดอร์ทาง scene.trail · ค่าทึบ 0–1 = แบบแสง, 2–3 = แบบสี, แดงติดลบ = รอยดำ
import { add, sub, mul, mad, cross, norm, dist } from './math.js';
const CAP = 30000, SEG = 30, RIM = Array.from({ length: SEG + 1 }, (_, i) => [Math.cos(i / SEG * Math.PI * 2), Math.sin(i / SEG * Math.PI * 2)]);
export class Marks {
  /** height(x, z, y) = ความสูงพื้นใกล้ระดับ y */
  constructor(height) { this.height = height; this.data = new Float32Array(CAP * 7); this.n = 0; this.l = []; }
  clear() { this.l.length = 0; this.n = 0; }
  put(k, t, o) { this.l.push({ k, t, l: t, ...o }); if (this.l.length > 160) this.l.shift(); }
  /** วงเตือนก่อนโดน */ mark(p, r, t, c) { this.put('mark', t, { p: [...p], r, c }); }
  /** ทางพุ่ง */ lane(p, d, L, r, t, c) { this.put('lane', t, { p: [...p], d, L, r, c }); }
  /** คลื่นแผ่บนพื้น */ ring(p, r, t, c) { this.put('ring', t, { p: [...p], r, c }); }
  /** แอ่งที่ค้างบนพื้น */ pool(p, r, t, c) { this.put('pool', t, { p: [...p], r, c }); }
  /** รอยไหม้ */ scorch(p, r, t = 9) { this.put('scorch', t, { p: [...p], r }); }
  /** รอยร้าวจาก shatter.cracks */ crack(p, l, t = 14) { this.put('crack', t, { p: [...p], c: l }); }
  /** ลำแสงสองจุด */ bolt(a, b, w, t, c) { this.put('bolt', t, { p: [...a], b: [...b], w, c }); }
  /** กระสุนวิ่ง */ tracer(a, b, c = [6, 4, 1.6]) { const L = dist(a, b); if (L > 1.5) this.put('shot', 0.5, { p: [...a], d: norm(sub(b, a)), L, c }); }
  v(p, y, c, a) { const o = this.n++ * 7, D = this.data; D[o] = p[0]; D[o + 1] = p[1] + y; D[o + 2] = p[2]; D[o + 3] = c[0]; D[o + 4] = c[1]; D[o + 5] = c[2]; D[o + 6] = a; }
  quad(a, b, c, d, C, ab, cd, y = 0) { if (this.n > CAP - 6) return; this.v(a, y, C, ab); this.v(b, y, C, ab); this.v(c, y, C, cd); this.v(c, y, C, cd); this.v(b, y, C, ab); this.v(d, y, C, cd); }
  at(p, x, z) { return [p[0] + x, this.height(p[0] + x, p[2] + z, p[1]), p[2] + z]; }
  /** วงแหวนแนบพื้นจากรัศมี r0 ถึง r1 ความทึบ a0 ถึง a1 */
  band(p, r0, r1, C, a0, a1, y = 0.07) {
    let a = this.at(p, r0, 0), b = this.at(p, r1, 0);
    for (let i = 1; i <= SEG; i++) { const [x, z] = RIM[i], c = this.at(p, x * r0, z * r0), d = this.at(p, x * r1, z * r1); if (this.n > CAP - 6) return; this.v(a, y, C, a0); this.v(b, y, C, a1); this.v(c, y, C, a0); this.v(c, y, C, a0); this.v(b, y, C, a1); this.v(d, y, C, a1); a = c; b = d; }
  }
  strip(A, B, eye, w, C, a, b) { const s = mul(norm(cross(sub(B, A), sub(A, eye))), w); this.quad(add(A, s), sub(A, s), add(B, s), sub(B, s), C, a, b); }
  update(dt, eye) {
    this.n = 0; for (const q of this.l) q.t -= dt; this.l = this.l.filter((q) => q.t > 0 && !q.end);
    for (const q of this.l) {
      const f = 1 - q.t / q.l, c = q.c;
      if (q.k === 'mark') { const a = (0.45 + 0.55 * f) * (0.8 + 0.2 * Math.sin(f * 40)), C = c.map((v) => v * 0.9); this.band(q.p, 0, q.r * f, C, 2 + 0.34 * a, 2 + 0.34 * a); this.band(q.p, 0, q.r, C, 2 + 0.14 * a, 2 + 0.2 * a); this.band(q.p, q.r * 0.93, q.r, c.map((v) => v * 1.6), 2 + a, 2 + a, 0.09); }
      else if (q.k === 'lane') {
        const a = (0.4 + 0.6 * f) * (0.8 + 0.2 * Math.sin(f * 40)), at = (u, e) => this.at(q.p, q.d[0] * u + q.d[2] * q.r * e, q.d[2] * u - q.d[0] * q.r * e), E = c.map((v) => v * 1.6);
        for (let i = 0; i < 12; i++) { const u = i / 12 * q.L, w = (i + 1) / 12 * q.L, lit = i / 12 < f ? 0.6 : 0.28; this.quad(at(u, -1), at(u, 1), at(w, -1), at(w, 1), c, 2 + lit * a, 2 + lit * a, 0.07); for (const e of [-1, 1]) this.quad(at(u, e), at(u, e * 0.93), at(w, e), at(w, e * 0.93), E, 2 + a, 2 + a, 0.09); }
      } else if (q.k === 'ring') { const r = q.r * (0.15 + 0.85 * (1 - (1 - f) ** 2)), a = 1 - f * f, C = c.map((v) => v * 2.2); this.band(q.p, r * 0.8, r, C, 0, a, 0.2); this.band(q.p, r, r * 1.04, C, a, 0, 0.2); }
      else if (q.k === 'pool') { const a = Math.min(1, q.t) * (0.85 + 0.15 * Math.sin(q.t * 9)), r = q.r * Math.min(1, (q.l - q.t) * 5 + 0.3); this.band(q.p, 0, r * 0.8, c, 2 + 0.6 * a, 2 + 0.75 * a, 0.05); this.band(q.p, r * 0.8, r, c.map((v) => v * 2), 2 + 0.75 * a, 2, 0.05); }
      else if (q.k === 'scorch') { const a = Math.min(1, q.t / 2.5); this.band(q.p, 0, q.r * 0.5, [-1, 0, 0], 0.75 * a, 0.55 * a, 0.04); this.band(q.p, q.r * 0.5, q.r, [-1, 0, 0], 0.55 * a, 0, 0.04); }
      else if (q.k === 'crack') { const a = Math.min(1, q.t / 2) * 0.9, g = Math.min(1, (q.l - q.t) * 6); for (const s of q.c) { if (s.d > g) continue; let A = null; for (let i = 0; i < s.p.length; i++) { const e = s.p[i], b = s.p[Math.min(i + 1, s.p.length - 1)], z = s.p[Math.max(i - 1, 0)], dx = b[0] - z[0], dz = b[1] - z[1], l = Math.hypot(dx, dz) || 1, w = s.w[i], B = [[e[0] + dz / l * w, e[1] - dx / l * w], [e[0] - dz / l * w, e[1] + dx / l * w]].map(([x, z]) => [x, this.height(x, z, q.p[1]), z]); if (A) this.quad(A[0], A[1], B[0], B[1], [-1, 0, 0], a, a, 0.05); A = B; } } }
      else if (q.k === 'bolt') { const a = 1 - f * f, w = Math.max(q.w, dist(q.p, eye) * 0.0014); this.strip(q.p, q.b, eye, w * 2.6, c, 0.4 * a, 0.4 * a); this.strip(q.p, q.b, eye, w * 0.8, [3, 4.5, 5], a, a); }
      else { const g = q.l - q.t, h = Math.min(q.L, g * 240 + 4), s = Math.max(0, h - 11), A = mad(q.p, q.d, s), B = mad(q.p, q.d, h); if (h > s + 0.1) this.strip(A, B, eye, Math.max(0.016, dist(B, eye) * 0.002), c, 0, 0.95); q.end = s >= q.L - 0.2; }
    }
  }
}
