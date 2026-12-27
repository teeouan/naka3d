// ตารางเดินของบอท: แผ่จากจุดเกิดไปทั่วแผนที่ด้วยฟิสิกส์จริง แล้วหาทางแบบ A* · ใช้ได้กับทุกฉากที่ปั้นใน editor
import { rng, vnoise } from '../engine/math.js';
const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], UP = 0.56, DROP = 2.6;
export class Grid {
  constructor(phys, seeds, { cell = 0.6, max = 60000 } = {}) {
    this.P = phys; this.c = cell; this.at = new Map(); this.x = []; this.y = []; this.z = []; this.i = []; this.k = []; const Q = [], bad = new Set();
    const put = (i, k, y) => { const key = i * 8192 + k; if (this.at.has(key)) return; const bk = key + ':' + Math.round(y * 2); if (bad.has(bk)) return; const X = i * cell, Z = k * cell, h = phys.ray([X, y + 1.2, Z], [0, -1, 0], 1.2 + DROP); if (!h || h.n[1] < 0.7) { bad.add(bk); return; } const fy = y + 1.2 - h.t; if (fy - y > UP || fy < 0.1 || phys.sphere([X, fy + 0.92, Z], 0.35) || phys.sphere([X, fy + 1.42, Z], 0.33)) { bad.add(bk); return; } const n = this.x.length; this.at.set(key, n); this.x.push(X); this.y.push(fy); this.z.push(Z); this.i.push(i); this.k.push(k); Q.push(n); };
    for (const s of seeds) { const a = Math.round(s[0] / cell), b = Math.round(s[2] / cell); for (let r = 0; r < 3; r++) for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) put(a + i, b + k, s[1]); }
    for (let h = 0; h < Q.length && this.x.length < max; h++) { const n = Q[h]; for (let d = 0; d < 4; d++) put(this.i[n] + DIR[d][0], this.k[n] + DIR[d][1], this.y[n]); }
    const N = (this.n = this.x.length); this.x = Float32Array.from(this.x); this.y = Float32Array.from(this.y); this.z = Float32Array.from(this.z); this.nb = new Int32Array(N * 8).fill(-1); this.w = new Float32Array(N);
    const near = (n, d) => { const m = this.at.get((this.i[n] + DIR[d][0]) * 8192 + this.k[n] + DIR[d][1]); if (m === undefined) return -1; const dy = this.y[m] - this.y[n]; return dy > UP || dy < -DROP ? -1 : m; };
    for (let n = 0; n < N; n++) { for (let d = 0; d < 8; d++) { let m = near(n, d); if (m >= 0 && d > 3) { const a = near(n, d < 6 ? 0 : 1), b = near(n, d % 2 ? 3 : 2); if (a < 0 || b < 0 || Math.abs(this.y[m] - this.y[n]) > UP) m = -1; } this.nb[n * 8 + d] = m; if (m < 0) this.w[n] += d < 4 ? 0.35 : 0.12; } }
    this.g = new Float32Array(N); this.f = new Float32Array(N); this.from = new Int32Array(N); this.seen = new Int32Array(N); this.run = 0; this.r = rng(N + 7);
  }
  /** จุดเดินได้ที่ใกล้ที่สุด */
  near(p, R = 5) { const a = Math.round(p[0] / this.c), b = Math.round(p[2] / this.c); let best = -1, bd = 1e9; for (let r = 0; r <= R; r++) { for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) { if (Math.max(Math.abs(i), Math.abs(k)) !== r) continue; const m = this.at.get((a + i) * 8192 + b + k); if (m === undefined) continue; const d = Math.hypot(this.x[m] - p[0], this.z[m] - p[2]) + Math.abs(this.y[m] - (p[1] ?? this.y[m])) * 0.7; if (d < bd) { bd = d; best = m; } } if (best >= 0 && r > 0) break; } return best; }
  p(n) { return [this.x[n], this.y[n], this.z[n]]; }
  any() { return this.p(Math.floor(this.r() * this.n)); }
  /** เดินตรงจาก a ไป b ได้ไหม (ไม่ตกขอบ ไม่ชนกำแพง) */
  line(a, b) { const d = Math.hypot(b[0] - a[0], b[2] - a[2]), s = Math.ceil(d / 0.3); let y = a[1]; for (let i = 0; i <= s; i++) { const t = s ? i / s : 0, m = this.at.get(Math.round((a[0] + (b[0] - a[0]) * t) / this.c) * 8192 + Math.round((a[2] + (b[2] - a[2]) * t) / this.c)); if (m === undefined || Math.abs(this.y[m] - y) > UP || this.w[m] > 1.2) return false; y = this.y[m]; } return true; }
  /** เส้นทาง · seed ทำให้แต่ละคนเลือกทางไม่เหมือนกัน */
  path(a, b, seed = 0) {
    const s = this.near(a), e = this.near(b); if (s < 0 || e < 0) return null; if (s === e) return [this.p(e)]; const { g, f, from, seen, nb } = this, run = ++this.run, H = [s], pop = () => { const t = H[0], l = H.pop(); if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && f[H[c + 1]] < f[H[c]]) c++; if (f[H[c]] >= f[l]) break; H[i] = H[c]; i = c; } H[i] = l; } return t; }, push = (n) => { let i = H.length; H.push(n); while (i) { const p = (i - 1) >> 1; if (f[H[p]] <= f[n]) break; H[i] = H[p]; i = p; } H[i] = n; }, est = (n) => Math.hypot(this.x[n] - this.x[e], this.z[n] - this.z[e]);
    seen[s] = run; g[s] = 0; f[s] = est(s); from[s] = -1; let ok = false; for (let it = 0; H.length && it < 200000; it++) { const n = pop(); if (n === e) { ok = true; break; } for (let d = 0; d < 8; d++) { const m = nb[n * 8 + d]; if (m < 0) continue; const c = g[n] + this.c * (d > 3 ? 1.414 : 1) * (1 + this.w[m] * 0.6 + (seed ? 0.9 * vnoise(this.x[m] / 9 + seed * 13, this.z[m] / 9 + seed * 7) : 0)); if (seen[m] !== run || c < g[m] - 1e-4) { seen[m] = run; g[m] = c; f[m] = c + est(m); from[m] = n; push(m); } } }
    if (!ok) return null; const l = []; for (let n = e; n >= 0; n = from[n]) l.push(this.p(n)); l.reverse(); const o = [l[0]]; let i = 0; while (i < l.length - 1) { let j = Math.min(l.length - 1, i + 24); while (j > i + 1 && !this.line(l[i], l[j])) j--; o.push(l[j]); i = j; } return o;
  }
}
