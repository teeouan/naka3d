// ตัวละครอนิเมะ: อ่านไฟล์ที่อบไว้เป็นโมเดลของเอนจิน และขยับสิ่งที่คลิปไม่ได้ขยับ (ผม เสื้อโค้ต เข่า ตา ปืนในมือ)
// ตัวละครและค่าการแกว่งมาจาก anime-pilot by Andrew DiZenzo (MIT, see web/licenses.txt): models/, main.ts
import { mMul, mInv, mTRS, mMulTo } from '../engine/math.js';
import { boundsOf } from '../engine/gltf.js';
import { Face, SIDE, AHEAD, MIDDLE, TURNED } from './face.js';
import { Springs } from './springs.js';
import { Knees } from './knees.js';
import { Node, Quaternion, Vector3 } from './vec.js';

/** ท่าที่ต้นทางค้างเฟรมท้ายไว้ 0.6 วิ เอนจินนี้ค้างให้เองอยู่แล้ว */
const HELD = 0.6, HOLD = new Set(['Dash', 'Shot', 'Shot_Next', 'Run_Next', 'Run_Shot', 'Guard', 'Run_Guard', 'Idle_Glove', 'Idle_Look']);
const LOOK = { Torso: 'torso', Legs: 'legs', Pistol: 'legs', Coat: 'coat', Face: 'face', Hair: 'hair' };
/** ช่วงที่ปืนอยู่ในมือ (วินาทีในคลิป) */
const DRAWN = { Shot: [0.1, 0.8], Shot_Next: [0, 0.8], Run_Shot: [0.1, 0.7], Run_Next: [0, 0.7] };

export function readAnime(buf) {
  const dv = new DataView(buf); if (buf.byteLength < 12 || dv.getUint32(0, false) !== 0x4e4b414e) throw new Error('ไฟล์ตัวละครอนิเมะเสีย');
  const jn = dv.getUint32(4, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jn))), O = 8 + jn, arr = (T, o, n) => new T(buf, O + o, n), wide = (q, n, k) => { const a = arr(Uint16Array, q.o, n * k), r = new Float32Array(n * k); for (let i = 0; i < r.length; i++) r[i] = q.lo[i % k] + a[i] * q.st[i % k]; return r; };
  const nv = j.parts.reduce((s, p) => s + p.n, 0), full = j.parts.reduce((s, p) => s + p.hi[1], 0), low = j.parts.reduce((s, p) => s + p.lo[1], 0);
  const g = { pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), jo: new Uint16Array(nv * 4), we: new Float32Array(nv * 4), col: new Float32Array(nv * 4), idx: new Uint32Array(full + low), full, parts: [] };
  let v = 0, o = 0, l = full, torso = null;
  for (const p of j.parts) {
    const pos = wide(p.pos, p.n, 3), rgb = wide(p.rgb, p.n, 3), al = arr(Float32Array, p.al, p.n), nr = arr(Int8Array, p.nr, p.n * 4), jo = arr(Uint8Array, p.jo, p.n * 4), we = arr(Uint8Array, p.we, p.n * 4);
    g.pos.set(pos, v * 3); g.uv.set(wide(p.uv, p.n, 2), v * 2); if (p.name === 'Torso') torso = pos;
    for (let i = 0; i < p.n; i++) { const q = v + i; for (let c = 0; c < 3; c++) { g.nrm[q * 3 + c] = nr[i * 4 + c] / 127; g.col[q * 4 + c] = rgb[i * 3 + c]; } g.col[q * 4 + 3] = al[i]; for (let c = 0; c < 4; c++) { g.jo[q * 4 + c] = p.name === 'Pistol' ? j.pal.length : jo[i * 4 + c]; g.we[q * 4 + c] = we[i * 4 + c] / 255; } }
    const hi = arr(Uint16Array, ...p.hi), lo = arr(Uint16Array, ...p.lo); for (let i = 0; i < hi.length; i++) g.idx[o + i] = hi[i] + v; for (let i = 0; i < lo.length; i++) g.idx[l + i] = lo[i] + v;
    g.parts.push({ mat: { name: p.name, toon: LOOK[p.name], base: [1, 1, 1, 1], metal: 0, rough: 0.8, map: null, mr: null, nm: null, nmScale: 1, em: [0, 0, 0], emMap: null, cut: 0, blend: false, two: false, gl: null }, start: o, count: hi.length, low: [l, lo.length] }); o += hi.length; l += lo.length; v += p.n;
  }
  const joints = j.joints, names = new Map(joints.map((x, i) => [x.name, i])), pal = j.pal.map((q, i) => ({ j: q, ibm: arr(Float32Array, j.ibm + i * 64, 16) })), th = names.get('thigh_l'); pal.push({ j: th, ibm: pal.find((p) => p.j === th).ibm });
  const clips = {}; for (const [k, c] of Object.entries(j.clips)) clips[k] = { dur: c.dur - (HOLD.has(k) ? HELD : 0), marks: c.marks, ch: c.ch.map(([q, w, n, to, vo]) => ({ node: joints[q].name, path: w === 3 ? 'translation' : 'rotation', times: Float32Array.from(arr(Uint16Array, to, n), (x) => x / 65535 * c.dur), vals: w === 4 ? Float32Array.from(arr(Int16Array, vo, n * 4), (x) => x / 32767) : arr(Float32Array, vo, n * 3).slice(), step: false })) };
  clips.Guarding = still(clips.Guard, 0.6); const m = { geo: g, bounds: boundsOf(g.pos), skin: { joints, pal, names }, clips, scale: 1, anime: { torso, gun: j.gun, img: Object.fromEntries(Object.entries(j.img).map(([k, [a, n]]) => [k, new Uint8Array(buf, O + a, n)])) } };
  m.extra = (anim) => new Alive(m, anim); return m;
}
/** คลิปนิ่งหนึ่งท่า ตัดจากคลิปอื่น ณ เวลา t */
function still(c, t) { return { dur: 1, ch: c.ch.map((h) => { const w = h.path === 'rotation' ? 4 : 3; let k = 0; while (k < h.times.length - 1 && h.times[k + 1] <= t) k++; const b = Math.min(k + 1, h.times.length - 1), d = h.times[b] - h.times[k], f = d > 0 ? Math.min(1, (t - h.times[k]) / d) : 0, a = h.vals.slice(k * w, k * w + w), e = h.vals.slice(b * w, b * w + w), s = w === 4 && a.reduce((q, x, i) => q + x * e[i], 0) < 0 ? -1 : 1, v = a.map((x, i) => x + (e[i] * s - x) * f), l = w === 4 ? Math.hypot(...v) : 1; return { ...h, times: new Float32Array([0]), vals: v.map((x) => x / l) }; }) }; }

