// มุมมองบุคคลที่หนึ่ง: แขนจริงของตัวละคร + ปืน จัดท่าในพิกัดกล้อง · และวิธีถือปืนของตัวละครบุคคลที่สาม (ไม่แตะ WebGL)
import { Animator } from '../engine/anim.js';
import { qSlerpTo, mMul, mInv, mTRS, mPoint, qAxis, qMul, qEuler, damp, clamp, norm, cross } from '../engine/math.js';
import { GUNS } from './data.js';
// กลางกำมือขวาในพิกัดกระดูกมือ และกลางด้ามของแต่ละกระบอกในพิกัดปืน
const PALM = [-0.0334, 0.0983, -0.0079], FIT = { knife: [0, -0.01, 0.16], pistol: [0, -0.05, 0.056], revolver: [0, -0.045, 0.105], smg: [0, -0.05, 0.069], ak: [0, -0.05, 0.083], rifle: [0, -0.06, 0.029], shotgun: [0, 0.005, 0.125], sniper: [0, -0.06, 0.055], nade: [0, 0, 0], can: [0, 0, 0], c4: [0, 0.05, 0] };
export const MUZ = { pistol: [0, 0.052, -0.16], revolver: [0, 0.08, -0.235], smg: [0, 0.05, -0.48], ak: [0, 0.038, -0.76], shotgun: [0, 0.055, -0.67], rifle: [0, 0.04, -0.87], sniper: [0, 0.048, -1] };
const PART = { pistol: ['slide', [0, 0, 0]], revolver: ['cyl', [0, 0.05, -0.002]], shotgun: ['pump', [0, 0, 0]], sniper: ['bolt', [0, 0, 0]] };
// จังหวะรีโหลดเป็นสัดส่วนของท่า: ถอดแม็ก, มือหยิบอันใหม่, เสียบเข้าที่, ดึงลำเลื่อน (วัดจากระยะมือซ้ายด้วย qa/relhand.js)
export const BEAT = { rifle: [0.29, 0.46, 0.7, 0.87], pistol: [0.09, 0.27, 0.52, 0.82] };
export const beats = (id) => (['pistol', 'smg', 'ak', 'rifle', 'sniper'].includes(id) ? BEAT[GUNS[id].pose] : null);
/** สปริงหน่วงพอให้เลยหนึ่งครั้งแล้วนิ่ง [แข็ง, หน่วง] ก้าวละไม่เกิน 4 ms จึงรู้สึกเท่ากันทุก fps */
const POSK = [1500, 44], ROTK = [1100, 34], CAMK = [420, 22];
function spring(s, [k, d], dt) { for (let t = dt; t > 1e-6; t -= 0.004) { const h = Math.min(t, 0.004); s[1] += (-s[0] * k - s[1] * d) * h; s[0] += s[1] * h; } return s[0]; }
// แม็กในพิกัดปืน: จุดที่มือกำ และแนวที่เลื่อนออกจากช่อง
const MAG = { pistol: [[0, -0.125, 0.074], [0, -0.96, 0.28]], smg: [[0, -0.15, -0.09], [0, -0.94, -0.34]], ak: [[0, -0.145, -0.125], [0, -0.92, -0.39]], rifle: [[0, -0.16, -0.027], [0, -0.95, 0.31]], sniper: [[0, -0.14, 0.08], [0, -0.95, 0.31]] }, PALML = [-PALM[0], PALM[1], PALM[2]];
export const clipOf = (id) => (GUNS[id].pose === 'rifle' ? 'RfAim' : 'Aim');
const rigs = new WeakMap(), T0 = (p) => mTRS(p, [0, 0, 0, 1], [1, 1, 1]);
/** ท่าอ้างอิงของร่าง: ลำตัวตอนเล็ง และการวางปืนในมือ */
export function rigOf(model) { let r = rigs.get(model.clips); if (!r) { r = {}; for (const c of ['RfAim', 'Aim']) { const A = new Animator(model); A.play(c); A.update(0); const H = A.mat('hand_r'); r[c] = { spine: A.mat('spine_01'), hand: H, grip: mPoint(H, PALM), head: A.bone('Head') }; } r.off = {}; for (const id in FIT) { const q = r[clipOf(id)], ry = id === 'c4' ? qAxis([1, 0, 0], 1.1) : id === 'knife' ? qAxis([1, 0, 0], 0.35) : [0, 0, 0, 1]; r.off[id] = mMul(mInv(q.hand), mMul(mTRS(q.grip, qMul([0, 1, 0, 0], ry), [1, 1, 1]), T0(FIT[id].map((v) => -v)))); } rigs.set(model.clips, r); } return r; }
/** ร่างที่เหลือแต่แขน */
export function armsOf(model, left) {
  const N = model.skin.names, g = model.geo, ok = new Uint8Array(model.skin.joints.length), F = ['lowerarm', 'hand', 'upperarm', 'index_01', 'index_02', 'index_03', 'middle_01', 'middle_02', 'middle_03', 'ring_01', 'ring_02', 'ring_03', 'pinky_01', 'pinky_02', 'pinky_03', 'thumb_01', 'thumb_02', 'thumb_03']; for (const s of left ? ['l', 'r'] : ['r']) for (const f of F) { const i = N.get(f + '_' + s); if (i != null) ok[i] = 1; }
  const n = g.pos.length / 3, V = new Uint8Array(n); for (let i = 0; i < n; i++) { let b = 0; for (let c = 1; c < 4; c++) if (g.we[i * 4 + c] > g.we[i * 4 + b]) b = c; V[i] = ok[g.jo[i * 4 + b]]; } const idx = [], parts = []; for (const p of g.parts) { const s = idx.length; for (let i = p.start; i < p.start + p.count; i += 3) { const [a, b, c] = [g.idx[i], g.idx[i + 1], g.idx[i + 2]]; if (V[a] && V[b] && V[c]) idx.push(a, b, c); } if (idx.length > s) parts.push({ mat: p.mat, start: s, count: idx.length - s }); } return { ...model, vao: null, buf: null, geo: { ...g, idx: Uint32Array.from(idx), full: idx.length, parts } };
}
// ตำแหน่งด้ามปืนในจอ [ขวา, ขึ้น, หน้า(-)] และมุมเอียง
const HIP = { rifle: [0.15, -0.205, -0.5], pistol: [0.11, -0.15, -0.52], knife: [0.17, -0.15, -0.42], throw: [0.16, -0.17, -0.42] };
/** ยืดต้นแขนจากข้อศอกไปหลังกล้อง ปลายแขนที่ตัดไว้จึงไม่โผล่ในจอ · S = จุดหัวไหล่ใหม่ (พิกัดร่าง) */
function reach(A, side, S) {
  const N = A.model.skin.names, iu = N.get('upperarm_' + side), il = N.get('lowerarm_' + side); if (iu == null || il == null) return;
  const W = A.world, t = A.model.skin.joints[il].t, L = Math.hypot(...t), ax = t.map((v) => v / L), o = iu * 16, E = [W[il * 16 + 12], W[il * 16 + 13], W[il * 16 + 14]], old = [0, 1, 2].map((r) => W[o + r] * ax[0] + W[o + 4 + r] * ax[1] + W[o + 8 + r] * ax[2]), k0 = Math.hypot(...old), d = [E[0] - S[0], E[1] - S[1], E[2] - S[2]], D = Math.hypot(...d);
  const a = old.map((v) => v / k0), b = d.map((v) => v / D), c = cross(a, b), w = 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2], l = Math.hypot(...c, w) || 1, q = [c[0] / l, c[1] / l, c[2] / l, w / l], M = mMul(mTRS([0, 0, 0], q, [1, 1, 1]), W.slice(o, o + 16)), f = D / (L * k0) - 1;
  // ยืดเฉพาะตามแนวแขน ความหนาคงเดิม
  for (let i = 0; i < 3; i++) for (let r = 0; r < 3; r++) M[i * 4 + r] += b[r] * k0 * ax[i] * f; for (let r = 0; r < 3; r++) M[12 + r] = S[r]; W.set(M, o); const p = A.model.skin.pal.findIndex((x) => x.j === iu); if (p >= 0) A.pal.set(mMul(M, A.model.skin.pal[p].ibm), p * 16);
}
// ปืนพก: เลื่อนมือซ้ายเข้าประคองมือขวา (พิกัดร่าง เมตร) และงอนิ้วเข้าหากำปั้น
const CUP = [-0.03, 0.036, 0.004], CURL = 0.6;
/** มือซ้ายประคองปืนพก w = น้ำหนัก (0 ตอนรีโหลด) · ต้องเรียกก่อน reach */
function support(A, fist, w, off = CUP, curl = CURL) {
  if (w < 0.01) return; const J = A.model.skin.joints, il = A.model.skin.names.get('lowerarm_l'); if (il == null) return;
  for (const [i, q] of fist) qSlerpTo(A.r, i * 4, A.r, i * 4, q, 0, curl * w); A.solve(); if (typeof off === 'function') off = off();
  const mv = new Uint8Array(J.length); for (let i = 0; i < J.length; i++) if (i === il || (J[i].parent >= 0 && mv[J[i].parent])) { mv[i] = 1; for (let r = 0; r < 3; r++) A.world[i * 16 + 12 + r] += off[r] * w; }
  A.model.skin.pal.forEach((p, k) => { if (mv[p.j]) A.pal.set(mMul(A.world.slice(p.j * 16, p.j * 16 + 16), p.ibm), k * 16); });
}
/** ท่านิ้วซ้ายตอนกำหมัด: [[กระดูก, หมุน], ...] */
function fistOf(model) { const A = new Animator(model), c = A.play('Jab'); if (!c) return []; c.t = c.c.dur / 2; A.update(0); return [...model.skin.names].filter(([n]) => /^(index|middle|ring|pinky)_0\d_l$/.test(n)).map(([, i]) => [i, A.r.slice(i * 4, i * 4 + 4)]); }
export class View {
  constructor(guns, R) { this.g = guns; this.R = R; this.cache = new Map(); this.id = null; this.fov = 0.96; this.ents = []; this.arms = null; this.k = this.kr = this.up = this.act = this.sw = this.thr = this.land = this.flash = this.sx = this.sy = this.bob = this.run = 0; this.rel = 0; this.relD = 1; this.jolt = 0; this.sp = { y: [0, 0], z: [0, 0], x: [0, 0], r: [0, 0], c: [0, 0] }; this.mag = { M: null, tint: [1, 1, 1, 0], c: [0, 0, 0], r: 9 }; this.old = { M: null, tint: [1, 1, 1, 0], c: [0, 0, 0], r: 9 }; this.gun = { M: null, tint: [1, 1, 1, 0], c: [0, 0, 0], r: 9 }; this.part = { M: null, tint: [1, 1, 1, 0], c: [0, 0, 0], r: 9 }; this.fl = { model: guns?.get('flash'), M: null, tint: [1, 0.72, 0.35, 9], c: [0, 0, 0], r: 9 }; }
  model(m, left) { const k = m.parts.join() + left; if (!this.cache.has(k)) { const a = armsOf(m, left); this.R?.upload(a); this.cache.set(k, a); } return this.cache.get(k); }
  set(id, body) { if (this.id === id && this.body === body) return; this.id = id; this.body = body; const pose = GUNS[id].pose, m = this.model(body, pose === 'rifle' || pose === 'pistol'); this.anim = new Animator(m); this.anim.play(clipOf(id)); this.anim.update(0); this.arms = { model: m, anim: this.anim, M: null, tint: [1, 1, 1, 0], c: [0, 0, 0], r: 9 }; this.rig = rigOf(body); this.fist = pose === 'pistol' || MAG[id] ? fistOf(m) : null; this.gun.model = this.g.get(id); this.part.model = this.g.get(id + '.part'); this.mag.model = this.old.model = this.g.get(id + '.mag'); this.beat = beats(id); this.drop = null; this.pk = PART[id]; this.up = 1; this.rel = 0; this.act = this.sw = this.thr = 0; this.spin = 0; }
  fire(id) { const h = { sniper: 1.8, shotgun: 1.7, revolver: 1.6, pistol: 0.9, smg: 0.5, ak: 0.85, rifle: 0.7 }[id] || 0; if (id === 'knife') { this.sw = 1; return; } if (!h) { this.thr = 1; return; } this.k = Math.min(2, this.k + h); this.kr = (Math.random() - 0.5) * h; this.act = 1; this.flash = 1; this.fr = Math.random() * 6; this.fs = 0.8 + Math.random() * 0.5; if (id === 'revolver') this.spin -= Math.PI / 3; }
  /** แรงกระแทกตอนเสียบแม็ก/ลำเลื่อนชน: [ขึ้น, หน้า] ม./วิ · [ก้ม, เอียง] และกล้อง เรเดียน/วิ */
  kick(y, z, x, r, c) { const s = this.sp; s.y[1] += y; s.z[1] += z; s.x[1] += x; s.r[1] += r; s.c[1] += c; }
  reload(t) { this.rel = this.relD = t; this.at = 0; this.rk = 0; this.drop = null; const c = GUNS[this.id].pose === 'rifle' ? 'RfRel' : 'PsRel', C = this.anim.clips[c]; if (C) this.anim.playUpper(c, { speed: C.dur / t, fade: 0.12 }); }
  /** s = {speed, ground, t, dx, dy, hide} */
  update(dt, cam, s) {
    this.ents.length = 0; this.vis = false; if (!this.id) return; const e = (r) => 1 - Math.exp(-dt * r), P = GUNS[this.id].pose; this.k -= this.k * e(13); this.up -= this.up * e(9); this.act -= this.act * e(this.pk?.[0] === 'slide' ? 22 : 5); this.sw = Math.max(0, this.sw - dt * 3); this.thr = Math.max(0, this.thr - dt * 2.4); this.flash = Math.max(0, this.flash - dt * 20); this.rel = Math.max(0, this.rel - dt); this.land -= this.land * e(9);
    this.sx += (clamp(-s.dx * 0.9, -0.045, 0.045) - this.sx) * e(10); this.sy += (clamp(s.dy * 0.9, -0.04, 0.04) - this.sy) * e(10); const go = s.ground ? Math.min(1, s.speed / 5.5) : 0; this.run = damp(this.run, go, 9, dt); this.bob += dt * (4 + s.speed * 1.1);
    const S = this.sp; spring(S.y, POSK, dt); spring(S.z, POSK, dt); spring(S.x, ROTK, dt); spring(S.r, ROTK, dt); this.jolt = spring(S.c, CAMK, dt); const rf = this.rel > 0 ? 1 - this.rel / this.relD : 1;
    if (this.beat && this.rel > 0) while (this.at < 4 && rf >= this.beat[this.at]) { const n = this.at++; if (n === 0) { this.cue?.('relout'); this.kick(0.12, 0, -0.5, 0.3, 0); } else if (n === 2) { this.cue?.('relin'); this.kick(0.5, 0, 2.6, 0.9, 0.16); } else if (n === 3) { this.act = 1; this.kick(0, -0.35, -2, 0.4, -0.13); } }
    if (this.beat && this.rel > 0) { const p = (rf - this.beat[3] + 0.11) / 0.06; if (p > 0 && rf < this.beat[3]) { if (!this.rk) { this.rk = 1; this.cue?.('relrack'); } this.act = Math.min(1, p); } } else this.rk = 0;
    const rk = this.rel > 0 ? Math.sin(Math.min(1, Math.min(1 - this.rel / this.relD, this.rel / this.relD) * 6) * Math.PI / 2) : 0, sw = Math.sin(this.sw * Math.PI), th = Math.sin(this.thr * Math.PI), h = this.id === 'rifle' ? [0.155, -0.232, -0.52] : HIP[P], bx = Math.sin(this.bob) * 0.011 * this.run, by = -Math.abs(Math.cos(this.bob)) * 0.013 * this.run;
    const pos = [h[0] + bx + this.sx - sw * 0.24, h[1] + by + this.sy + Math.sin(s.t * 1.5) * 0.0018 - this.up * 0.26 + rk * (this.beat ? (P === 'rifle' ? 0.115 : 0.1) : -0.03) - this.land * 0.05 + th * 0.12 + (s.ground ? 0 : 0.012) + S.y[0], h[2] - S.z[0] + this.k * 0.036 - sw * 0.16 - th * 0.2], rot = qMul(qMul(qAxis([0, 1, 0], (P === 'rifle' ? 0.045 : 0.05) + this.sx * 1.1 + rk * 0.12 + sw * 0.9), qAxis([1, 0, 0], this.k * 0.045 - this.up * 0.75 + rk * 0.2 - sw * 0.45 + this.sy * 0.8 + th * 0.5 + S.x[0])), qAxis([0, 0, 1], S.r[0] + this.kr * this.k * 0.05 - rk * 0.3 + bx * 1.2));
    this.anim.update(dt); if (s.hide) return; if (this.fist && P === 'pistol') support(this.anim, this.fist, 1 - rk);
    // มือซ้ายกำแม็กใหม่: แม็กเลื่อนขึ้นตามแนวช่อง มือตามแม็ก จึงไม่ลอยหลุดกัน
    const bt = this.beat, mg = MAG[this.id]; let far = 0; if (bt && mg && this.rel > 0 && rf >= bt[1] && rf < bt[2] + 0.07) { const u = clamp((rf - bt[1]) / (bt[2] - bt[1])), w = rf < bt[2] ? clamp(u * 5) : 1 - (rf - bt[2]) / 0.07; far = 0.3 * (1 - u) * (1 - u * u); support(this.anim, this.fist, w, () => { const g = mPoint(mMul(this.anim.mat('hand_r'), this.rig.off[this.id]), mg[0].map((v, i) => v + mg[1][i] * far)), l = mPoint(this.anim.mat('hand_l'), PALML); return g.map((v, i) => v - l[i]); }, 0.75); }
    const g0 = this.rig[clipOf(this.id)].grip, gn = P === 'pistol' && rk > 0 ? mPoint(this.anim.mat('hand_r'), PALM) : g0, gp = g0.map((v, i) => v + (gn[i] - v) * rk * 0.85); /* ท่ารีโหลดปืนพกลดมือต่ำมาก เลื่อนตามมือขวาให้ปืนอยู่ในจอ */ for (const [sd, v] of [['l', [-0.26, -0.46, 0.22]], ['r', [0.34, -0.5, 0.22]]]) reach(this.anim, sd, [gp[0] - (v[0] - h[0]), gp[1] + v[1] - h[1], gp[2] - (v[2] - h[2])]); this.vis = true; const z = [-cam.dir[0], -cam.dir[1], -cam.dir[2]], x = norm(cross([0, 1, 0], z)), y = cross(z, x), C = new Float32Array([...x, 0, ...y, 0, ...z, 0, ...cam.p, 1]), B = mMul(mMul(C, mTRS(pos, rot, [1, 1, 1])), mMul(mTRS([0, 0, 0], [0, 1, 0, 0], [1, 1, 1]), T0(gp.map((v) => -v)))); this.B = B;
    const put = (o, M) => { o.M = M; o.c = [M[12], M[13], M[14]]; }; put(this.arms, B); const G = mMul(mMul(B, this.anim.mat('hand_r')), this.rig.off[this.id]); this.G = G; put(this.gun, G); if (!(P === 'throw' && this.thr > 0 && this.thr < 0.75)) this.ents.push(this.gun);
    if (this.mag.model) {
      const b = this.beat, on = this.rel > 0 && b; if (!on || rf < b[0] || rf >= b[2]) { put(this.mag, G); this.ents.push(this.mag); this.last = G; } else { if (!this.drop) this.drop = { M: (this.last || G).slice(), c: [...cam.p], t: 0 }; if (rf >= b[1]) { put(this.mag, mMul(G, T0(mg[1].map((v) => v * far)))); this.ents.push(this.mag); } }
      if (this.drop && (this.drop.t += dt) < 0.8) { const q = this.drop, M = q.M.slice(); for (let i = 0; i < 3; i++) M[12 + i] += cam.p[i] - q.c[i]; M[13] -= 0.12 * q.t + 2.6 * q.t * q.t; put(this.old, M); this.ents.push(this.old); }
    }
    if (this.pk && this.part.model) { const [k, at] = this.pk, a = this.act; put(this.part, mMul(G, mTRS([at[0], at[1], at[2] + (k === 'slide' ? a * 0.035 : k === 'pump' ? Math.sin(Math.min(1, a * 1.25) * Math.PI) * 0.085 : k === 'bolt' ? Math.sin(Math.min(1, a * 1.2) * Math.PI) * 0.07 : 0)], qAxis([0, 0, 1], k === 'cyl' ? this.spin + rk * 5 : 0), [1, 1, 1]))); this.ents.push(this.part); }
    if (this.flash > 0.25 && MUZ[this.id] && this.fl.model) { const q = this.fs * (P === 'rifle' ? 1 : 0.8); put(this.fl, mMul(G, mTRS(MUZ[this.id], qAxis([0, 0, 1], this.fr), [q, q, q]))); this.ents.push(this.fl); }
  }
  /** ปากกระบอกในโลกจริง (ชดเชยมุมกล้องที่ต่างกัน) */
  muzzle(cam) { if (!this.G || !MUZ[this.id]) return null; const p = mPoint(this.G, MUZ[this.id]), v = [p[0] - cam.p[0], p[1] - cam.p[1], p[2] - cam.p[2]], z = cam.dir, d = v[0] * z[0] + v[1] * z[1] + v[2] * z[2], k = Math.tan(cam.fov / 2) / Math.tan(this.fov / 2); return [0, 1, 2].map((i) => cam.p[i] + z[i] * d + (v[i] - z[i] * d) * k); }
}
