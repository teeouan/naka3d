// เล่นอนิเมชันกระดูก: ผสมท่าเก่า→ใหม่ (crossfade) และแยกชั้นครึ่งตัวบนได้
import { mTRS, mMulTo, qSlerpTo, qMul, qAxis, qRot, qNorm, clamp, damp, sub, mad, dot, cross, norm, len } from './math.js';
import { CORE } from './core.js';

export class Animator {
  constructor(model, clips = model.clips) {
    this.model = model; this.clips = clips; this.scale = model.scale;
    const n = model.skin.joints.length; this.n = n;
    this.pose = new Float32Array(n * 10); this.t = this.pose.subarray(0, n * 3); this.r = this.pose.subarray(n * 3, n * 7); this.s = this.pose.subarray(n * 7);
    this.world = new Float32Array(n * 16); this.local = new Float32Array(16); this.pal = new Float32Array(model.skin.pal.length * 16);
    this.cur = null; this.prev = null; this.fade = 1; this.fadeT = 0.15; this.up = null; this.upW = 0; this.bound = new Map();
    this.root = mTRS([0, model.lift || 0, 0], [0, 0, 0, 1], [this.scale * (model.bulk || 1), this.scale, this.scale * (model.bulk || 1)]);
    this.hold = null; this.holdW = 0; this.look = [0, 0]; this.capeA = 0; this.capeV = 0; this.capeZ = 0; const N = model.skin.names; this.iH = N.get('head') ?? N.get('Head'); this.iS = N.get('spine') ?? N.get('spine_02'); this.iC2 = [N.get('cape2'), N.get('cape3')].filter((x) => x != null); this.iC = model.skin.names.get('cape');
    this.legs = ['l', 'r'].map((s) => this.leg(s)).filter(Boolean); this.drop = 0;
    this.extra = model.extra?.(this) || null; this.aim = null; this.iAim = N.get('spine_01'); this.upper = this.mask(N.has('spine') ? 'spine' : 'spine_01');
  }
  mask(from) { const J = this.model.skin.joints, i = this.model.skin.names.get(from), m = new Uint8Array(J.length); if (i == null) return m; J.forEach((x, k) => { m[k] = k === i || (x.parent >= 0 && m[x.parent]) ? 1 : 0; }); return m; }
  /** ขาหนึ่งข้าง: ต้นขา แข้ง เท้า และกระดูกที่ห้อยอยู่ใต้แต่ละท่อน */
  leg(s) { const J = this.model.skin.joints, N = this.model.skin.names, g = (...l) => l.map((k) => N.get(k)).find((i) => i != null), u = g('upperleg.' + s, 'thigh_' + s), l = g('lowerleg.' + s, 'calf_' + s), f = g('foot.' + s, 'foot_' + s); if (u == null || l == null || f == null) return null; const under = (r) => J.map((_, i) => i).filter((i) => { for (let k = i; k >= 0; k = J[k].parent) if (k === r) return true; return false; }); return { u, l, f, U: under(u), L: under(l), F: under(f), g: 0, on: false }; }
  bind(name) {
    if (this.bound.has(name)) return this.bound.get(name);
    const c = this.clips[name]; if (!c) return null;
    const ch = []; for (const k of c.ch) { const j = this.model.skin.names.get(k.node); if (j != null) ch.push({ j, k: 0, ...k }); }
    const b = { name, dur: c.dur, ch, src: c }; this.bound.set(name, b); return b;
  }
  /** เล่นท่า: loop วนซ้ำ, speed ความเร็ว, fade เวลาผสม, force เริ่มใหม่แม้เป็นท่าเดิม */
  play(name, { loop = true, speed = 1, fade = 0.16, force = false, at = 0 } = {}) {
    if (this.cur && this.cur.c.name === name && !force) { this.cur.speed = speed; return this.cur; }
    const c = this.bind(name); if (!c) return null;
    this.prev = this.cur; this.fade = this.prev ? 0 : 1; this.fadeT = Math.max(fade, 0.001);
    return (this.cur = { c, t: at, loop, speed, done: false });
  }
  playUpper(name, { speed = 1, fade = 0.1 } = {}) { const c = this.bind(name); if (c) this.up = { c, t: 0, speed, loop: false, done: false, fade }; return this.up; }
  /** ท่าครึ่งตัวบนค้างไว้ (ยกโล่ เล็ง) ส่ง null เพื่อเลิก */
  keep(name) { if (name) { if (this.hold?.c.name !== name) { const c = this.bind(name); if (c) this.hold = { c, t: 0, speed: 1, loop: true }; } this.holdOn = !!this.hold; } else this.holdOn = false; }
  /** ผ้าคลุม: สปริงตามความเร็วเดินหน้า ความเร็วขึ้นลง และการหันตัว */
  sway(fwd, up, turn, dt) { if (this.iC == null || dt <= 0) return; const d = Math.min(dt, 0.05), want = Math.max(0.06, Math.min(1.15, fwd * 0.115 - up * 0.07)); this.capeV += ((want - this.capeA) * 70 - this.capeV * 9) * d; this.capeA = Math.max(0, Math.min(1.5, this.capeA + this.capeV * d)); this.capeZ += (Math.max(-0.4, Math.min(0.4, turn * 0.06)) - this.capeZ) * Math.min(1, d * 7); }
  adv(s, dt) { if (!s) return; s.t += dt * s.speed; if (s.t < 0) s.t = s.loop ? s.c.dur + s.t % (s.c.dur || 1) : 0; if (s.t >= s.c.dur) { if (s.loop) s.t %= s.c.dur || 1; else { s.t = s.c.dur; s.done = true; } } }
  sample(st, w, mask) {
    const J = this.model.skin.joints;
    if (w >= 1 && !mask) for (let i = 0; i < this.n; i++) { this.t.set(J[i].t, i * 3); this.r.set(J[i].r, i * 4); this.s.set(J[i].s, i * 3); }
    for (const c of st.c.ch) {
      if (mask && !mask[c.j]) continue;
      const T = c.times, n = T.length; let k = c.k; if (k >= n - 1 || T[k] > st.t) k = 0; while (k < n - 2 && T[k + 1] <= st.t) k++; c.k = k;
      const a = k, b = Math.min(k + 1, n - 1), d = T[b] - T[a], f = c.step || d <= 0 ? 0 : Math.min(1, Math.max(0, (st.t - T[a]) / d));
      if (c.path === 'rotation') { qSlerpTo(Q, 0, c.vals, a * 4, c.vals, b * 4, f); if (w >= 1) this.r.set(Q, c.j * 4); else qSlerpTo(this.r, c.j * 4, this.r, c.j * 4, Q, 0, w); }
      else { const o = c.path === 'translation' ? this.t : this.s; for (let i = 0; i < 3; i++) { const v = c.vals[a * 3 + i] + (c.vals[b * 3 + i] - c.vals[a * 3 + i]) * f; o[c.j * 3 + i] += (v - o[c.j * 3 + i]) * w; } }
    }
  }
  update(dt) {
    if (!this.cur) return;
    this.adv(this.cur, dt); this.adv(this.prev, dt);
    if (this.fade < 1) this.fade = Math.min(1, this.fade + dt / this.fadeT);
    if (!(this.prev && this.fade < 1)) this.prev = null;
    // น้ำหนักของแต่ละชั้น: ท่าเก่า ท่าใหม่ ท่าค้างครึ่งบน ท่าสั้นครึ่งบน
    const L = LAYERS; L.length = 0; const f = this.fade; if (this.prev) L.push([this.prev, 1, null], [this.cur, f * f * (3 - 2 * f), null]); else L.push([this.cur, 1, null]);
    this.holdW += ((this.holdOn ? 1 : 0) - this.holdW) * Math.min(1, dt * 14); if (this.hold && this.holdW > 0.01) { this.adv(this.hold, dt); L.push([this.hold, Math.min(0.999, this.holdW), this.upper]); } else if (!this.holdOn) this.hold = null;
    if (this.up) { this.adv(this.up, dt); const u = this.up, left = (u.c.dur - u.t) / u.speed, w = Math.min(1, u.t / u.speed / u.fade, left / 0.18); if (u.done) this.up = null; else if (w > 0) L.push([u, Math.min(w, 0.999), this.upper]); }
    const C = CORE.on, K = C && C.skin(this.model.skin); let fast = !!C; if (C) for (const l of L) if (!C.clip(K, l[0].c)) fast = false;
    if (fast) { for (const l of L) { const m = l[2] && (this.upC?.C === C ? this.upC.p : (this.upC = { C, p: C.mask(K, this.upper) }).p); C.sample(K, l[0], l[1], m); } this.pose.set(C.f.subarray(C.pose, C.pose + this.n * 10)); } else for (const l of L) this.sample(l[0], l[1], l[2]);
    if (this.iC != null) { const long = this.iC2.length, J = this.model.skin.joints; this.r.set(qMul(J[this.iC].r, qMul(qAxis([0, 0, 1], this.capeZ), qAxis([1, 0, 0], this.capeA * (long ? 0.62 : 1)))), this.iC * 4); this.iC2.forEach((i, k) => this.r.set(qAxis([1, 0, 0], this.capeA * 0.24 + Math.max(-0.12, Math.min(0.2, this.capeV * (k ? 0.05 : 0.03)))), i * 4)); }
    const [y, p] = this.look; if ((y || p) && this.iH != null) for (const [i, k] of [[this.iH, 0.7], [this.iS, 0.3]]) if (i != null) this.r.set(qMul(qMul(qAxis([0, 1, 0], y * k), qAxis([1, 0, 0], p * k)), [this.r[i * 4], this.r[i * 4 + 1], this.r[i * 4 + 2], this.r[i * 4 + 3]]), i * 4);
    this.solve();
  }
  solve() {
    if (this.stow || this.cur?.c.src.bare) for (const i of (this.slots ||= ['handslot.l', 'handslot.r'].map((k) => this.model.skin.names.get(k)).filter((x) => x != null))) this.s.fill(0, i * 3, i * 3 + 3); // เก็บอาวุธ (ตอนขี่สัตว์ และท่ามือเปล่าจากคลังกีฬา)
    const C = CORE.on; if (C && !(this.aim && this.aim.w > 0.01)) return C.solve(C.skin(this.model.skin), this);
    const J = this.model.skin.joints, L = this.local, W = this.world;
    for (let i = 0; i < this.n; i++) {
      mTRS([this.t[i * 3], this.t[i * 3 + 1], this.t[i * 3 + 2]], [this.r[i * 4], this.r[i * 4 + 1], this.r[i * 4 + 2], this.r[i * 4 + 3]], [this.s[i * 3], this.s[i * 3 + 1], this.s[i * 3 + 2]], L);
      const p = J[i].parent; if (p < 0) mMulTo(W, i * 16, this.root, 0, L, 0); else mMulTo(W, i * 16, W, p * 16, L, 0);
      if (this.aim && i === this.iAim && this.aim.w > 0.01) this.steady(i * 16);
    }
    this.skin();
  }
  skin() { const W = this.world; this.model.skin.pal.forEach((p, k) => mMulTo(this.pal, k * 16, W, p.j * 16, p.ibm, 0)); }
  at(i) { const o = i * 16 + 12, W = this.world; return [W[o], W[o + 1], W[o + 2]]; }
  turn(list, q, c) { const W = this.world; for (const i of list) for (let k = 0; k < 4; k++) { const o = i * 16 + k * 4, v = k < 3 ? [W[o], W[o + 1], W[o + 2]] : sub([W[o], W[o + 1], W[o + 2]], c), r = qRot(q, v); for (let a = 0; a < 3; a++) W[o + a] = r[a] + (k < 3 ? 0 : c[a]); } }
  /** เท้าแนบพื้น: เรียกหลัง update · h(x, z) = พื้นใต้จุดนั้นสูงกว่าจุดยืนเท่าไร (พิกัดตัวละคร) · w = 0 เมื่อลอยอยู่
   *  ลดทั้งตัวลงตามเท้าข้างที่ต่ำ แล้วงอขาอีกข้างขึ้น ขาจึงไม่ถูกยืด (แนวคิดจาก BSGroundFit ของ The Broken Sky, MIT) */
  stand(h, w, dt) {
    if (!this.legs.length) return; if (!(w > 0)) { this.drop = 0; for (const q of this.legs) { q.g = 0; q.on = false; q.nx = q.nz = 0; } return; }
    let low = 0; for (const q of this.legs) { const A = this.at(q.u), B = this.at(q.l), C = this.at(q.f), R = (len(sub(B, A)) + len(sub(C, B))) * 0.5, v = clamp(h(C[0], C[2]), -R, R) * w; q.g = q.on ? damp(q.g, v, 26, dt) : v; q.on = true; low = Math.min(low, q.g); const E = 0.09, k = 1 - Math.exp(-14 * dt), sx = clamp((h(C[0] + E, C[2]) - h(C[0] - E, C[2])) / (2 * E), -0.6, 0.6) * w, sz = clamp((h(C[0], C[2] + E) - h(C[0], C[2] - E)) / (2 * E), -0.6, 0.6) * w; q.nx = (q.nx || 0) + (sx - (q.nx || 0)) * k; q.nz = (q.nz || 0) + (sz - (q.nz || 0)) * k; }
    this.drop = damp(this.drop, low, low < this.drop ? 28 : 9, dt); if (Math.abs(this.drop) < 0.003 && this.legs.every((q) => Math.abs(q.g) < 0.003 && Math.abs(q.nx) + Math.abs(q.nz) < 0.01)) return;
    for (let i = 0; i < this.n; i++) this.world[i * 16 + 13] += this.drop; for (const q of this.legs) { this.reach(q, q.g - this.drop); if (Math.abs(q.nx) + Math.abs(q.nz) > 0.01) this.turn(q.F, between([0, 1, 0], [-q.nx * 0.85, 1, -q.nz * 0.85]), this.at(q.f)); } this.skin();
  }
  /** งอขาสองท่อนให้เท้าขยับขึ้นลง up เมตร เข่าอยู่ฝั่งเดิม เท้าคงมุมเดิม */
  reach(q, up) { const C = this.at(q.f); this.bend(q, [C[0], C[1] + up, C[2]]); }
  /** ดึงปลายแขนขา (ต้น กลาง ปลาย = ลำดับกระดูก) ไปหาจุด to ในพิกัดตัวละคร ตามน้ำหนัก w · เรียกหลัง update */
  pull(u, l, f, to, w = 1) { const key = `${u},${l},${f}`, q = ((this.limbs ||= {})[key] ||= (() => { const J = this.model.skin.joints, un = (r) => J.map((_, i) => i).filter((i) => { for (let k = i; k >= 0; k = J[k].parent) if (k === r) return true; return false; }); return { u, l, f, U: un(u), L: un(l), F: un(f) }; })()), C = this.at(f); this.bend(q, C.map((v, i) => v + (to[i] - v) * w)); this.skin(); }
  bend(q, to) {
    const A = this.at(q.u), B = this.at(q.l), C = this.at(q.f), l1 = len(sub(B, A)), l2 = len(sub(C, B)), d = sub(to, A), D = len(d); if (l1 < 1e-4 || l2 < 1e-4 || D < 1e-4) return;
    const r = clamp(D, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-4), n = norm(d), k = sub(B, A); let p = mad(k, n, -dot(k, n)); if (len(p) < l1 * 0.02) p = mad([0, 0, 1], n, -n[2]); if (len(p) < 1e-5) return; p = norm(p);
    const x = (l1 * l1 - l2 * l2 + r * r) / (2 * r), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), B2 = mad(mad(A, n, x), p, y), C2 = mad(A, n, r), W = this.world, keep = q.F.map((i) => W.slice(i * 16, i * 16 + 16)); this.turn(q.U, between(k, sub(B2, A)), A); this.turn(q.L, between(sub(this.at(q.f), this.at(q.l)), sub(C2, B2)), B2);
    const m = sub(C2, C); q.F.forEach((i, j) => { const o = keep[j]; o[12] += m[0]; o[13] += m[1]; o[14] += m[2]; W.set(o, i * 16); });
  }
  /** ตรึงลำตัวบนให้ชี้ตามปืน ไม่แกว่งตามสะโพก · aim = {ref เมทริกซ์อ้างอิง, yaw, pitch, w น้ำหนัก} */
  steady(o) { const { ref, yaw, pitch, w } = this.aim, W = this.world, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); for (let c = 0; c < 3; c++) { const x = ref[c * 4], y = ref[c * 4 + 1], z = ref[c * 4 + 2], y1 = y * cp - z * sp, z1 = y * sp + z * cp, q = [x * cy + z1 * sy, y1, -x * sy + z1 * cy], l = Math.hypot(x, y, z); let n = 0; for (let k = 0; k < 3; k++) { q[k] = W[o + c * 4 + k] * (1 - w) + q[k] * w; n += q[k] * q[k]; } n = l / (Math.sqrt(n) || 1); for (let k = 0; k < 3; k++) W[o + c * 4 + k] = q[k] * n; } }
  /** เมทริกซ์ของกระดูก (พิกัดของตัวละคร) */
  mat(name) { const i = this.model.skin.names.get(name); return i == null ? null : this.world.slice(i * 16, i * 16 + 16); }
  /** ตำแหน่งจุดบนกระดูก (พิกัดของตัวละคร ก่อนคูณตำแหน่งในโลก) */
  bone(name, v = [0, 0, 0]) { const i = this.model.skin.names.get(name); if (i == null) return [0, 0, 0]; const W = this.world, o = i * 16; return [0, 1, 2].map((r) => W[o + r] * v[0] + W[o + 4 + r] * v[1] + W[o + 8 + r] * v[2] + W[o + 12 + r]); }
}
const Q = new Float32Array(4), LAYERS = [];
/** การหมุนสั้นสุดจากทิศ a ไปทิศ b */
const between = (a, b) => { a = norm(a); b = norm(b); const d = dot(a, b); if (d < -0.9999) return qAxis(norm(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0])), Math.PI); return qNorm([...cross(a, b), 1 + d]); };
