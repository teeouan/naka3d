// เส้นทางแรลลี่จากเลขสุ่ม: แนวถนน ความสูง โค้ง เนินกระโดด สะพาน แอ่งน้ำ และป้ายบอกทาง · ไม่แตะจอ
import { rng, fbm, smooth, lerp, clamp, wrapAngle } from '../engine/math.js';
import { Terrain } from '../engine/terrain.js';
export const SIZE = 640, RES = 401, DS = 2, HALF = 3.3, BR = 7;
const BY = 5.2, hill = (x, z, o) => 4 + fbm(x * 0.0085 + o, z * 0.0085 + o * 0.7, 4) * 24;
/** ระดับโค้ง 1 = หักศอก … 6 = เกือบตรง จากรัศมีเป็นเมตร */
export const grade = (R) => (R < 18 ? 1 : R < 27 ? 2 : R < 39 ? 3 : R < 54 ? 4 : R < 74 ? 5 : 6);
const box = (a, w) => a.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - w); j <= Math.min(a.length - 1, i + w); j++) { s += a[j]; n++; } return s / n; });

export class Track {
  constructor(seed = 8) {
    this.seed = seed; const r = rng(seed * 7919 + 13), o = (seed % 97) * 1.7 + 5, C = [], rows = 5, gap = 104;
    // แถวสลับทิศ ห่างกันพอที่ส่ายสุดแล้วยังไม่ชนกัน
    for (let i = 0; i < rows; i++) { const d = i % 2 ? -1 : 1, z0 = (i - (rows - 1) / 2) * gap; for (let j = 0; j < 8; j++) { const e = j === 0 || j === 7 ? 0.25 : 1; C.push([d * (-238 + j * 68 + (r() - 0.5) * 26 * e), z0 + (r() - 0.5) * 50 * e]); } if (i < rows - 1) C.push([d * (262 + r() * 22), z0 + gap * (0.5 + (r() - 0.5) * 0.2)]); }
    const at = (i) => C[clamp(i, 0, C.length - 1)], P = []; for (let i = 0; i + 1 < C.length; i++) for (let k = 0; k < 40; k++) { const t = k / 40, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; P.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
    let X = [P[0][0]], Z = [P[0][1]], left = DS; for (let i = 1; i < P.length; i++) { let [ax, az] = P[i - 1]; const [bx, bz] = P[i]; let L = Math.hypot(bx - ax, bz - az); while (L >= left) { const t = left / L; ax += (bx - ax) * t; az += (bz - az) * t; X.push(ax); Z.push(az); L -= left; left = DS; } left -= L; }
    X = box(X, 2); Z = box(Z, 2); const n = (this.n = X.length); this.x = X; this.z = Z; this.len = (n - 1) * DS; this.yaw = X.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); return Math.atan2(-(X[b] - X[a]), -(Z[b] - Z[a])); });
    const k = (this.k = box(this.yaw.map((_, i) => wrapAngle(this.yaw[Math.min(n - 1, i + 1)] - this.yaw[Math.max(0, i - 1)]) / (2 * DS)), 2)), most = (i, a, b) => { let m = 0; for (let j = Math.max(0, i + a); j <= Math.min(n - 1, i + b); j++) m = Math.max(m, Math.abs(k[j])); return m; };
    // สะพานอยู่ช่วงที่ตรงที่สุดกลางสนาม
    let ib = 0, q = 9; for (let i = Math.floor(n * 0.3); i < n * 0.72; i++) { const m = most(i, -13, 13); if (m < q) { q = m; ib = i; } } this.ib = ib; this.o = o;
    let h = box(box(X.map((x, i) => this.base(x, Z[i])), 14), 10); const hb = Math.max(4.6, h[ib]); h = h.map((v, i) => lerp(hb, v, smooth(9, 30, Math.abs(i - ib)))); this.by = hb;
    // เนินกระโดดบนทางตรง
    this.jumps = []; for (let i = 60; i < n - 60 && this.jumps.length < 6; i++) if (most(i, -8, 16) < 0.0125 && Math.abs(i - ib) > 45 && r() < 0.35) { this.jumps.push(i); for (let j = -9; j <= 3; j++) h[i + j] += 1.25 * (j <= 0 ? ((j + 9) / 9) ** 2 : 1 - j / 4); i += 95; }
    this.h = h; this.pud = []; this.fords = []; for (let i = 24; i < n - 12; i += 7 + Math.floor(r() * 20)) if (Math.abs(i - ib) > 12) this.pud.push([i, (r() - 0.5) * 3.8, 1.1 + r() * 1.5]); for (let i = 110; i < n - 60; i += 170 + Math.floor(r() * 90)) if (Math.abs(i - ib) > 30 && !this.jumps.some((j) => Math.abs(j - i) < 25)) { this.fords.push(i); for (let j = -2; j <= 2; j++) this.pud.push([i + j, 0, 3.4]); }
    this.i0 = 8; this.i1 = n - 18; this.notes = this.read();
  }
  base(x, z) { return lerp(BY, hill(x, z, this.o), smooth(15, 95, Math.hypot(x - this.x[this.ib], z - this.z[this.ib]))); }
  /** อ่านทางเป็นโน้ต: โค้ง เนิน สะพาน ลุยน้ำ */
  read() {
    const l = [], K = this.k, n = this.n; for (let i = 0; i < n; i++) { if (Math.abs(K[i]) < 0.0105) continue; const s = Math.sign(K[i]); let j = i, gap = 0, m = 0, a = 0, e = i; while (j < n && gap < 4) { if (K[j] * s > 0.0105) { gap = 0; e = j; } else gap++; m = Math.max(m, K[j] * s); a += K[j] * s * DS; j++; } if (a > 0.36) l.push({ i, e, type: 'turn', left: s > 0, g: grade(1 / m), a }); i = e; }
    for (const i of this.jumps) l.push({ i, e: i + 2, type: 'jump' }); for (const i of this.fords) l.push({ i: i - 2, e: i + 2, type: 'water' }); l.push({ i: this.ib - BR, e: this.ib + BR, type: 'bridge' }); return l.sort((a, b) => a.i - b.i);
  }
  /** จุดบนทางที่ใกล้ที่สุด ค้นเฉพาะรอบ ๆ ตำแหน่งเดิม จึงตัดข้ามไปอีกแถวไม่ได้ */
  near(x, z, i0 = 0, win = 12) { let b = 1e9, i = i0; for (let j = Math.max(0, i0 - win); j <= Math.min(this.n - 1, i0 + win); j++) { const d = (this.x[j] - x) ** 2 + (this.z[j] - z) ** 2; if (d < b) { b = d; i = j; } } const y = this.yaw[i], dx = x - this.x[i], dz = z - this.z[i]; return { i, s: clamp(i * DS - dx * Math.sin(y) - dz * Math.cos(y), 0, this.len), lat: dx * Math.cos(y) - dz * Math.sin(y) }; }
  spot(i, lat = 0) { i = clamp(Math.round(i), 0, this.n - 1); const y = this.yaw[i]; return [this.x[i] + Math.cos(y) * lat, this.h[i], this.z[i] - Math.sin(y) * lat]; }
  onBridge(i, lat) { return Math.abs(i - this.ib) <= BR && Math.abs(lat) < 2.45; }
  /** พื้นทั้งแผนที่ คืน [Terrain, ระยะห่างจากทางของทุกจุด] */
  terrain() {
    const T = new Terrain(SIZE, RES), H = SIZE / 2, c = T.cell, D = new Float32Array(RES * RES).fill(99), I = new Int32Array(RES * RES), W = Math.ceil(27 / c);
    for (let i = 0; i < this.n; i++) { const u = Math.round((this.x[i] + H) / c), v = Math.round((this.z[i] + H) / c); for (let k = Math.max(0, v - W); k <= Math.min(RES - 1, v + W); k++) for (let j = Math.max(0, u - W); j <= Math.min(RES - 1, u + W); j++) { const d = Math.hypot(j * c - H - this.x[i], k * c - H - this.z[i]), o = k * RES + j; if (d < D[o]) { D[o] = d; I[o] = i; } } }
    for (let k = 0; k < RES; k++) for (let j = 0; j < RES; j++) {
      const o = k * RES + j, x = j * c - H, z = k * c - H, i = I[o]; let y = this.base(x, z) + (fbm(x * 0.09, z * 0.09, 3) - 0.5) * 2.2; if (D[o] < 27) {
        const y0 = this.yaw[i], f = clamp((-(x - this.x[i]) * Math.sin(y0) - (z - this.z[i]) * Math.cos(y0)) / DS, -1, 1), e = clamp(i + Math.sign(f), 0, this.n - 1), rd = lerp(this.h[i], this.h[e], Math.abs(f)), d = D[o]; y = lerp(rd - 0.28 * smooth(3.4, 4.6, d) * smooth(7, 5, d), y, smooth(5.5, 20, d)); T.paint[o * 4] = 255 * smooth(4.7, 2.9, d + (fbm(x * 0.35, z * 0.35, 2) - 0.5) * 1.6);
        const u = Math.abs(i - this.ib) * DS; y = lerp(y, -1.9, smooth(13.4, 8.5, u) * smooth(26, 15, d)); }
      T.h[o] = y;
    }
    for (const [i, lat, R] of this.pud) { const [x, , z] = this.spot(i, lat), u = Math.round((x + H) / c), v = Math.round((z + H) / c); for (let k = v - 3; k <= v + 3; k++) for (let j = u - 3; j <= u + 3; j++) { if (k < 0 || j < 0 || k >= RES || j >= RES) continue; const o = k * RES + j, w = smooth(R + 0.9, R * 0.45, Math.hypot(j * c - H - x, k * c - H - z)); if (w * 255 > T.paint[o * 4 + 3]) { T.h[o] -= 0.07 * (w - T.paint[o * 4 + 3] / 255); T.paint[o * 4 + 3] = w * 255; } } }
    T.touch(); return [T, D];
  }
}
