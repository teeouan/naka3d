// ฟิสิกส์: พื้นแบบ heightfield + โมเดลจริง (BVH ต่อโมเดล) + กล่อง/ถังที่ล้มกลิ้งได้ + ตัวละครแคปซูล + ยิงเส้นหาจุดชน
import { add, sub, mul, mad, dot, cross, len, norm, qRot, qConj, qMul, qNorm, clamp } from './math.js';

// ---------- BVH ของสามเหลี่ยม ----------
export class BVH {
  constructor(pos, idx) {
    const n = idx.length / 3; this.n = n; this.tri = new Float32Array(n * 9);
    const cen = new Float32Array(n * 3), order = new Uint32Array(n);
    for (let i = 0; i < n; i++) { order[i] = i; for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) { const v = pos[idx[i * 3 + k] * 3 + c]; this.tri[i * 9 + k * 3 + c] = v; cen[i * 3 + c] += v / 3; } }
    this.nodes = []; // [minx..maxz, start, count] ถ้า count=0 → start คือลูกซ้าย ลูกขวาอยู่ใน right
    const build = (s, e) => {
      const nd = { a: [1e9, 1e9, 1e9], b: [-1e9, -1e9, -1e9], s, c: e - s, l: -1, r: -1 }, id = this.nodes.push(nd) - 1, ca = [1e9, 1e9, 1e9], cb = [-1e9, -1e9, -1e9];
      for (let i = s; i < e; i++) { const t = order[i]; for (let k = 0; k < 9; k++) { const v = this.tri[t * 9 + k], c = k % 3; if (v < nd.a[c]) nd.a[c] = v; if (v > nd.b[c]) nd.b[c] = v; } for (let c = 0; c < 3; c++) { const v = cen[t * 3 + c]; if (v < ca[c]) ca[c] = v; if (v > cb[c]) cb[c] = v; } }
      if (e - s > 4) {
        const d = [0, 1, 2].map((c) => cb[c] - ca[c]), ax = d[0] > d[1] ? (d[0] > d[2] ? 0 : 2) : d[1] > d[2] ? 1 : 2;
        if (d[ax] > 1e-6) { const sub = Array.from(order.subarray(s, e)).sort((x, y) => cen[x * 3 + ax] - cen[y * 3 + ax]); order.set(sub, s); const m = (s + e) >> 1; nd.c = 0; nd.l = build(s, m); nd.r = build(m, e); }
      }
      return id;
    };
    if (n) build(0, n); this.order = order;
  }
  /** จุดที่ลึกที่สุดระหว่างทรงกลมกับ mesh (พิกัดของวัตถุ คูณสเกล s แล้ว) */
  sphere(p, r, s, best) {
    const st = [0], T = this.tri; if (!this.n) return best;
    while (st.length) {
      const nd = this.nodes[st.pop()]; let d2 = 0;
      for (let c = 0; c < 3; c++) { const a = nd.a[c] * s[c], b = nd.b[c] * s[c], v = p[c] < a ? a - p[c] : p[c] > b ? p[c] - b : 0; d2 += v * v; }
      if (d2 > r * r) continue;
      if (nd.c === 0) { st.push(nd.l, nd.r); continue; }
      for (let i = nd.s; i < nd.s + nd.c; i++) {
        const o = this.order[i] * 9, A = [T[o] * s[0], T[o + 1] * s[1], T[o + 2] * s[2]], B = [T[o + 3] * s[0], T[o + 4] * s[1], T[o + 5] * s[2]], C = [T[o + 6] * s[0], T[o + 7] * s[1], T[o + 8] * s[2]];
        const q = closest(p, A, B, C), d = sub(p, q), l = len(d); if (l >= r) continue;
        const dep = r - l; if (best && dep <= best.d) continue;
        let n = l > 1e-5 ? mul(d, 1 / l) : norm(cross(sub(B, A), sub(C, A)));
        best = { d: dep, n, p: q };
      }
    }
    return best;
  }
  ray(o, d, s, max) {
    if (!this.n) return null; const st = [0], T = this.tri, inv = [1 / d[0], 1 / d[1], 1 / d[2]]; let hit = null;
    while (st.length) {
      const nd = this.nodes[st.pop()]; let t0 = 0, t1 = max;
      for (let c = 0; c < 3; c++) { let a = (nd.a[c] * s[c] - o[c]) * inv[c], b = (nd.b[c] * s[c] - o[c]) * inv[c]; if (a > b) { const x = a; a = b; b = x; } if (a > t0) t0 = a; if (b < t1) t1 = b; }
      if (!(t0 <= t1 + 1e-6)) continue;
      if (nd.c === 0) { st.push(nd.l, nd.r); continue; }
      for (let i = nd.s; i < nd.s + nd.c; i++) {
        const q = this.order[i] * 9, ax = T[q] * s[0], ay = T[q + 1] * s[1], az = T[q + 2] * s[2], e1x = T[q + 3] * s[0] - ax, e1y = T[q + 4] * s[1] - ay, e1z = T[q + 5] * s[2] - az, e2x = T[q + 6] * s[0] - ax, e2y = T[q + 7] * s[1] - ay, e2z = T[q + 8] * s[2] - az;
        const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-10) continue;
        const f = 1 / det, tx = o[0] - ax, ty = o[1] - ay, tz = o[2] - az, u = (tx * px + ty * py + tz * pz) * f; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * f; if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * f; if (t < 0 || t > max) continue;
        max = t; let n = norm([e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x]); if (dot(n, d) > 0) n = mul(n, -1); hit = { t, n };
      }
    }
    return hit;
  }
}
function closest(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return mad(a, ab, d1 / (d1 - d3 || 1));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return mad(a, ac, d2 / (d2 - d6 || 1));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return mad(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6 || 1));
  const k = 1 / (va + vb + vc || 1); return [a[0] + ab[0] * vb * k + ac[0] * vc * k, a[1] + ab[1] * vb * k + ac[1] * vc * k, a[2] + ab[2] * vb * k + ac[2] * vc * k];
}

