// ส่วนที่มีชีวิตของตัวละครปั้น: กระโปรง ผ้าคลุม ผม ชายผ้า แกว่งและชนขาเอง · กะพริบตา ขยับปาก กลอกตา · สายธนูตามมือ
// อ่านจากชื่อกระดูกล้วน: coat<i>_<j> กระโปรงรอบเอว · cloak ผ้าคลุม · hair ผม · tail ชายผ้า · eye iris lash brow mouth nock
import { mTRS, mMulTo, qMul, qRot, qNorm, clamp, add, sub, mul, mad, dot, cross, norm, len } from './math.js';
const CHAIN = /^(coat|cloak|hair|veil|tail)(\d+)_(\d+)$/, DOWN = [0, -1, 0];
/** แต่ละชนิด: คงทรง (โคน, ปลาย) หน่วงการแกว่ง ต้านลม น้ำหนัก มุมเบนสูงสุดต่อท่อน */
const KIND = { coat: { k: [60, 16], c: 9, air: 0.7, g: 14, max: 1.5 }, cloak: { k: [14, 3], c: 5, air: 1.15, g: 14, max: 1.4 }, hair: { k: [50, 16], c: 6, air: 0.8, g: 13, max: 0.8 }, veil: { k: [90, 40], c: 8, air: 0.8, g: 11, max: 0.42 }, tail: { k: [8, 2], c: 4, air: 1.3, g: 11, max: 1.4 } };
const between = (a, b) => { const d = dot(a, b); if (d < -0.9995) return [1, 0, 0, 0]; return qNorm([...cross(a, b), 1 + d]); }, inv = (q) => [-q[0], -q[1], -q[2], q[3]];
/** การหมุนของเมทริกซ์ (ตัดสเกลออก) */
function rot(M, o = 0) {
  const s = Math.hypot(M[o], M[o + 1], M[o + 2]) || 1, a = M[o] / s, b = M[o + 1] / s, c = M[o + 2] / s, d = M[o + 4] / s, e = M[o + 5] / s, f = M[o + 6] / s, g = M[o + 8] / s, h = M[o + 9] / s, i = M[o + 10] / s, t = a + e + i;
  if (t > 0) { const k = Math.sqrt(t + 1) * 2; return [(f - h) / k, (g - c) / k, (b - d) / k, k / 4]; } if (a > e && a > i) { const k = Math.sqrt(1 + a - e - i) * 2; return [k / 4, (d + b) / k, (g + c) / k, (f - h) / k]; } if (e > i) { const k = Math.sqrt(1 + e - a - i) * 2; return [(d + b) / k, k / 4, (h + f) / k, (g - c) / k]; } const k = Math.sqrt(1 + i - a - e) * 2; return [(g + c) / k, (h + f) / k, k / 4, (b - d) / k];
}
export const isAlive = (model) => !!model.skin?.joints.some((j) => CHAIN.test(j.name) || /^(eye_l|nock)$/.test(j.name));
let born = 0;
export class Alive {
  constructor(model, anim) {
    this.m = model; this.a = anim; const J = model.skin.joints, N = model.skin.names, B = this.bind(J), map = new Map(); this.seed = ++born * 7.31; this.t = null; this.tick = born; this.L = new Float32Array(16); this.w = new Float32Array(16);
    J.forEach((x, i) => { const q = CHAIN.exec(x.name); if (!q) return; const id = q[1] + q[2]; if (!map.has(id)) map.set(id, { kind: q[1], n: +q[2], b: [] }); map.get(id).b[+q[3]] = i; });
    const hub = N.has('pelvis') ? B[N.get('pelvis')] : [0, 0, 0];
    this.ch = [...map.values()].map((c) => { const l = c.b.map((i, j) => (j + 1 < c.b.length ? J[c.b[j + 1]].t : J[i].t)), o = B[c.b[0]], out = norm([o[0] - hub[0], 0, o[2] - hub[2]]); return { ...c, K: KIND[c.kind], par: J[c.b[0]].parent, l: l.map((v) => [...v]), r: l.map((v) => len(v)), out, x: [], p: [], q: c.b.map(() => [0, 0, 0, 1]), side: [] }; });
    for (const kd of ['coat', 'cloak']) { const l = this.ch.filter((c) => c.kind === kd).sort((a, b) => a.n - b.n); l.forEach((c, i) => { const n = l[i + 1] || (kd === 'coat' ? l[0] : null); if (!n || n === c) return; const e = (q) => { let p = B[q.b[0]]; return q.l.map((v) => (p = add(p, v))); }, a = e(c), b = e(n); c.side.push([n, a.map((p, j) => (b[j] ? len(sub(p, b[j])) : 0))]); }); }
    // ร่างกายที่ผ้าชน: [ต้น, ปลาย, รัศมีต้น, รัศมีปลาย]
    const S = B[N.get('Head')]?.[1] ? B[N.get('Head')][1] / 1.2 : 1, cap = (a, b, r, s = r) => { const i = N.get(a), j = N.get(b); return i == null || j == null ? null : [i, j, r * S, s * S]; };
    const g0 = model.legs || 1; this.legs = [cap('thigh_l', 'calf_l', 0.09 * g0, 0.078 * g0), cap('thigh_r', 'calf_r', 0.09 * g0, 0.078 * g0), cap('calf_l', 'foot_l', 0.06, 0.066), cap('calf_r', 'foot_r', 0.06, 0.066)].filter(Boolean); this.body = [cap('pelvis', 'spine_02', 0.088, 0.08), cap('spine_02', 'neck_01', 0.086, 0.045)].filter(Boolean);
    this.iH = N.get('Head'); this.hr = 0.1 * S; this.hy = 0.15 * S; this.pel = N.get('pelvis'); const g = (k) => ['l', 'r'].map((s) => N.get(k + '_' + s)); this.face = N.has('eye_l') ? { eye: g('eye'), iris: g('iris'), lash: g('lash'), brow: g('brow'), mouth: N.get('mouth') } : null; this.eyeH = 0.031 * S; this.shut = 0; this.next = 1.2 + (this.seed % 2.3); this.say = 0; this.frown = 0; this.glee = 0; this.gx = 0; this.gy = 0;
    this.nock = N.get('nock'); this.nv = 0; this.nz = 0; this.hl = N.get('middle_01_l') ?? N.get('hand_l');
  }
  bind(J) { const o = []; J.forEach((x, i) => { o[i] = x.parent < 0 ? [...x.t] : add(o[x.parent], qRot(this.br(J, x.parent), x.t)); }); return o; }
  br(J, i) { let q = [0, 0, 0, 1]; for (; i >= 0; i = J[i].parent) q = qMul(J[i].r, q); return q; }
  pt(M, i) { const W = this.a.world, o = i * 16 + 12, x = W[o], y = W[o + 1], z = W[o + 2]; return [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]; }
  /** ก่อนวาดทุกเฟรม · M = ตำแหน่งในโลก · eye = กล้อง · time = เวลาของภาพ */
  dress(M, eye, time) {
    const gap = this.t == null ? 0 : time - this.t, first = this.t == null || gap < 0 || gap > 0.4, s = Math.hypot(M[0], M[1], M[2]) || 1, at = [M[12], M[13], M[14]], jump = this.at && len(sub(at, this.at)) > 1.2 * s; this.t = time; this.at = at;
    // ตัวไกลคำนวณผ้าห่างลง: เกิน 14 ม. เฟรมเว้นเฟรม เกิน 28 ม. หนึ่งในสาม
    if (this.ch.length) { const far = len(sub(at, eye)) / s, skip = far > 28 ? 3 : far > 14 ? 2 : 1; this.wait = (this.wait || 0) + (first ? 0 : gap); if (first || jump || ++this.tick % skip === 0) { this.cloth(M, s, first ? 1 / 60 : Math.min(this.wait, 0.05), time, first || jump); this.wait = 0; } }
    for (const c of this.ch) c.b.forEach((i, j) => this.put(i, c.q[j])); if (this.face) this.look(first ? 0 : Math.min(gap, 0.1), time); if (this.nock != null) this.string(first ? 0 : Math.min(gap, 0.05)); this.a.skin();
  }
  /** วางกระดูกต่อจากแม่: q = หมุนเฉพาะที่ t = เลื่อนเพิ่ม s = สเกล */
  put(i, q, t = null, s = [1, 1, 1], at = i) { const J = this.m.skin.joints[at], W = this.a.world; mTRS(t ? add(J.t, qRot(J.r, t)) : J.t, qMul(J.r, q), s, this.L); mMulTo(W, i * 16, W, J.parent * 16, this.L, 0); }
  cloth(M, s, dt, time, fresh) {
    if (!(dt > 0)) return; const W = this.a.world, C = {}, balls = (l) => l.map(([a, b, r, q]) => [this.pt(M, a), this.pt(M, b), r * s, q * s]); C.legs = balls(this.legs); C.body = balls(this.body); this.up2 ||= [0, 0]; C.lap = C.legs.slice(0, 2).map(([A, B, ra, rb], i) => { const d = sub(B, A), L = len(d) || 1, hl = Math.hypot(d[0], d[2]); const flat = hl / L > 0.9; this.up2[i] = !flat ? 0 : fresh ? 1 : this.up2[i] + dt; return this.up2[i] > 0.22 ? { A, d, L, hl, ra, rb, ax: mul(d, 1 / L) } : null; /* ยกค้างเท่านั้น จังหวะวิ่งไม่นับ */ }).filter(Boolean); C.head = []; C.bob = []; if (this.iH != null) { const at = (y, z) => { const v = this.a.bone('Head', [0, y, z]); return [0, 1, 2].map((i) => M[i] * v[0] + M[4 + i] * v[1] + M[8 + i] * v[2] + M[12 + i]); }, q = at(this.hy, -0.004), h = this.hr * s; C.head = [[q, mad(q, [0, 1, 0], 1e-3), h, h]]; C.bob = [[at(this.hy * 0.95, -0.01), at(-this.hy * 0.3, -0.02), h * 1.56, h * 1.42]]; } // bob = ทรงผมใต้ผ้าคลุมหัว
    const cache = new Map(), RM = rot(M), P = (i) => { if (!cache.has(i)) cache.set(i, qMul(RM, rot(W, i * 16))); return cache.get(i); }, pel = this.pel == null ? RM : P(this.pel), up = [0, 1, 0]; for (const c of this.ch) { c.R = P(c.par); c.o = (() => { const J = this.m.skin.joints[c.b[0]], o = c.par * 16, t = J.t, x = W[o] * t[0] + W[o + 4] * t[1] + W[o + 8] * t[2] + W[o + 12], y = W[o + 1] * t[0] + W[o + 5] * t[1] + W[o + 9] * t[2] + W[o + 13], z = W[o + 2] * t[0] + W[o + 6] * t[1] + W[o + 10] * t[2] + W[o + 14]; return [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]; })(); }
    { const z = qRot(pel, [0, 0, 1]), a = Math.hypot(z[0], z[2]) > 0.2 ? Math.atan2(z[0], z[2]) : this.yaw || 0; this.yaw = a; this.head = [0, Math.sin(a / 2), 0, Math.cos(a / 2)]; } for (const c of this.ch) c.v = c.oo && !fresh ? mul(sub(c.o, c.oo), 1 / dt) : [0, 0, 0];
    if (fresh) for (const c of this.ch) { let b = c.o; c.x = c.l.map((v) => (b = add(b, mul(qRot(c.R, v), s)))); c.p = c.x.map((v) => [...v]); c.oo = c.o; }
    const N = fresh ? 100 : Math.max(1, Math.ceil(dt / 0.0095)), h = fresh ? 1 / 90 : dt / N;
    for (let n = 1; n <= N; n++) {
      const f = fresh ? 1 : n / N; for (const c of this.ch) this.swing(c, h, s, time, f, C, pel, up);
      for (const c of this.ch) for (const [q, d] of c.side) for (let j = 0; j < d.length && j < q.x.length; j++) { const v = sub(q.x[j], c.x[j]), l = len(v), want = clamp(l, d[j] * s * 0.62, d[j] * s * 1.22); if (l < 1e-6 || l === want) continue; const k = mul(v, (l - want) / l * 0.35); c.x[j] = add(c.x[j], k); q.x[j] = sub(q.x[j], k); }
      this.drape(C, pel);
      for (const c of this.ch) { let b = c.oo ? mad(c.oo, sub(c.o, c.oo), f) : c.o; for (let j = 0; j < c.x.length; j++) { const v = sub(c.x[j], b), l = len(v) || 1; c.x[j] = mad(b, v, c.r[j] * s / l); b = c.x[j]; } }
      if (n === N) { this.drape(C, pel); for (const c of this.ch) if (c.kind === 'coat') { let b = c.o; for (let j = 0; j < c.x.length; j++) { const v = sub(c.x[j], b), l = len(v) || 1; c.x[j] = mad(b, v, c.r[j] * s / l); b = c.x[j]; } } }
    }
    for (const c of this.ch) { let b = c.o, R = c.R; c.x.forEach((x, j) => { if (!x.every(Number.isFinite)) { c.x[j] = x = add(b, mul(qRot(R, c.l[j]), s)); c.p[j] = [...x]; } const q = qMul(between(norm(qRot(R, c.l[j])), norm(sub(x, b))), R); c.q[j] = qNorm(qMul(inv(R), q)); R = q; b = x; }); c.oo = c.o; }
  }
  /** กระโปรงระหว่างเส้นกระดูก: ถ้าต้นขาโผล่กลางผืน ดันเส้นสองข้างออกพร้อมกัน ผ้าจึงพาดบนขาทั้งผืน */
  drape(C, pel) {
    for (const c of this.ch) if (c.kind === 'coat') c.ow = qRot(pel, c.out);
    // กลางผืนยังค้างใต้ต้นขาแม้เส้นสองข้างพ้นแล้ว: ทอดทั้งสองเส้น
    for (const g of C.lap) for (const c of this.ch) { const n = c.kind === 'coat' && c.side[0]?.[0]; if (!n) continue; const o = [(c.ow[0] + n.ow[0]) / 2, 0, (c.ow[2] + n.ow[2]) / 2]; for (let j = 0; j < c.x.length && j < n.x.length; j++) { const b1 = j ? c.x[j - 1] : c.o, b2 = j ? n.x[j - 1] : n.o, m = mul(add(c.x[j], n.x[j]), 0.5); if (!this.lap(m, mul(add(b1, b2), 0.5), 0, o, g)) continue; for (const [e, b] of [[c, b1], [n, b2]]) { const q = this.lap(e.x[j], b, len(sub(e.x[j], b)), o, g, 0.12); if (q) { e.x[j] = q; e.p[j] = [...q]; } } } }
    for (const [A, B, ra, rb] of C.legs) {
      const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = dx * dx + dy * dy + dz * dz || 1e-9, iL = 1 / L;
      for (const c of this.ch) { if (c.kind !== 'coat') continue; const n = c.side[0]?.[0];
        for (let j = 0; j < c.x.length; j++) for (let k = 0; k < 4; k++) {
          const two = k === 1 || k === 2, m = k > 1 ? 0.5 : 0, q = two ? n?.x[j] : null; if (two && !q) continue; const y = c.x[j], u = m ? (j ? c.x[j - 1] : c.o) : y; let px = y[0] + (u[0] - y[0]) * m, py = y[1] + (u[1] - y[1]) * m, pz = y[2] + (u[2] - y[2]) * m;
          if (q) { const w = m ? (j ? n.x[j - 1] : n.o) : q; px = (px + q[0] + (w[0] - q[0]) * m) / 2; py = (py + q[1] + (w[1] - q[1]) * m) / 2; pz = (pz + q[2] + (w[2] - q[2]) * m) / 2; }
          const t = clamp(((px - A[0]) * dx + (py - A[1]) * dy + (pz - A[2]) * dz) * iL), R0 = ra + (rb - ra) * t, wx = px - A[0] - dx * t, wy = py - A[1] - dy * t, wz = pz - A[2] - dz * t, l2 = wx * wx + wy * wy + wz * wz; if (l2 >= R0 * R0) continue;
          // ทิศดันออก: ผสมทิศจากแกนขากับทิศออกนอกตัวและขึ้นบน
          let bx = c.ow[0], by = c.ow[1] + 0.45, bz = c.ow[2]; if (q) { bx = (bx + n.ow[0]) / 2; by = (by + n.ow[1] + 0.45) / 2; bz = (bz + n.ow[2]) / 2; } const b = (bx * dx + by * dy + bz * dz) * iL; bx -= dx * b; by -= dy * b; bz -= dz * b; const bl = 0.8 / (Math.hypot(bx, by, bz) || 1), vx = wx / R0 + bx * bl, vy = wy / R0 + by * bl, vz = wz / R0 + bz * bl, g = (R0 - Math.sqrt(l2)) * (m ? 1.3 : 1) / (Math.hypot(vx, vy, vz) || 1);
          const r = c.p[j]; y[0] += vx * g; y[1] += vy * g; y[2] += vz * g; r[0] += vx * g; r[1] += vy * g; r[2] += vz * g; if (q) { const z = n.p[j]; q[0] += vx * g; q[1] += vy * g; q[2] += vz * g; z[0] += vx * g; z[1] += vy * g; z[2] += vz * g; }
        }
      }
    }
  }
  /** ต้นขาเกือบขนานพื้น (นั่ง คุกเข่า): จุดผ้าด้านหน้าที่ค้างอยู่ใต้ต้นขา ให้ทอดไปตามต้นขาแทน · b = จุดก่อนหน้า r = ความยาวท่อน · ไม่ต้องย้ายคืน null */
  lap(q, b, r, out, g, wide = 0) {
    const { A, d, L, hl, ax } = g, H = hl * hl; if ((out[0] * d[0] + out[2] * d[2]) / hl < 0.2) return null; const U = (p) => ((p[0] - A[0]) * d[0] + (p[2] - A[2]) * d[2]) / H, u = U(q); if (u < 0 || u > 1.05 || U(b) > 0.9) return null;
    const R0 = g.ra + (g.rb - g.ra) * Math.min(u, 1), side = Math.abs((q[0] - A[0]) * d[2] - (q[2] - A[2]) * d[0]) / hl; if (side >= R0 + wide) return null; const top = (v, m) => A[1] + d[1] * v + Math.sqrt(Math.max(0, m * m - Math.min(side, m) ** 2)) * L / hl; if (q[1] >= top(u, R0) - R0 * 0.25) return null;
    const p = mad(b, ax, r), v = Math.min(1, Math.max(0, U(p))); p[1] = Math.max(p[1], top(v, g.ra + (g.rb - g.ra) * v)); return p;
  }
  swing(c, h, s, time, f, C, pel, up) {
    const K = c.K, n = c.x.length, o = c.oo ? mad(c.oo, sub(c.o, c.oo), f) : c.o, out = qRot(pel, c.out), hits = c.kind === 'coat' ? C.legs : c.kind === 'veil' ? C.bob : c.kind === 'hair' ? [...C.head, ...C.body] : [...C.body, ...C.legs]; let b = o, R = c.R;
    const p = time * 1.7 + o[0] * 0.6 + o[2] * 0.5 + this.seed, gust = 0.55 + 0.45 * Math.sin(time * 0.43 + this.seed), wind = [Math.sin(p) * 0.5 + Math.sin(p * 2.3 + 1) * 0.25, 0.12 * Math.sin(p * 1.6), Math.cos(p * 0.8) * 0.45];
    for (let j = 0; j < n; j++) {
      const e = n > 1 ? j / (n - 1) : 1, rest = norm(qRot(R, c.l[j])), r = c.r[j] * s, goal = mad(b, rest, r), x = c.x[j], v = mul(sub(x, c.p[j]), 1 / h), k = K.k[0] + (K.k[1] - K.k[0]) * e, wob = Math.sin(p * 2.1 + c.n * 1.9 - j * 1.1) * 0.4;
      // น้ำหนักดึงเข้าหาทรงที่ห้อยอยู่ตอนยืนตรง ตัวเอียงแค่ไหนผ้าก็ยังตกลงพื้น
      const fall = norm(add(mul(DOWN, 0.35), mul(qRot(this.head, norm(c.l[j])), 0.65))), sp = len(v), a = [0, 1, 2].map((i) => (goal[i] - x[i]) * k + fall[i] * K.g * s - (v[i] - c.v[i]) * K.c - v[i] * K.air * (0.6 + 0.3 * sp / s) + (wind[i] * gust + out[i] * wob * gust) * K.air * s * (0.3 + 0.7 * e)); c.p[j] = x; let y = [0, 1, 2].map((i) => x[i] + v[i] * h + a[i] * h * h);
      // ชนร่างกาย: ดันออกเท่าที่จม และตัดความเร็วที่พุ่งเข้าหา ผ้าจึงพาดนิ่งบนต้นขาเวลานั่ง
      for (const [A, B, ra, rb] of hits) for (const m of [1, 0.6]) { const q = m === 1 ? y : mad(b, sub(y, b), m), d = sub(B, A), L = dot(d, d) || 1e-9, t = clamp(dot(sub(q, A), d) / L), g = mad(A, d, t), R0 = ra + (rb - ra) * t, w = sub(q, g), l = len(w); if (l >= R0) continue; let to = mul(w, 1 / (l || 1)); if (c.kind === 'coat' || c.kind === 'cloak') { const ax = mul(d, 1 / Math.sqrt(L)), bias = c.kind === 'coat' ? mad(out, up, 0.45) : qRot(c.R, [0, 0, -1]), z = mad(bias, ax, -dot(bias, ax)); to = norm(mad(mul(to, l / R0), norm(z), 0.8)); } const push = mul(to, R0 - l); y = add(y, push); c.p[j] = add(c.p[j], push); const vn = dot(sub(y, c.p[j]), to); if (vn < 0) c.p[j] = mad(c.p[j], to, vn); c.p[j] = mad(c.p[j], sub(y, c.p[j]), 0.06); }
      if (c.kind === 'coat') for (const g of C.lap) { const q = this.lap(y, b, r, out, g); if (q) { y = q; c.p[j] = [...q]; } }
      let d = norm(sub(y, b)); const cs = clamp(dot(d, rest), -1, 1), an = Math.acos(cs); if (an > K.max) { const q = norm(mad(d, rest, -cs)); d = add(mul(rest, Math.cos(K.max)), mul(q, Math.sin(K.max))); } y = mad(b, d, r); c.x[j] = y; R = qMul(between(rest, d), R); b = y;
    }
  }
  /** หน้า: กะพริบตา ยิ้มตาหยี ตะโกน พูด กลอกตา ตามท่าที่กำลังเล่น */
  look(dt, time) {
    const F = this.face, A = this.a, name = A.cur?.c.name || '', up = A.up?.c.name || '', any = (r) => r.test(name) || r.test(up), dead = any(/die|death|lie|sleep/i), glee = any(/cheer|dance|wave|happy/i), talk = any(/talk|interact|yes/i), hurt = any(/(^|:)(hit|knock)|_hit|blockhit|Hit_/i), war = any(/lib:a:(?!.*\.(idle|carry|brake))|attack|shoot|blast|slam|throw|spellcast|cast$/i), mv = (k, to, r) => { this[k] += (to - this[k]) * (dt > 0 ? 1 - Math.exp(-r * dt) : 1); };
    this.next -= dt; if (this.next < -0.16) { const r = Math.abs(Math.sin(time * 91.7 + this.seed)); this.next = r < 0.16 ? 0.12 : 1.4 + r * 3.2; } const bl = this.next < 0 ? 1 - Math.abs(this.next + 0.08) / 0.08 : 0, shut = dead ? 1 : hurt ? 0.9 : 0; mv('glee', glee ? 1 : 0, 9); mv('shut', shut, 16); mv('frown', war || hurt ? 1 : 0, 10);
    const c = clamp(Math.max(this.shut, bl, this.glee, this.frown * 0.2)), H = this.eyeH, op = talk ? 0.25 + 0.65 * Math.abs(Math.sin(time * 9.5 + this.seed)) * (0.55 + 0.45 * Math.sin(time * 3.1)) : war ? 0.55 : glee ? 0.85 : hurt ? 0.4 : 0; mv('say', op, 18);
    const g = Math.floor(time * 0.6 + this.seed), rx = Math.sin(g * 12.9898) * 0.5, ry = Math.sin(g * 78.233) * 0.3, [yaw] = A.look || [0, 0]; mv('gx', war || talk ? yaw * 0.6 : rx + yaw * 0.6, 14); mv('gy', war || talk ? 0 : ry, 14);
    const I = [0, 0, 0, 1], turnZ = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)]; [1, -1].forEach((sd, k) => {
      this.put(F.eye[k], I, [0, 0, c > 0.86 ? -H * 0.7 : c * H * 0.05], [1, Math.max(0.03, 1 - c), 1]); // ปิดสนิทแล้วเก็บลูกตาไว้หลังเปลือกตา
      if (F.iris[k] != null) this.put(F.iris[k], I, [clamp(this.gx, -1, 1) * H * 0.13, clamp(this.gy, -1, 1) * H * 0.08, 0]);
      // ปิดตาโค้งลง ยิ้มตาหยีโค้งขึ้น
      const cur = this.glee > 0.5 ? 1 : 1 - 1.75 * c; const dn = cur < 0 && F.lash[1 - k] != null; if (F.lash[k] != null) this.put(F.lash[k], dn ? [0, 0, 1, 0] : I, [0, -c * H * (1.18 - 0.5 * this.glee), c * H * 0.09], [1, Math.max(0.22, Math.abs(cur)), 1], dn ? F.lash[1 - k] : F.lash[k]); // โค้งลง = สลับขนตาสองข้างแล้วหมุนครึ่งรอบ ทิศผิวจึงไม่กลับด้าน
     
      if (F.brow[k] != null) this.put(F.brow[k], turnZ(sd * (this.frown * 0.3 - this.glee * 0.06)), [0, H * (0.2 * this.glee - 0.16 * this.frown - 0.12 * c * (1 - this.glee)), H * 0.05]);
    }); if (F.mouth != null) this.put(F.mouth, I, [0, 0, 0], [0.75 + 0.3 * this.say, Math.max(0.02, this.say), 1]);
  }
  /** สายธนู: มือซ้ายจับอยู่หลังคันก็ดึงตาม ปล่อยแล้วดีดกลับ */
  string(dt) {
    const J = this.m.skin.joints, i = this.nock, W = this.a.world, o = J[i].parent * 16, h = this.hl * 16 + 12, d = [W[h] - W[o + 12], W[h + 1] - W[o + 13], W[h + 2] - W[o + 14]], g = (c) => d[0] * W[o + c * 4] + d[1] * W[o + c * 4 + 1] + d[2] * W[o + c * 4 + 2], s2 = W[o] ** 2 + W[o + 1] ** 2 + W[o + 2] ** 2 || 1, l = [g(0) / s2, g(1) / s2, g(2) / s2], t = J[i].t, pull = t[2] - l[2], on = Math.abs(l[0]) < 0.13 && Math.abs(l[1]) < 0.17 && pull > 0.03 && pull < 0.5;
    if (on) { this.nz = pull; this.nv = 0; this.on = l; } else if (dt > 0) { const n = Math.ceil(dt / 0.004), e = dt / n; for (let k = 0; k < n; k++) { this.nv += (-this.nz * 9000 - this.nv * 34) * e; this.nz += this.nv * e; } this.on = null; } this.drawn = on;
    this.put(i, [0, 0, 0, 1], on ? [l[0] * 0.6, l[1] * 0.8, -this.nz] : [0, 0, -clamp(this.nz, -0.06, 0.5)]); const ar = this.m.skin.names.get('arrow'); if (ar != null) this.put(ar, [0, 0, 0, 1], null, on ? [1, 1, 1] : [0, 0, 0]);
  }
}
