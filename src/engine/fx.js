// อนุภาคและรอยดาบ
const MAX = 1400;
export class Particles {
  constructor() { this.l = []; this.data = new Float32Array(MAX * 10); this.n = 0; }
  add(o) { if (this.l.length >= MAX) this.l.shift(); this.l.push({ v: [0, 0, 0], g: 0, drag: 1, life: 1, t: 0, s0: 0.1, s1: 0, c: [1, 1, 1], a: 0, kind: 0, r: Math.random() * 6, vr: 0, ...o }); }
  burst(p, n, o) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, y = Math.random() * 2 - 1, k = Math.sqrt(1 - y * y), s = (o.sp || 3) * (0.35 + Math.random() * 0.65); this.add({ ...o, p: [p[0], p[1], p[2]], v: [Math.cos(a) * k * s, (y * 0.5 + (o.up ?? 0.5)) * s, Math.sin(a) * k * s], life: (o.life || 0.6) * (0.6 + Math.random() * 0.6) }); } }
  update(dt, cam) {
    const D = this.data; let n = 0; this.l = this.l.filter((q) => (q.t += dt) < q.life); for (const q of this.l) { const k = Math.exp(-q.drag * dt); q.v[0] *= k; q.v[2] *= k; q.v[1] = q.v[1] * k - q.g * dt; for (let c = 0; c < 3; c++) q.p[c] += q.v[c] * dt; q.r += q.vr * dt; q.d = (q.p[0] - cam[0]) ** 2 + (q.p[1] - cam[1]) ** 2 + (q.p[2] - cam[2]) ** 2; }
    this.l.sort((a, b) => b.d - a.d); for (const q of this.l) { const f = q.t / q.life, o = n * 10, al = Math.min(1, f * 8) * (1 - f * f); D[o] = q.p[0]; D[o + 1] = q.p[1]; D[o + 2] = q.p[2]; D[o + 3] = q.s0 + (q.s1 - q.s0) * f; D[o + 4] = q.c[0] * al * (q.a || 1); D[o + 5] = q.c[1] * al * (q.a || 1); D[o + 6] = q.c[2] * al * (q.a || 1); D[o + 7] = q.a * al; D[o + 8] = q.r; D[o + 9] = q.kind; n++; } this.n = n;
  }
}
export class Trail {
  constructor(n = 16) { this.max = n; this.h = []; this.data = new Float32Array(n * 6 * 7); this.n = 0; }
  push(a, b) { this.h.unshift({ a, b, t: 0 }); if (this.h.length > this.max) this.h.pop(); }
  update(dt, c = [2.2, 1.9, 1.3]) { this.h.forEach((x) => { x.t += dt; }); this.h = this.h.filter((x) => x.t < 0.15); let o = 0; const D = this.data, put = (p, k) => { D[o++] = p[0]; D[o++] = p[1]; D[o++] = p[2]; D[o++] = c[0]; D[o++] = c[1]; D[o++] = c[2]; D[o++] = k; }; for (let i = 0; i + 1 < this.h.length; i++) { const A = this.h[i], B = this.h[i + 1], ka = (1 - A.t / 0.15) ** 2 * 0.75, kb = (1 - B.t / 0.15) ** 2 * 0.75; put(A.a, 0); put(A.b, ka); put(B.b, kb); put(A.a, 0); put(B.b, kb); put(B.a, 0); } this.n = o / 7; }
}