const CELL = 8;
export class Physics {
  constructor() { this.g = -22; this.terrain = null; this.clear(); }
  clear() { this.cols = new Set(); this.grid = new Map(); this.movers = new Set(); this.bodies = []; }
  // ---------- วัตถุนิ่ง / แท่นเคลื่อนที่ ----------
  /** col = {ent, bvh, p, q, s, b(ขอบเขตของโมเดล), mover} */
  add(col) { this.cols.add(col); col.v = [0, 0, 0]; this.fit(col); if (col.mover) this.movers.add(col); else this.cells(col, (k) => { let l = this.grid.get(k); if (!l) this.grid.set(k, (l = new Set())); l.add(col); }); return col; }
  remove(col) { if (!this.cols.delete(col)) return; this.movers.delete(col); if (!col.mover) this.cells(col, (k) => this.grid.get(k)?.delete(col)); }
  fit(col) { const { min, max } = col.b, c = [0, 1, 2].map((i) => (min[i] + max[i]) / 2 * col.s[i]), h = [0, 1, 2].map((i) => Math.abs((max[i] - min[i]) / 2 * col.s[i])); col.c = add(col.p, qRot(col.q, c)); col.r = Math.hypot(...h); col.iq = qConj(col.q); }
  cells(col, f) { const a = Math.floor((col.c[0] - col.r) / CELL), b = Math.floor((col.c[0] + col.r) / CELL), c = Math.floor((col.c[2] - col.r) / CELL), d = Math.floor((col.c[2] + col.r) / CELL); for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) f(x * 4096 + z); }
  near(p, r, f) {
    const a = Math.floor((p[0] - r) / CELL), b = Math.floor((p[0] + r) / CELL), c = Math.floor((p[2] - r) / CELL), d = Math.floor((p[2] + r) / CELL), seen = a === b && c === d ? null : new Set();
    for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) { const l = this.grid.get(x * 4096 + z); if (l) for (const o of l) { if (seen) { if (seen.has(o)) continue; seen.add(o); } if (Math.hypot(p[0] - o.c[0], p[1] - o.c[1], p[2] - o.c[2]) < r + o.r) f(o); } }
    for (const o of this.movers) if (Math.hypot(p[0] - o.c[0], p[1] - o.c[1], p[2] - o.c[2]) < r + o.r) f(o);
  }
  height(x, z) { return this.terrain ? this.terrain.height(x, z) : -1e3; }
  sphere(p, r) {
    let best = null;
    this.near(p, r, (o) => { const h = o.bvh.sphere(qRot(o.iq, sub(p, o.p)), r, o.s, null); if (h && (!best || h.d > best.d)) best = { d: h.d, n: qRot(o.q, h.n), p: add(o.p, qRot(o.q, h.p)), col: o }; });
    return best;
  }
  /** ยิงเส้นหาจุดชนแรก คืน {t, n, p, col|body|terrain} */
  ray(o, d, max = 200, { terrain = true, bodies = false, filter = null } = {}) {
    let best = null; const tryCol = (c) => {
      if (filter && !filter(c)) return; const m = sub(c.c, o), tca = dot(m, d); if (tca < -c.r || tca - c.r > max || dot(m, m) - tca * tca > c.r * c.r) return;
      const h = c.bvh.ray(qRot(c.iq, sub(o, c.p)), qRot(c.iq, d), c.s, max); if (h) { max = h.t; best = { t: h.t, n: qRot(c.q, h.n), col: c }; }
    };
    if (max < 12) this.near(mad(o, d, max / 2), max / 2, tryCol); else for (const c of this.cols) tryCol(c);
    if (bodies) for (const b of this.bodies) { const h = b.ray(o, d, max); if (h) { max = h.t; best = { ...h, body: b }; } }
    if (terrain && this.terrain) { const h = this.terrain.ray(o, d, max); if (h != null) { max = h; const q = mad(o, d, h); best = { t: h, n: this.terrain.normal(q[0], q[2]), terrain: true }; } }
    if (best) best.p = mad(o, d, best.t); return best;
  }
  // ---------- ก้าวเวลา ----------
  step(dt) { const n = 2, h = dt / n; for (let i = 0; i < n; i++) this.solve(h); }
  solve(h) {
    const cons = [];
    for (const b of this.bodies) {
      if (b.sleep) continue;
      b.v[1] += this.g * h; b.v = mul(b.v, 1 - 0.15 * h); b.w = mul(b.w, 1 - 0.9 * h); b.sync();
      if (b.p[1] < -30) { b.p = [...b.home]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; }
      for (const l of b.hull) {
        const r = qRot(b.q, l), p = add(b.p, r), g = this.height(p[0], p[2]);
        if (p[1] < g) { const n = this.terrain.normal(p[0], p[2]); cons.push(con(b, null, p, n, (g - p[1]) * n[1])); }
        const L = len(r); let hit = null;
        this.near(b.p, L, (o) => { const q = o.bvh.ray(qRot(o.iq, sub(b.p, o.p)), qRot(o.iq, mul(r, 1 / L)), o.s, L); if (q && (!hit || q.t < hit.t)) hit = { t: q.t, n: qRot(o.q, q.n), o }; });
        // ชนขอบเตี้ย (ไม่เกิน 16 ซม.) ให้ปีนขึ้นแทนที่จะติด: เหนือขอบต้องโล่ง และมีหน้าบนรองรับ
        if (hit && Math.abs(hit.n[1]) < 0.5 && r[1] < -0.1) {
          const o = hit.o, up = [p[0], p[1] + 0.16, p[2]], v = sub(up, b.p), l = len(v);
          if (!o.bvh.ray(qRot(o.iq, sub(b.p, o.p)), qRot(o.iq, mul(v, 1 / l)), o.s, l)) { const q = o.bvh.ray(qRot(o.iq, sub(up, o.p)), qRot(o.iq, [0, -1, 0]), o.s, 0.16), n = q && qRot(o.q, q.n); if (n && n[1] > 0.7) { cons.push(con(b, null, p, n, Math.min(0.05, 0.16 - q.t), o.v)); continue; } }
        }
        if (hit) cons.push(con(b, null, p, hit.n, -dot(mul(r, 1 - hit.t / L), hit.n), hit.o.v));
      }
    }
    for (let i = 0; i < this.bodies.length; i++) for (let k = 0; k < this.bodies.length; k++) {
      if (i === k) continue; const a = this.bodies[i], b = this.bodies[k]; if (a.sleep && b.sleep) continue; if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) > a.r + b.r) continue;
      for (const l of a.hull) { const p = add(a.p, qRot(a.q, l)), q = b.inside(p); if (q) { if (b.sleep && len(a.v) > 0.6) b.wake(); if (a.sleep && len(b.v) > 0.6) a.wake(); cons.push(con(a, b, p, q.n, q.d)); } }
    }
    for (let it = 0; it < 8; it++) for (const c of cons) {
      const { a, b, n, ra, rb } = c, vb = b ? add(b.v, cross(b.w, rb)) : c.sv, rel = () => sub(add(a.v, cross(a.w, ra)), vb), vr = rel(), vn = dot(vr, n);
      let j = (-vn + c.bias / h * 0.18) / c.kn; const o = c.jn; c.jn = Math.max(0, o + j); j = c.jn - o; hitBody(a, ra, n, j); if (b && !b.sleep) hitBody(b, rb, n, -j);
      const vt = rel(), t = mad(vt, n, -dot(vt, n)), tl = len(t); if (tl > 1e-4) { const d = mul(t, 1 / tl), k = eff(a, ra, d) + (b && !b.sleep ? eff(b, rb, d) : 0), jt = Math.min(tl / k, c.jn * 0.4); hitBody(a, ra, d, -jt); if (b && !b.sleep) hitBody(b, rb, d, jt); }
    }
    for (const b of this.bodies) {
      if (b.sleep) continue; b.p = mad(b.p, b.v, h); const w = b.w, q = qMul([w[0], w[1], w[2], 0], b.q); b.q = qNorm([b.q[0] + q[0] * h / 2, b.q[1] + q[1] * h / 2, b.q[2] + q[2] * h / 2, b.q[3] + q[3] * h / 2]);
      if (len(b.v) < 0.22 && len(b.w) < 0.3) { b.still += h; if (b.still > 0.5) { b.sleep = true; b.v = [0, 0, 0]; b.w = [0, 0, 0]; } } else b.still = 0;
    }
  }
}
const eff = (b, r, n) => b.im + dot(cross(b.invI(cross(r, n)), r), n);
const con = (a, b, p, n, d, sv = [0, 0, 0]) => { const ra = sub(p, a.p), rb = b ? sub(p, b.p) : null; return { a, b, n, ra, rb, sv, bias: Math.max(0, Math.min(d - 0.012, 0.12)), jn: 0, kn: eff(a, ra, n) + (b && !b.sleep ? eff(b, rb, n) : 0) }; };
const hitBody = (b, r, n, j) => { b.v = mad(b.v, n, j * b.im); b.w = add(b.w, b.invI(cross(r, mul(n, j)))); };