/** มุมหมุน ขนาด และตำแหน่งจากเมทริกซ์ของวัตถุ */
function split(M, q) {
  const s = Math.hypot(M[0], M[1], M[2]) || 1, a = M[0] / s, b = M[1] / s, c = M[2] / s, d = M[4] / s, e = M[5] / s, f = M[6] / s, g = M[8] / s, h = M[9] / s, i = M[10] / s, t = a + e + i;
  if (t > 0) { const k = Math.sqrt(t + 1) * 2; q.set((f - h) / k, (g - c) / k, (b - d) / k, k / 4); } else if (a > e && a > i) { const k = Math.sqrt(1 + a - e - i) * 2; q.set(k / 4, (d + b) / k, (g + c) / k, (f - h) / k); } else if (e > i) { const k = Math.sqrt(1 + e - a - i) * 2; q.set((d + b) / k, k / 4, (h + f) / k, (g - c) / k); } else { const k = Math.sqrt(1 + i - a - e) * 2; q.set((g + c) / k, (h + f) / k, k / 4, (b - d) / k); }
  return s;
}
const CURVE = (f) => { const c = f.uniforms.uCurve.value, a = new Float32Array(c.length * 2); return () => { for (let i = 0; i < c.length; i++) { a[i * 2] = c[i].x; a[i * 2 + 1] = c[i].y; } return a; }; };

