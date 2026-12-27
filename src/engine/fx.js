// อนุภาคและรอยดาบ
const MAX = 1400;
export class Particles {
  constructor() { this.l = []; this.data = new Float32Array(MAX * 10); this.n = 0; }
  add(o) { if (this.l.length >= MAX) this.l.shift(); this.l.push({ v: [0, 0, 0], g: 0, drag: 1, life: 1, t: 0, s0: 0.1, s1: 0, c: [1, 1, 1], a: 0, kind: 0, r: Math.random() * 6, vr: 0, ...o }); }
  burst(p, n, o) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, y = Math.random() * 2 - 1, k = Math.sqrt(1 - y * y), s = (o.sp || 3) * (0.35 + Math.random() * 0.65); this.add({ ...o, p: [p[0], p[1], p[2]], v: [Math.cos(a) * k * s, (y * 0.5 + (o.up ?? 0.5)) * s, Math.sin(a) * k * s], life: (o.life || 0.6) * (0.6 + Math.random() * 0.6) }); } }
  update(dt, cam) {
    const D = this.data; let n = 0; this.l = this.l.filter((q) => (q.t += dt) < q.life); for (const q of this.l) { const k = Math.exp(-q.drag * dt); q.v[0] *= k; q.v[2] *= k; q.v[1] = q.v[1] * k - q.g * dt; for (let c = 0; c < 3; c++) q.p[c] += q.v[c] * dt; q.r += q.vr * dt; q.d = (q.p[0] - cam[0]) ** 2 + (q.p[1] - cam[1]) ** 2 + (q.p[2] - cam[2]) ** 2; }
    this.l.sort((a, b) => b.d - a.d); for (const q of this.l) { const f = q.t / q.life, o = n * 10, al = Math.min(1, f * 8) * (1 - f * f), m = q.kind === 4 ? 1 : al * (q.a || 1); D[o] = q.p[0]; D[o + 1] = q.p[1]; D[o + 2] = q.p[2]; D[o + 3] = q.s0 + (q.s1 - q.s0) * f; D[o + 4] = q.c[0] * m; D[o + 5] = q.c[1] * m; D[o + 6] = q.c[2] * m; D[o + 7] = q.a * al; D[o + 8] = q.r; D[o + 9] = q.kind; n++; } this.n = n;
  }
}
export class Trail {
  constructor(n = 16) { this.max = n; this.h = []; this.data = new Float32Array(n * 6 * 7); this.n = 0; }
  push(a, b) { this.h.unshift({ a, b, t: 0 }); if (this.h.length > this.max) this.h.pop(); }
  update(dt, c = [2.2, 1.9, 1.3]) { this.h.forEach((x) => { x.t += dt; }); this.h = this.h.filter((x) => x.t < 0.15); let o = 0; const D = this.data, put = (p, k) => { D[o++] = p[0]; D[o++] = p[1]; D[o++] = p[2]; D[o++] = c[0]; D[o++] = c[1]; D[o++] = c[2]; D[o++] = k; }; for (let i = 0; i + 1 < this.h.length; i++) { const A = this.h[i], B = this.h[i + 1], ka = (1 - A.t / 0.15) ** 2 * 0.75, kb = (1 - B.t / 0.15) ** 2 * 0.75; put(A.a, 0); put(A.b, ka); put(B.b, kb); put(A.a, 0); put(B.b, kb); put(B.a, 0); } this.n = o / 7; }
}
/** เมฆและควันนุ่มที่ค้างอยู่ในฉาก · ใช้แทน Particles ใน scene.parts แล้วเรียก build ทุกเฟรม (รวมอนุภาคเดิมให้ด้วย) */
export class Puffs {
  constructor(max = 1600) { this.max = max; this.data = new Float32Array(max * 10); this.n = 0; this.l = []; }
  /** b = {p, s: รัศมี, c: สี, a: ความทึบ, r: มุมหมุน, near: [เริ่มเห็น, เห็นเต็ม] ระยะจากกล้อง กันก้อนบังจอ} */
  add(b) { this.l.push({ c: [1, 1, 1], a: 0.9, r: 0, ...b }); }
  /** เมฆหนึ่งก้อน กว้างราว 3k เมตร */
  cloud(p, k, rand = Math.random, n = 13) { const t = rand() * 6.283; for (let i = 0; i < n; i++) { const f = i / (n - 1) * 2 - 1, y = rand(), w = (1 - f * f) * 0.6 + 0.4, x = f * k * 1.45, z = (rand() - 0.5) * k * 1.1, v = 0.86 + 0.18 * y; this.add({ p: [p[0] + Math.cos(t) * x - Math.sin(t) * z, p[1] + (y - 0.25) * k * 0.62 * w, p[2] + Math.sin(t) * x + Math.cos(t) * z], s: k * (0.42 + 0.36 * rand()) * w, c: [v, v, v], r: rand() * 6 }); } }
  build(cam, parts, far = 2600) {
    const c = cam.p, f = cam.dir, D = this.data, v = []; for (const b of this.l) { const x = b.p[0] - c[0], y = b.p[1] - c[1], z = b.p[2] - c[2]; if (x * f[0] + y * f[1] + z * f[2] < -b.s) continue; b.d = Math.hypot(x, y, z); if (b.d < far) v.push(b); }
    v.sort((a, b) => b.d - a.d); const k = Math.min(parts?.n || 0, this.max >> 1), room = this.max - k; let n = 0; for (const b of v.length > room ? v.slice(v.length - room) : v) { const [n0, n1] = b.near || [b.s * 0.3, b.s * 1.5], t = Math.min(1, Math.max(0, (b.d - n0) / (n1 - n0))), a = b.a * t * t * (3 - 2 * t); if (a < 0.01) continue; const o = n++ * 10; D[o] = b.p[0]; D[o + 1] = b.p[1]; D[o + 2] = b.p[2]; D[o + 3] = b.s; D[o + 4] = b.c[0]; D[o + 5] = b.c[1]; D[o + 6] = b.c[2]; D[o + 7] = a; D[o + 8] = b.r; D[o + 9] = 4; }
    if (k) D.set(parts.data.subarray((parts.n - k) * 10, parts.n * 10), n * 10); this.n = n + k; return this;
  }
}