/** วัตถุที่โดนแรงได้ kind: 'box' | 'barrel' · c = จุดกึ่งกลางเทียบกับจุดอ้างอิงของโมเดล */
export class Body {
  constructor(ent, half, c, mass = 20, kind = 'box') {
    Object.assign(this, { ent, h: half, off: c, kind }); this.im = 1 / mass; this.r = len(half); this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.q = [...ent.q]; this.p = add(ent.p, qRot(this.q, c)); this.home = [...this.p]; this.sleep = false; this.still = 0; const [x, y, z] = half;
    this.ii = [3 / (mass * (y * y + z * z)), 3 / (mass * (x * x + z * z)), 3 / (mass * (x * x + y * y))]; this.hull = [];
    if (kind === 'barrel') for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; for (const s of [-1, 1]) this.hull.push([Math.cos(a) * x * 0.94, s * y, Math.sin(a) * z * 0.94]); }
    else for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) this.hull.push([a * x, b * y, d * z]);
    this.sync();
  }
  sync() { this.iq = qConj(this.q); }
  invI(v) { const l = qRot(this.iq, v); return qRot(this.q, [l[0] * this.ii[0], l[1] * this.ii[1], l[2] * this.ii[2]]); }
  wake() { this.sleep = false; this.still = 0; }
  push(p, imp) { this.wake(); this.sync(); hitBody(this, sub(p, this.p), norm(imp), len(imp)); }
  inside(p) {
    const l = qRot(this.iq, sub(p, this.p)); let bd = 1e9, bn = null;
    for (let c = 0; c < 3; c++) { const d = this.h[c] - Math.abs(l[c]); if (d < 0) return null; if (d < bd) { bd = d; bn = [0, 0, 0]; bn[c] = l[c] < 0 ? -1 : 1; } }
    return { d: bd, n: qRot(this.q, bn) };
  }
  sphere(p, r) {
    const iq = qConj(this.q), l = qRot(iq, sub(p, this.p)), q = l.map((v, i) => clamp(v, -this.h[i], this.h[i])), d = sub(l, q), L = len(d);
    if (L >= r) return null; if (L < 1e-5) { this.iq = iq; const k = this.inside(p); return k ? { d: k.d + r, n: k.n, p } : null; }
    return { d: r - L, n: qRot(this.q, mul(d, 1 / L)), p: add(this.p, qRot(this.q, q)) };
  }
  ray(o, d, max) {
    const iq = qConj(this.q), a = qRot(iq, sub(o, this.p)), b = qRot(iq, d); let t0 = 0, t1 = max, ax = -1;
    for (let c = 0; c < 3; c++) { let x = (-this.h[c] - a[c]) / b[c], y = (this.h[c] - a[c]) / b[c]; if (x > y) [x, y] = [y, x]; if (x > t0) { t0 = x; ax = c; } if (y < t1) t1 = y; }
    if (!(t0 <= t1) || ax < 0) return null; const n = [0, 0, 0]; n[ax] = b[ax] > 0 ? -1 : 1; return { t: t0, n: qRot(this.q, n) };
  }
  write() { this.ent.q = [...this.q]; this.ent.p = sub(this.p, qRot(this.q, this.off)); this.ent.dirty = true; }
}