/** ส่วนที่มีชีวิตของตัวละครหนึ่งตัว เรียก dress() ก่อนวาดทุกเฟรม */
export class Alive {
  constructor(model, anim) {
    this.m = model; this.a = anim; const J = model.skin.joints, N = (this.N = []); this.top = new Node('', null);
    J.forEach((x, i) => { const n = new Node(x.name, x.parent < 0 ? this.top : N[x.parent]); n.position.set(...x.t); n.quaternion.set(...x.r); n.scale.set(...x.s); N[i] = n; });
    this.own = J.map((x) => /^(coat|hair|knee)/.test(x.name)); const bone = (n) => N[model.skin.names.get(n)], limb = (a, b, r, tip) => ({ a: bone(a), b: bone(b), r, tip }), chains = (k) => J.filter((x) => x.name.startsWith(k) && x.name.endsWith('_0')).map((x) => x.name.slice(0, -2)), locks = ['hair7', 'hair8'], T = model.anime.torso;
    const torso = { name: 'Torso', matrixWorld: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], geometry: { getAttribute: () => ({ count: T.length / 3, getX: (i) => T[i * 3], getY: (i) => T[i * 3 + 1], getZ: (i) => T[i * 3 + 2] }) } };
    this.springs = new Springs(this.top, [
      { chains: chains('coat'), stiff: 15, loose: 9, damping: 0.5, air: 1.15, inertia: 0.29, weight: 5, limit: 0.19, clear: 0.026, open: true, inside: [limb('thigh_l', 'calf_l', 0.08, 0.062), limb('thigh_r', 'calf_r', 0.08, 0.062), limb('calf_l', 'foot_l', 0.066, 0.059), limb('calf_r', 'foot_r', 0.066, 0.059)] },
      { chains: chains('hair').filter((n) => !locks.includes(n)), stiff: 17, loose: 9, damping: 0.6, air: 1.35, inertia: 0.32, weight: 18, limit: 0.26, guide: { depth: [-0.142, -0.196, -0.176, -0.148] } },
      { chains: locks, stiff: 25, loose: 15, damping: 0.68, air: 0.78, inertia: 0.15, weight: 6, limit: 0.19, lies: { on: torso, hold: [0.15, 0.7, 1, 1], loose: [0.014, 0.008, 0.006, 0.006], aside: [0.03, 0.022, 0.018, 0.018] } },
    ], bone('spine_03'));
    this.knees = new Knees(this.top); this.face = new Face(bone('Head'), this.top); this.curve = CURVE(this.face); this.pelvis = bone('pelvis'); this.hand = model.skin.names.get('hand_l'); this.feet = new Vector3(); this.speed = new Vector3(); this.eye = { position: new Vector3() }; this.t = null; this.at = null; this.L = new Float32Array(16); this.gun = 0;
    this.u = { side: 0, turned: 0, behind: 0, closed: 0, slant: [0, 0], ahead: [0, 0, 0.001], middle: [0, 1.45, 0], curve: this.curve() };
  }
  /** M = เมทริกซ์ในโลก · eye = ตำแหน่งกล้อง · time = เวลาของภาพ */
  dress(M, eye, time) {
    const a = this.a, N = this.N, W = a.world, J = this.m.skin.joints, s = split(M, this.top.quaternion), p = [M[12], M[13], M[14]], gap = this.t == null ? 0 : time - this.t, dt = gap > 0 ? Math.min(gap, 0.05) : 0;
    for (let i = 0; i < N.length; i++) if (!this.own[i]) { const n = N[i]; n.position.set(a.t[i * 3], a.t[i * 3 + 1], a.t[i * 3 + 2]); n.quaternion.set(a.r[i * 4], a.r[i * 4 + 1], a.r[i * 4 + 2], a.r[i * 4 + 3]); }
    if (dt > 0) { const v = p.map((x, i) => (x - this.at[i]) / gap / s); if (Math.hypot(...v) > 24 || gap > 0.5) { this.speed.set(0, 0, 0); this.springs.ready = false; } else { const k = 1 - Math.exp(-18 * dt); this.speed.x += (v[0] - this.speed.x) * k; this.speed.y += (v[1] - this.speed.y) * k; this.speed.z += (v[2] - this.speed.z) * k; } }
    if (this.t == null || gap !== 0) { this.t = time; this.at = p; }
    this.knees.update(); this.pelvis.getWorldPosition(this.feet); this.springs.update(this.feet, this.speed, 0, time, this.springs.ready ? dt : 1e-4);
    this.eye.position.set((eye[0] - p[0]) / s, (eye[1] - p[1]) / s, (eye[2] - p[2]) / s); this.face.update(this.eye, dt);
    const u = this.u, U = this.face.uniforms, w = (v, k) => [v.x * k, v.y * k, v.z * k]; u.side = SIDE.value; u.turned = TURNED.value; u.behind = U.uBehind.value; u.closed = U.uClosed.value; u.slant = [U.uSlant.value.x, U.uSlant.value.y]; u.ahead = w(AHEAD.value, s); u.middle = w(MIDDLE.value, s).map((x, i) => x + p[i]); this.curve();
    // ผม โค้ต เข่า ต่อจากกระดูกแม่ที่เอนจินคิดไว้แล้ว (รวมการวางเท้าตามพื้น)
    for (let i = 0; i < N.length; i++) if (this.own[i]) { const n = N[i]; mTRS([n.position.x, n.position.y, n.position.z], [n.quaternion.x, n.quaternion.y, n.quaternion.z, n.quaternion.w], [n.scale.x, n.scale.y, n.scale.z], this.L); mMulTo(W, i * 16, W, J[i].parent * 16, this.L, 0); }
    a.skin(); const c = a.cur, d = c && DRAWN[c.c.name], P = this.m.skin.pal; this.gun = d && c.t >= d[0] && c.t < d[1] ? 1 : 0;
    if (this.gun && this.m.anime.gun) mMulTo(a.pal, (P.length - 1) * 16, W, this.hand * 16, this.m.anime.gun, 0);
  }
}
/** ปืนในซอง → ปืนในมือซ้าย: rest = ปืนตามพิกัดที่ออกแบบ → ท่าตั้งต้น, grip = พิกัดที่ออกแบบ → กระดูกมือ */
export const gunMatrix = (rest, grip) => mMul(grip, mInv(rest));
export const _q = Quaternion;
