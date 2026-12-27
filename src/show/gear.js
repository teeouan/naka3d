// หอกและผ้าของโหมดโชว์ท่า · ผ้าคำนวณแรงเองทุก 1/120 วินาที ชนขาและพื้น
import { add, sub, mul, mad, dot, cross, len, norm, clamp, qRot, qMul, qConj, qNorm } from '../engine/math.js';
import { boundsOf } from '../engine/gltf.js';
const TAU = Math.PI * 2, mat = (o) => ({ name: 'หอก', base: [1, 1, 1, 1], metal: 0, rough: 0.6, map: null, mr: null, nm: null, nmScale: 1, em: [0, 0, 0], emMap: null, cut: 0, blend: false, two: false, gl: null, ...o });
export const REACH = 2.05;
/** หอกตั้งตามแกน +y ท้ายด้ามอยู่ที่ 0 */
export function spearModel() {
  const P = [[], [], []], ring = (k, a, b, n = 10) => { for (let i = 0; i < n; i++) { const u = i / n * TAU, v = (i + 1) / n * TAU, p = ([r, y], t) => [Math.cos(t) * r, y, -Math.sin(t) * r], A = p(a, u), B = p(a, v), C = p(b, v), D = p(b, u); if (a[0] > 1e-5) P[k].push([A, B, C]); if (b[0] > 1e-5) P[k].push([A, C, D]); } }, lathe = (k, l) => { for (let i = 0; i + 1 < l.length; i++) ring(k, l[i], l[i + 1]); };
  lathe(0, [[0.0155, 0.1], [0.0165, 0.8], [0.0155, 1.58]]); lathe(1, [[0, 0], [0.012, 0.03], [0.024, 0.075], [0.021, 0.13], [0.0165, 0.14]]); for (const y of [0.52, 0.56, 1.02, 1.06, 1.44]) lathe(1, [[0.016, y], [0.0225, y + 0.006], [0.0225, y + 0.018], [0.016, y + 0.024]]); lathe(1, [[0.0165, 1.54], [0.027, 1.565], [0.021, 1.6], [0.031, 1.625], [0.019, 1.66], [0.016, 1.7]]);
  // ใบหอกทรงใบไม้ สันหนาตรงกลาง
  const W = [[1.64, 0.014], [1.7, 0.03], [1.76, 0.056], [1.82, 0.061], [1.9, 0.049], [1.98, 0.027], [REACH, 0]]; for (let i = 0; i + 1 < W.length; i++) for (const s of [1, -1]) for (const z of [1, -1]) { const [y0, w0] = W[i], [y1, w1] = W[i + 1], t0 = 0.0125 * (1 - i / 7), t1 = 0.0125 * (1 - (i + 1) / 7), a = [0, y0, t0 * z], b = [w0 * s, y0, 0], c = [w1 * s, y1, 0], d = [0, y1, t1 * z], f = s * z > 0; P[2].push(f ? [a, b, c] : [a, c, b]); P[2].push(f ? [a, c, d] : [a, d, c]); }
  for (const s of [1, -1]) for (const z of [1, -1]) { const a = [0.012 * s, 1.63, 0.008 * z], b = [0.075 * s, 1.69, 0], c = [0.016 * s, 1.69, 0.006 * z]; P[1].push(s * z > 0 ? [a, b, c] : [a, c, b]); }
  const all = P.flat(), n = all.length * 3, g = { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), jo: null, we: null, col: new Float32Array(n * 4).fill(1), idx: Uint32Array.from({ length: n }, (_, i) => i), parts: [] }; all.forEach((t, i) => { const m = norm(cross(sub(t[1], t[0]), sub(t[2], t[0]))); t.forEach((p, k) => { g.pos.set(p, i * 9 + k * 3); g.nrm.set(m, i * 9 + k * 3); }); });
  let o = 0; [mat({ base: [0.035, 0.018, 0.022, 1], rough: 0.32 }), mat({ base: [0.72, 0.42, 0.13, 1], metal: 0.75, rough: 0.34 }), mat({ base: [0.95, 0.72, 0.32, 1], metal: 0.55, rough: 0.22, em: [0.1, 0.16, 0.12], two: true })].forEach((m, k) => { g.parts.push({ mat: m, start: o, count: P[k].length * 3 }); o += P[k].length * 3; });
  return { geo: g, bounds: boundsOf(g.pos), skin: null, clips: {} };
}
const NAVY = [0.026, 0.03, 0.085], GOLD = [0.62, 0.36, 0.09], IVORY = [0.09, 0.016, 0.022], RED = [0.36, 0.022, 0.03];
// แผ่นผ้า: [มุมเริ่ม, มุมจบ (0 = หน้า 90 = ซ้าย), คอลัมน์, แถว, ยาว, บานออก, สี]
const PANELS = [[108, 177, 7, 14, 0.7, 0.12, 'coat'], [183, 252, 7, 14, 0.7, 0.12, 'coat'], [58, 72, 3, 10, 0.62, 0.05, 'sash'], [76, 90, 3, 12, 0.78, 0.05, 'sash']], TOP = 0.055, RX = 0.172, RZ = 0.142;
/** ผิวขาจริงจากรูปตัวละคร: รัศมีรอบกระดูกตามความยาว 6 ช่วง x 12 ทิศ ใช้ชนผ้าแทนทรงกระบอก */
const NT = 6, NA = 12;
export function legShape(m, lim = 0.24) {
  const g = m.geo, { names: N, joints: J, pal } = m.skin, o = {};
  for (const [a, b] of [['thigh_l', 'calf_l'], ['calf_l', 'foot_l'], ['thigh_r', 'calf_r'], ['calf_r', 'foot_r']]) {
    const i = N.get(a), K = pal[i].ibm, c = J[N.get(b)].t, L = len(c), d = mul(c, 1 / L), u = norm(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(d, u), T = new Float32Array(NT * NA);
    for (let k = 0; k < g.pos.length / 3; k++) {
      let w = 0; for (let q = 0; q < 4; q++) if (g.jo[k * 4 + q] === i) w += g.we[k * 4 + q]; if (w < 0.5) continue;
      const p = [0, 1, 2].map((r) => K[r] * g.pos[k * 3] + K[4 + r] * g.pos[k * 3 + 1] + K[8 + r] * g.pos[k * 3 + 2] + K[12 + r]), t = dot(p, d) / L; if (t < -0.05 || t > 1.05) continue;
      const x = dot(p, u), y = dot(p, v), j = clamp(Math.floor(t * NT), 0, NT - 1) * NA + Math.floor((Math.atan2(y, x) / TAU + 1) * NA) % NA; T[j] = Math.max(T[j], Math.min(lim, Math.hypot(x, y)));
    }
    for (let it = 0; it < 3; it++) for (let r = 0; r < NT; r++) for (let q = 0; q < NA; q++) if (!T[r * NA + q]) T[r * NA + q] = Math.max(T[r * NA + (q + 1) % NA], T[r * NA + (q + NA - 1) % NA]) * 0.95;
    o[a] = { u, v, T };
  }
  return o;
}
const legR = (S, t, a) => { const x = clamp(t * NT - 0.5, 0, NT - 1), i = Math.min(NT - 2, Math.floor(x)), y = (a / TAU + 1) * NA - 0.5, j = Math.floor(y), f = y - j, q = (r) => { const A = S.T[r * NA + j % NA], B = S.T[r * NA + (j + 1) % NA]; return A + (B - A) * f; }; return q(i) + (q(i + 1) - q(i)) * (x - i); };
export class Cloth {
  /** o = สีและทรงผ้า { main, inner, edge, sash, len, rx, rz } */
  constructor(o = {}) {
    const NV = o.main || NAVY, IV = o.inner || IVORY, GD = o.edge || GOLD, RD = o.sash || RED, X0 = o.rx || RX, Z0 = o.rz || RZ, K0 = o.len || 1; this.pt = []; this.link = []; this.grid = []; const pos = [], col = [], idx = [];
    for (const [a0, a1, C, R, L0, fl, kind] of PANELS) { const L = L0 * K0;
      const s0 = this.pt.length, sash = kind === 'sash', k = sash ? 1.09 : 1; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const u = c / (C - 1), v = r / (R - 1), a = (a0 + (a1 - a0) * u) * Math.PI / 180, w = [Math.sin(a) * (X0 * k + fl * v * 0.5), (sash ? TOP + 0.01 : TOP) - L * v, Math.cos(a) * (Z0 * k + fl * v * 0.5)]; this.pt.push({ a: w, p: w, q: w, fix: r === 0, v, side: 0, hp: sash ? 0.018 : 0.01 }); }
      const at = (r, c) => s0 + r * C + c, tie = (i, j, k2) => { this.link.push([i, j, len(sub(this.pt[i].a, this.pt[j].a)), k2]); }; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (r) tie(at(r - 1, c), at(r, c), 1); if (c) tie(at(r, c - 1), at(r, c), 0.9); if (r && c) { tie(at(r - 1, c - 1), at(r, c), 0.16); tie(at(r - 1, c), at(r, c - 1), 0.16); } if (r > 1) tie(at(r - 2, c), at(r, c), 0.05); if (c > 1) tie(at(r, c - 2), at(r, c), 0.05); }
      // หน้าผ้าสองชั้น: นอกสีชุด ในสีงาช้าง
      const g = { s0, C, R, o: pos.length / 3, sash }; this.grid.push(g); for (const inner of [0, 1]) for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const edge = !sash && (r === R - 1 || (c === 0 || c === C - 1)); pos.push(0, 0, 0); col.push(...(sash ? RD : inner ? IV : edge ? GD : NV), 1); } const n = C * R; for (let r = 0; r + 1 < R; r++) for (let c = 0; c + 1 < C; c++) { const a = g.o + r * C + c, b = a + 1, d = a + C, e = d + 1; idx.push(a, d, e, a, e, b, a + n, e + n, d + n, a + n, b + n, e + n); }
    }
    const n = pos.length / 3; this.model = { geo: { pos: new Float32Array(pos), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), jo: null, we: null, col: new Float32Array(col), idx: new Uint32Array(idx), parts: [{ mat: mat({ name: 'ผ้า', rough: 0.72 }), start: 0, count: idx.length }] }, bounds: { min: [-1, 0, -1], max: [1, 2, 1], c: [0, 1, 0], r: 1.8 }, skin: null, clips: {} }; this.N = this.pt.map(() => [0, 0, 1]);
  }
  /** วางผ้าลงตำแหน่งเริ่มต้นตามสะโพก */
  reset(hip, q) { this.hip = hip; this.rot = q; for (const p of this.pt) { p.p = add(hip, qRot(q, p.a)); p.q = p.p; } }
  /** caps = แคปซูล [ต้น, ปลาย, รัศมีต้น, รัศมีปลาย] */
  step(dt, hip, q, caps, wind) {
    const kd = 0.978, g = -11 * dt * dt, h0 = this.hip || hip, dq = qNorm(qMul(q, qConj(this.rot || q))), sw = Math.min(1, 2 * Math.acos(Math.min(1, Math.abs(dq[3]))) / dt / 14), kr = 0.45 + 0.4 * sw, mv = mul(sub(hip, h0), 0.55), carry = (p) => { const r = sub(p, h0); return add(add(mad(p, r, -kr), mul(qRot(dq, r), kr)), mv); }; this.hip = hip; this.rot = q; for (const p of this.pt) { if (!p.fix) { p.p = carry(p.p); p.q = carry(p.q); } if (p.fix) { p.q = p.p; p.p = add(hip, qRot(q, p.a)); continue; } const v = mul(sub(p.p, p.q), kd), m = len(v), lim = 0.16; p.q = p.p; p.p = add(p.p, m > lim ? mul(v, lim / m) : v); p.p[1] += g; for (let k = 0; k < 3; k++) p.p[k] += wind[k] * p.v * dt * dt; }
    for (let it = 0; it < 9; it++) {
      for (const [i, j, L, k] of this.link) { const a = this.pt[i], b = this.pt[j]; if (a.fix && b.fix) continue; const d = sub(b.p, a.p), l = len(d) || 1e-6, e = (l - L) / l * k, w = a.fix || b.fix ? 1 : 0.5; if (!a.fix) a.p = mad(a.p, d, e * w); if (!b.fix) b.p = mad(b.p, d, -e * w); }
      for (const p of this.pt) { if (p.fix) continue; for (const [A, B, r0, r1, S, U, V] of caps) { const ab = sub(B, A), t = clamp(dot(sub(p.p, A), ab) / dot(ab, ab)), c = mad(A, ab, t), d = sub(p.p, c), l = len(d), r = (S ? Math.max(r1, legR(S, t, Math.atan2(dot(d, V), dot(d, U)))) : r0 + (r1 - r0) * t) + p.hp; if (l < r && l > 1e-5) { p.p = mad(c, d, r / l); p.q = add(p.q, mul(sub(p.p, p.q), 0.25)); } } if (p.p[1] < 0.012) { p.p[1] = 0.012; p.q = [p.q[0] + (p.p[0] - p.q[0]) * 0.5, 0.012, p.q[2] + (p.p[2] - p.q[2]) * 0.5]; } }
    }
  }
  /** ส่งรูปผ้าขึ้นการ์ดจอ */
  sync(gl) {
    const { pos, nrm } = this.model.geo; for (const { s0, C, R, o } of this.grid) for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const P = (y, x) => this.pt[s0 + clamp(y, 0, R - 1) * C + clamp(x, 0, C - 1)].p, n = norm(cross(sub(P(r + 1, c), P(r - 1, c)), sub(P(r, c + 1), P(r, c - 1)))), p = P(r, c), i = (o + r * C + c) * 3, j = i + C * R * 3; for (let k = 0; k < 3; k++) { pos[i + k] = p[k] + n[k] * 0.003; pos[j + k] = p[k] - n[k] * 0.003; nrm[i + k] = n[k]; nrm[j + k] = -n[k]; } }
    if (!gl || !this.model.buf) return; for (const [i, a] of [[0, pos], [1, nrm]]) { gl.bindBuffer(gl.ARRAY_BUFFER, this.model.buf[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a); }
  }
}