/** ตัวละครแบบแคปซูล เดิน ขึ้นบันได กระโดด ไหลตามผนัง ยืนบนแท่นเคลื่อนที่ */
export class Character {
  constructor(phys, p, { r = 0.36, h = 1.7, step = 0.5 } = {}) { Object.assign(this, { phys, r, h, stepH: step }); this.p = [...p]; this.v = [0, 0, 0]; this.ground = false; this.gn = [0, 1, 0]; this.on = null; this.air = 0; }
  overlap() {
    let best = null; const { p, r, h } = this;
    for (const y of [r, h / 2, h - r]) {
      const c = [p[0], p[1] + y, p[2]], k = this.phys.sphere(c, r); if (k && (!best || k.d > best.d)) best = k;
      for (const b of this.phys.bodies) { if (Math.hypot(b.p[0] - c[0], b.p[1] - c[1], b.p[2] - c[2]) > b.r + r) continue; const q = b.sphere(c, r); if (q && (!best || q.d > best.d)) best = { ...q, body: b }; }
    }
    return best;
  }
  move(dt, wish) {
    const P = this.phys;
    if (this.on && this.ground) this.p = mad(this.p, this.on.v, dt); // ติดไปกับแท่น
    this.v[0] = wish[0]; this.v[2] = wish[2]; this.v[1] = Math.max(this.v[1] + P.g * dt, -40);
    const was = this.ground, rising = this.v[1] > 0.5, d = mul(this.v, dt), n = Math.max(1, Math.ceil(len(d) / (this.r * 0.5))); this.ground = false; this.on = null; let wall = null;
    for (let i = 0; i < n; i++) {
      this.p = mad(this.p, d, 1 / n);
      for (let k = 0; k < 6; k++) {
        const c = this.overlap(); if (!c || c.d < 1e-4) break;
        if (c.body && Math.abs(c.n[1]) < 0.6) { const sp = Math.hypot(wish[0], wish[2]); if (sp > 0.5) { c.body.wake(); c.body.sync(); const vn = -dot(c.body.v, c.n), want = Math.min(sp, 2.6); if (vn < want) c.body.push(c.p, mul(c.n, -(want - vn) / c.body.im * 0.3)); } }
        this.p = mad(this.p, c.n, c.d + 1e-4);
        if (c.n[1] > 0.62) { this.ground = true; this.gn = c.n; this.on = c.col?.mover ? c.col : null; this.surf = c.col?.ent || c.body?.ent; if (this.v[1] < 0) { this.v[1] = 0; d[1] = 0; } }
        else if (c.n[1] < -0.5) { if (this.v[1] > 0) { this.v[1] = 0; d[1] = 0; } }
        else wall = c.n;
      }
      const g = P.height(this.p[0], this.p[2]); if (this.p[1] <= g) { const tn = P.terrain.normal(this.p[0], this.p[2]); this.p[1] = g; this.gn = tn; this.surf = null; if (this.v[1] < 0) { this.v[1] = 0; d[1] = 0; } if (tn[1] > 0.55) this.ground = true; else { this.p[0] += tn[0] * 0.05; this.p[2] += tn[2] * 0.05; wall ||= tn; } }
    }
    // ก้าวขึ้นขั้นบันได/ขอบเตี้ย
    const sp = Math.hypot(wish[0], wish[2]);
    if (wall && was && !rising && sp > 0.3) {
      const f = [wish[0] / sp, 0, wish[2] / sp], o = [this.p[0] + f[0] * (this.r + 0.14), this.p[1] + this.stepH + 0.05, this.p[2] + f[2] * (this.r + 0.14)], h = P.ray(o, [0, -1, 0], this.stepH + 0.05, { bodies: true });
      if (h && h.n[1] > 0.7) { const up = this.stepH + 0.05 - h.t; if (up > 0.03) { const old = this.p; this.p = [old[0] + f[0] * 0.1, old[1] + up + 0.02, old[2] + f[2] * 0.1]; const c = this.overlap(); if (c && c.d > 0.06 && c.n[1] < 0.6) this.p = old; else { this.ground = true; this.v[1] = 0; } } }
    }
    // เกาะพื้นตอนเดินลงเนิน
    if (was && !this.ground && !rising) { const h = P.ray([this.p[0], this.p[1] + 0.3, this.p[2]], [0, -1, 0], 0.3 + 0.4, { bodies: true }); if (h && h.n[1] > 0.6) { this.p[1] = h.p[1]; this.ground = true; this.v[1] = 0; this.on = h.col?.mover ? h.col : null; } }
    this.air = this.ground ? 0 : this.air + dt;
  }
}
