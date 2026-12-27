// กองของ: วัตถุแข็งหลายสิบชิ้นทับกันแล้วถล่มจริง · แต่ละชิ้น = กลุ่มทรงกลม จึงเร็วและไม่เกี่ยวกันค้าง
// ตัวแก้แรง: ก้าวย่อย 4 ครั้งต่อเฟรม สัมผัสแบบนุ่ม + จำแรงเดิม (แนวเดียวกับ Soft Step ของ Box2D v3 เขียนใหม่ทั้งหมด)
// ชิ้นที่นิ่งจะหลับ ไม่กินเวลา · ผลเหมือนเดิมทุกครั้งเมื่อเริ่มจากค่าเดียวกัน
// const P = new Pile({ wall: [3, 3] }); P.add(id, shape(ทรงกลม), [x, y, z], q); ทุกเฟรมเรียก P.step(1 / 60) แล้วอ่าน b.p b.q
const SUB = 4, SLOP = 0.004, MARGIN = 0.03, STILL_V = 0.09, STILL_W = 0.22, STILL_T = 0.35;
/** เตรียมรูปทรง: ย้ายจุดศูนย์ถ่วงมาที่ 0 (off = จุดศูนย์ถ่วงเทียบกับโมเดล) */
export function shape(list, density = 1) {
  let M = 0; const c = [0, 0, 0]; for (const [x, y, z, r] of list) { const m = r * r * r; M += m; c[0] += x * m; c[1] += y * m; c[2] += z * m; } for (let i = 0; i < 3; i++) c[i] /= M;
  const s = list.map(([x, y, z, r]) => [x - c[0], y - c[1], z - c[2], r]), I = [0, 0, 0]; let R = 0; for (const [x, y, z, r] of s) { const m = r * r * r / M, k = 0.4 * r * r; I[0] += m * (y * y + z * z + k); I[1] += m * (x * x + z * z + k); I[2] += m * (x * x + y * y + k); R = Math.max(R, Math.hypot(x, y, z) + r); }
  const m = density * (0.35 + M * 6); return { s, n: s.length, off: c, m, im: 1 / m, ii: I.map((v) => 1 / (m * Math.max(v, 0.012))), R };
}
class Body {
  constructor(id, sh, p, q) { this.id = id; this.sh = sh; this.x = p[0]; this.y = p[1]; this.z = p[2]; this.qx = q[0]; this.qy = q[1]; this.qz = q[2]; this.qw = q[3]; this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = 0; this.sleep = false; this.still = 0; this.W = new Float64Array(sh.n * 4); this.J = new Float64Array(6); this.i = 0; this.im = sh.im; this.hit = 0; this.fit(); }
  /** ทรงกลมในพิกัดโลก + ความเฉื่อยตามการหมุน */
  fit() {
    const { qx: x, qy: y, qz: z, qw: w } = this, a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - z * w), c = 2 * (x * z + y * w), d = 2 * (x * y + z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z - x * w), g = 2 * (x * z - y * w), h = 2 * (y * z + x * w), i = 1 - 2 * (x * x + y * y), W = this.W, S = this.sh.s;
    for (let k = 0, o = 0; k < S.length; k++, o += 4) { const s = S[k]; W[o] = this.x + a * s[0] + b * s[1] + c * s[2]; W[o + 1] = this.y + d * s[0] + e * s[1] + f * s[2]; W[o + 2] = this.z + g * s[0] + h * s[1] + i * s[2]; W[o + 3] = s[3]; }
    const [p, q, r] = this.sh.ii, J = this.J; J[0] = a * a * p + b * b * q + c * c * r; J[1] = a * d * p + b * e * q + c * f * r; J[2] = a * g * p + b * h * q + c * i * r; J[3] = d * d * p + e * e * q + f * f * r; J[4] = d * g * p + e * h * q + f * i * r; J[5] = g * g * p + h * h * q + i * i * r;
  }
  get p() { return [this.x, this.y, this.z]; } get q() { return [this.qx, this.qy, this.qz, this.qw]; }
  speed() { return Math.hypot(this.vx, this.vy, this.vz); }
  push(vx, vy, vz, spin = 0) { this.sleep = false; this.still = 0; this.vx += vx; this.vy += vy; this.vz += vz; this.wx += vz * spin; this.wz -= vx * spin; }
}
const kOf = (J, rx, ry, rz, nx, ny, nz) => { const a = ry * nz - rz * ny, b = rz * nx - rx * nz, c = rx * ny - ry * nx; return a * (J[0] * a + J[1] * b + J[2] * c) + b * (J[1] * a + J[3] * b + J[4] * c) + c * (J[2] * a + J[4] * b + J[5] * c); };
const kick = (B, rx, ry, rz, x, y, z) => { B.vx += x * B.im; B.vy += y * B.im; B.vz += z * B.im; const a = ry * z - rz * y, b = rz * x - rx * z, c = rx * y - ry * x, J = B.J; B.wx += J[0] * a + J[1] * b + J[2] * c; B.wy += J[1] * a + J[3] * b + J[4] * c; B.wz += J[2] * a + J[4] * b + J[5] * c; };
export class Pile {
  /** boxes = [{ c, h }] ของแข็งนิ่ง · wall = ครึ่งความกว้างห้อง [x, z] */
  constructor({ g = -15, mu = 0.55, boxes = [], wall = null, onhit = null } = {}) { Object.assign(this, { g, mu, boxes, wall, onhit }); this.b = []; this.C = []; this.n = 0; this.mem = new Map(); this.uid = 1; this.awake = 0; this.stat = { contacts: 0 }; }
  add(id, sh, p, q = [0, 0, 0, 1], sleep = false) { const b = new Body(id, sh, p, q); b.u = this.uid++ & 1023; b.sleep = sleep; this.b.push(b); return b; }
  get(id) { return this.b.find((b) => b.id === id); }
  touch(a, b, m) { const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); if (d > a.sh.R + b.sh.R + m) return false; const A = a.W, B = b.W; for (let i = 0; i < A.length; i += 4) for (let k = 0; k < B.length; k += 4) { const x = A[i] - B[k], y = A[i + 1] - B[k + 1], z = A[i + 2] - B[k + 2], r = A[i + 3] + B[k + 3] + m; if (x * x + y * y + z * z < r * r) return true; } return false; }
  /** เอาชิ้นออก แล้วปลุกทุกชิ้นที่พิงหรือวางทับต่อกันขึ้นไป */
  remove(id) { const i = this.b.findIndex((b) => b.id === id); if (i < 0) return null; const [o] = this.b.splice(i, 1); this.free(o); return o; }
  free(o) { const seen = new Set(), st = []; for (const b of this.b) if (this.touch(o, b, 0.05)) { seen.add(b); st.push(b); } while (st.length) { const a = st.pop(); a.sleep = false; a.still = 0; for (const b of this.b) if (!seen.has(b) && b.y > a.y - 0.05 && this.touch(a, b, 0.04)) { seen.add(b); st.push(b); } } return seen.size; }
  wakeAll() { for (const b of this.b) { b.sleep = false; b.still = 0; } }
  /** ความสูงผิวบนสุดของกองที่จุด x,z */
  top(x, z, r = 0.1) { let y = 0; for (const o of this.boxes) if (Math.abs(x - o.c[0]) < o.h[0] && Math.abs(z - o.c[2]) < o.h[2]) y = Math.max(y, o.c[1] + o.h[1]); for (const b of this.b) { if (Math.hypot(b.x - x, b.z - z) > b.sh.R + r) continue; const W = b.W; for (let i = 0; i < W.length; i += 4) { const d = Math.hypot(W[i] - x, W[i + 2] - z), R = W[i + 3] + r * 0.5; if (d < R) y = Math.max(y, W[i + 1] + Math.sqrt(R * R - d * d) - r * 0.5); } } return y; }
  con(a, b, key, x, y, z, nx, ny, nz, s) {
    const c = this.C[this.n] || (this.C[this.n] = {}); this.n++; const A = a, B = b;
    c.a = a; c.b = b; c.key = key; c.nx = nx; c.ny = ny; c.nz = nz; c.s = s; c.ax = x - a.x; c.ay = y - a.y; c.az = z - a.z; let kn = A.im + kOf(A.J, c.ax, c.ay, c.az, nx, ny, nz);
    // แนวเสียดทานสองทิศตั้งฉากกับแนวชน
    let tx, ty, tz; if (Math.abs(ny) < 0.8) { const l = Math.hypot(nx, nz); tx = -nz / l; ty = 0; tz = nx / l; } else { const l = Math.hypot(ny, nz); tx = 0; ty = nz / l; tz = -ny / l; } c.tx = tx; c.ty = ty; c.tz = tz; const ux = (c.ux = ny * tz - nz * ty), uy = (c.uy = nz * tx - nx * tz), uz = (c.uz = nx * ty - ny * tx);
    let k1 = A.im + kOf(A.J, c.ax, c.ay, c.az, tx, ty, tz), k2 = A.im + kOf(A.J, c.ax, c.ay, c.az, ux, uy, uz);
    if (b) { c.bx = x - b.x; c.by = y - b.y; c.bz = z - b.z; if (!b.sleep) { kn += B.im + kOf(B.J, c.bx, c.by, c.bz, nx, ny, nz); k1 += B.im + kOf(B.J, c.bx, c.by, c.bz, tx, ty, tz); k2 += B.im + kOf(B.J, c.bx, c.by, c.bz, ux, uy, uz); } }
    c.mn = 1 / kn; c.m1 = 1 / k1; c.m2 = 1 / k2; const o = this.mem.get(key); if (o) { c.j = o[0]; c.j1 = o[1]; c.j2 = o[2]; } else c.j = c.j1 = c.j2 = 0; c.fresh = !o;
  }
  find(dt) {
    const L = this.b, n = L.length, w = this.wall; this.n = 0; this.rouse = []; for (let i = 0; i < n; i++) L[i].i = i;
    for (let i = 0; i < n; i++) {
      const a = L[i]; if (a.sleep) continue; const W = a.W, R = a.sh.R, m = MARGIN + Math.min(0.12, a.speed() * dt), K = a.u * 1048576;
      for (let k = 0, o = 0; o < W.length; k++, o += 4) { const x = W[o], y = W[o + 1], z = W[o + 2], r = W[o + 3]; if (y - r < m) this.con(a, null, K + k, x, y - r, z, 0, 1, 0, y - r); if (w) { if (x + r > w[0] - m) this.con(a, null, K + 32 + k, x + r, y, z, -1, 0, 0, w[0] - x - r); if (x - r < m - w[0]) this.con(a, null, K + 64 + k, x - r, y, z, 1, 0, 0, x - r + w[0]); if (z + r > w[1] - m) this.con(a, null, K + 96 + k, x, y, z + r, 0, 0, -1, w[1] - z - r); if (z - r < m - w[1]) this.con(a, null, K + 128 + k, x, y, z - r, 0, 0, 1, z - r + w[1]); } }
      for (let q = 0; q < this.boxes.length; q++) { const { c, h } = this.boxes[q]; if (Math.abs(a.x - c[0]) > h[0] + R + m || Math.abs(a.y - c[1]) > h[1] + R + m || Math.abs(a.z - c[2]) > h[2] + R + m) continue;
        for (let k = 0, o = 0; o < W.length; k++, o += 4) { const dx = W[o] - c[0], dy = W[o + 1] - c[1], dz = W[o + 2] - c[2], r = W[o + 3], cx = Math.max(-h[0], Math.min(h[0], dx)), cy = Math.max(-h[1], Math.min(h[1], dy)), cz = Math.max(-h[2], Math.min(h[2], dz)); let nx = dx - cx, ny = dy - cy, nz = dz - cz, d = Math.hypot(nx, ny, nz); if (d > r + m) continue;
          if (d > 1e-6) { nx /= d; ny /= d; nz /= d; } else { const ex = h[0] - Math.abs(dx), ey = h[1] - dy, ez = h[2] - Math.abs(dz); nx = ny = nz = 0; if (ey <= ex && ey <= ez) { ny = 1; d = -ey; } else if (ex < ez) { nx = Math.sign(dx) || 1; d = -ex; } else { nz = Math.sign(dz) || 1; d = -ez; } }
          this.con(a, null, K + 256 + q * 32 + k, W[o] - nx * r, W[o + 1] - ny * r, W[o + 2] - nz * r, nx, ny, nz, d - r); } }
    }
    for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
      let a = L[i], b = L[k]; if (a.sleep && b.sleep) continue; const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, m = MARGIN + Math.min(0.12, (a.speed() + b.speed()) * dt), R = a.sh.R + b.sh.R + m; if (dx * dx + dy * dy + dz * dz > R * R) continue; if (a.sleep) { const t = a; a = b; b = t; }
      const A = a.W, B = b.W, K = (a.u * 1024 + b.u + 1) * 1024 + 2 ** 31; let met = false;
      for (let p = 0, o = 0; o < A.length; p++, o += 4) for (let q = 0, e = 0; e < B.length; q++, e += 4) { let nx = A[o] - B[e], ny = A[o + 1] - B[e + 1], nz = A[o + 2] - B[e + 2]; const r = A[o + 3] + B[e + 3], d2 = nx * nx + ny * ny + nz * nz; if (d2 > (r + m) * (r + m)) continue; let d = Math.sqrt(d2); if (d < 1e-6) { nx = 0; ny = 1; nz = 0; d = 1e-6; } else { nx /= d; ny /= d; nz /= d; } const s = d - r, t = B[e + 3] + s / 2; met = met || s < 0.01; this.con(a, b, K + p * 32 + q, B[e] + nx * t, B[e + 1] + ny * t, B[e + 2] + nz * t, nx, ny, nz, s); }
      if (met && b.sleep && a.speed() > 0.35) this.rouse.push(b); // ปลุกหลังจบก้าว: แรงของก้าวนี้คิดโดยถือว่า b อยู่นิ่ง ถ้าปลุกทันทีแรงจะเกินจนกองระเบิด
    }
  }
  step(dt = 1 / 60) {
    const L = this.b; let up = 0; for (const b of L) if (!b.sleep) up++; this.awake = up; if (!up) { this.n = 0; this.stat.contacts = 0; return 0; }
    this.find(dt); const N = this.n, C = this.C, h = dt / SUB, om = 6.2832 * 55, a1 = 20 + h * om, a2 = h * om * a1, a3 = 1 / (1 + a2), rate = om / a1, ms = a2 * a3, mu = this.mu;
    for (let i = 0; i < N; i++) { const c = C[i], a = c.a, b = c.b; if (!c.fresh) continue; const vn = this.vn(c); c.v0 = vn; if (this.onhit && vn < -0.9 && c.s < 0.03) { const t = -vn; if (t > a.hit) a.hit = t; if (b && t > b.hit) b.hit = t; } }
    for (let s = 0; s < SUB; s++) {
      const dl = 1 / (1 + 0.25 * h), da = 1 / (1 + 1.6 * h); for (const b of L) if (!b.sleep) { b.vy += this.g * h; b.vx *= dl; b.vy *= dl; b.vz *= dl; b.wx *= da; b.wy *= da; b.wz *= da; }
      for (let i = 0; i < N; i++) { const c = C[i], x = c.nx * c.j + c.tx * c.j1 + c.ux * c.j2, y = c.ny * c.j + c.ty * c.j1 + c.uy * c.j2, z = c.nz * c.j + c.tz * c.j1 + c.uz * c.j2; kick(c.a, c.ax, c.ay, c.az, x, y, z); if (c.b && !c.b.sleep) kick(c.b, c.bx, c.by, c.bz, -x, -y, -z); }
      this.solve(N, h, rate, ms, a3, mu, true);
      for (const b of L) if (!b.sleep) { b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; const { wx, wy, wz, qx, qy, qz, qw } = b, k = h / 2; let x = qx + k * (wx * qw + wy * qz - wz * qy), y = qy + k * (wy * qw + wz * qx - wx * qz), z = qz + k * (wz * qw + wx * qy - wy * qx), w = qw - k * (wx * qx + wy * qy + wz * qz); const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); b.qx = x * l; b.qy = y * l; b.qz = z * l; b.qw = w * l; }
      for (let i = 0; i < N; i++) C[i].s += this.vn(C[i]) * h;
      this.solve(N, h, 0, 1, 0, mu, false);
    }
    // เด้งนิดเดียวตอนกระแทกแรง
    for (let i = 0; i < N; i++) { const c = C[i]; if (!c.fresh || !(c.v0 < -1.6) || c.j <= 0) continue; const v = this.vn(c), t = -c.v0 * 0.16 - v; if (t > 0) { const j = t * c.mn * 0.5; kick(c.a, c.ax, c.ay, c.az, c.nx * j, c.ny * j, c.nz * j); if (c.b && !c.b.sleep) kick(c.b, c.bx, c.by, c.bz, -c.nx * j, -c.ny * j, -c.nz * j); } }
    this.mem.clear(); for (let i = 0; i < N; i++) { const c = C[i]; if (c.j > 0) this.mem.set(c.key, [c.j, c.j1, c.j2]); } this.stat.contacts = N;
    const w = this.wall; for (const b of L) { if (b.sleep) continue; const v = Math.hypot(b.vx, b.vy, b.vz); if (v > 14) { const k = 14 / v; b.vx *= k; b.vy *= k; b.vz *= k; } const u = Math.hypot(b.wx, b.wy, b.wz); if (u > 18) { const k = 18 / u; b.wx *= k; b.wy *= k; b.wz *= k; } if (w) { b.x = Math.max(-w[0] + 0.1, Math.min(w[0] - 0.1, b.x)); b.z = Math.max(-w[1] + 0.1, Math.min(w[1] - 0.1, b.z)); } if (b.y < 0.03) { b.y = 0.03; b.vy = Math.max(0, b.vy); } b.fit(); if (b.hit) { this.onhit?.(b, b.hit); b.hit = 0; }
      if (v < STILL_V && u < STILL_W) { b.still += dt; if (b.still > STILL_T) { b.sleep = true; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; } } else b.still = Math.max(0, b.still - dt * 2); }
    for (const b of this.rouse) { b.sleep = false; b.still = 0; }
    return up;
  }
  vn(c) { const a = c.a, b = c.b; let x = a.vx + a.wy * c.az - a.wz * c.ay, y = a.vy + a.wz * c.ax - a.wx * c.az, z = a.vz + a.wx * c.ay - a.wy * c.ax; if (b) { x -= b.vx + b.wy * c.bz - b.wz * c.by; y -= b.vy + b.wz * c.bx - b.wx * c.bz; z -= b.vz + b.wx * c.by - b.wy * c.bx; } return x * c.nx + y * c.ny + z * c.nz; }
  solve(N, h, rate, ms, is, mu, soft) {
    const C = this.C; for (let i = 0; i < N; i++) {
      const c = C[i], a = c.a, b = c.b, B = b && !b.sleep ? b : null; let x = a.vx + a.wy * c.az - a.wz * c.ay, y = a.vy + a.wz * c.ax - a.wx * c.az, z = a.vz + a.wx * c.ay - a.wy * c.ax; if (B) { x -= B.vx + B.wy * c.bz - B.wz * c.by; y -= B.vy + B.wz * c.bx - B.wx * c.bz; z -= B.vz + B.wx * c.by - B.wy * c.bx; }
      const lim = mu * c.j; let d = -(x * c.tx + y * c.ty + z * c.tz) * c.m1, o = c.j1; c.j1 = Math.max(-lim, Math.min(lim, o + d)); const d1 = c.j1 - o; d = -(x * c.ux + y * c.uy + z * c.uz) * c.m2; o = c.j2; c.j2 = Math.max(-lim, Math.min(lim, o + d)); const d2 = c.j2 - o;
      let vn = x * c.nx + y * c.ny + z * c.nz, bias = 0, m = 1, k = 0; if (c.s > 0) bias = c.s / h; else if (soft) { bias = Math.max(rate * Math.min(0, c.s + SLOP), -3); m = ms; k = is; }
      d = -c.mn * m * (vn + bias) - k * c.j; o = c.j; c.j = Math.max(0, o + d); d = c.j - o; const X = c.nx * d + c.tx * d1 + c.ux * d2, Y = c.ny * d + c.ty * d1 + c.uy * d2, Z = c.nz * d + c.tz * d1 + c.uz * d2; kick(a, c.ax, c.ay, c.az, X, Y, Z); if (B) kick(B, c.bx, c.by, c.bz, -X, -Y, -Z);
    }
  }
}
