// ศึกพันนาย: ฉาก กล้อง ท่า เอฟเฟกต์ เสียง · กติกาอยู่ใน sim.js · ทหารวาดด้วย engine/crowd.js
// สีฟ้าน้ำเก็บไว้ให้พลังของนาคีอย่างเดียว ฉากกับทหารคุมโทนหม่น สายตาจึงไปที่พลังทันที
import { mTRS, mPoint, qAxis, qMul, qRot, norm, sub, add, mul, mad, len, cross, clamp, smooth, damp, fbm, rng } from '../engine/math.js';
import { Terrain } from '../engine/terrain.js';
import { Animator } from '../engine/anim.js';
import { Marks } from '../engine/marks.js';
import { troop, Crowd } from '../engine/crowd.js';
import { cleanChar } from '../game/cast.js';
import { FEEL } from '../game/feel.js';
import { Legion, ST, RAD, SPEARS } from './sim.js';
const GY = 2.4, UP = [0, 1, 0], X = [1, 0, 0], Z = [0, 0, 1], AQ = [0.25, 1.5, 1.7], WET = [0.03, 0.34, 0.4], RIM = [0.08, 0.62, 0.7], r3 = (v) => Math.round(v * 1000) / 1000, rnd = Math.random;
/** ทุ่งโคลนหน้าปราสาท */
export function legionScene() {
  const T = new Terrain(300, 201), E = [], r = rng(12); for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) {
    const x = i * T.cell - 150, z = k * T.cell - 150, d = Math.hypot(x, z), n = fbm(x * 0.03 + 4, z * 0.03 + 9, 3), m = fbm(x * 0.09 + 1, z * 0.09 + 6, 3), o = k * T.res + i;
    T.h[o] = GY + (n - 0.5) * 2.2 + smooth(RAD + 4, 145, d) * (7 + n * 16); T.paint[o * 4] = 255 * clamp(0.62 + (m - 0.5) * 2.4 - smooth(RAD, 125, d) * 0.7); T.paint[o * 4 + 3] = 255 * smooth(0.6, 0.72, m) * smooth(RAD, 70, d) * 0.8;
  } T.touch();
  const at = (k, x, z, o = {}) => E.push({ k, p: [r3(x), r3(T.height(x, z) + (o.dy || 0)), r3(z)], rot: [0, o.ry ?? Math.round(r() * 360), 0], ...(o.s ? { s: [o.s, o.s, o.s].map(r3) } : {}), ...(o.x || {}) });
  at('start', 0, 0, { ry: 180 }); at('building_castle_blue', 6, -128, { ry: 0, s: 1.5, dy: -1, x: { color: '#8f8a80' } }); for (const [x, z] of [[-46, -120], [52, -116]]) at('building_tower_A_blue', x, z, { ry: 0, s: 1.4, dy: -0.6, x: { color: '#8f8a80' } });
  for (let i = 0; i < 130; i++) { const a = r() * 6.2832, d = RAD + 3 + r() * 40, x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x) < 34 && z < -96) continue; const q = r(); at(q < 0.42 ? 'tree_dead_large' : q < 0.7 ? 'pine_dusk' : q < 0.9 ? 'rock_single_E' : 'bush_dusk', x, z, { s: 0.8 + r() * 0.7, dy: -0.1 }); }
  for (let i = 0; i < 16; i++) { const a = Math.PI + (i - 7.5) * 0.13; at(i % 3 ? 'tent' : 'banner_red', Math.sin(a) * (RAD + 2 + (i % 2) * 5), Math.cos(a) * (RAD + 2 + (i % 2) * 5), { ry: Math.round(a * 57.3), s: i % 3 ? 1.3 : 1.7, x: { color: i % 3 ? '#8d8676' : '#6f6a62' } }); }
  return { naka: 1, name: 'ศึกพันนาย', rules: { mode: 'legion', n: 1000 }, env: { hour: 17.4, clouds: 0.85, fog: 1.15, wind: 1.2, exposure: 1.05, cycle: 0 }, ents: E, terrain: T.save() };
}
/** ใบมีดน้ำ ฐานอยู่ที่จุดเริ่ม ปลายชี้ +Y ยาว 1 */
function blade(em) { const A = [0, 0, 0], B = [0, 1, 0], y = 0.32, Q = [[1, y, 0], [0, y, 0.34], [-1, y, 0], [0, y, -0.34]], P = [], N = []; Q.forEach((p, i) => { const q = Q[(i + 1) % 4]; for (const t of [[A, p, q], [B, q, p]]) { let n = norm(cross(sub(t[1], t[0]), sub(t[2], t[0]))); if (n[0] * (p[0] + q[0]) + n[2] * (p[2] + q[2]) < 0) { t.reverse(); n = mul(n, -1); } for (const v of t) { P.push(...v); N.push(...n); } } }); const n = P.length / 3; return { geo: { pos: new Float32Array(P), nrm: new Float32Array(N), uv: new Float32Array(n * 2), col: new Float32Array(n * 4).fill(1), idx: Uint32Array.from({ length: n }, (_, i) => i), jo: null, we: null, parts: [{ mat: { name: 'น้ำ', base: [0.05, 0.42, 0.5, 1], metal: 0, rough: 0.08, em, map: null, mode: 0, cut: 0, two: true }, start: 0, count: n }] }, bounds: { min: [-1, 0, -0.34], max: [1, 1, 0.34], c: [0, 0.5, 0], r: 1.1 }, skin: null, clips: {} }; }
const toY = (d) => { const c = clamp(d[1], -1, 1), a = cross(UP, d), l = len(a); return l < 1e-4 ? (c > 0 ? [0, 0, 0, 1] : [1, 0, 0, 0]) : qAxis(mul(a, 1 / l), Math.acos(c)); };
const HERO = { mon: 'nara', c: { main: '#1d2530', alt: '#2f8f96', metal: '#b9c4c8', hair: '#dfe6e6', leather: '#22262c' } };
const MEN = [{ head: 'knight', body: 'knight', arms: 'knight', legs: 'knight', hat: 'helm', r: 'spear', l: '', c: { main: '#6d6659', alt: '#4c4840', metal: '#85868a', leather: '#4a4138' } }, { head: 'knight', body: 'knight', arms: 'knight', legs: 'knight', hat: 'helm', cape: 'knight', r: 'sword', l: 'round', c: { main: '#57534c', alt: '#6b5a48', metal: '#9a9a9c', leather: '#3c352e' }, b: [1.15, 1, 1, 1] }, { head: 'hood', body: 'rogue', arms: 'rogue', legs: 'rogue', r: 'bow2', l: '', c: { main: '#5f5a4a', alt: '#474235', leather: '#4d4030' } }];
const CL = [['Idle', true, 'idle'], ['Walking_A', true, 'walk'], ['Running_A', true, 'run'], ['Jump_Idle', true, 'float'], ['Hit_A', false, 'hit'], ['Death_A', false, 'die'], ['Dodge_Left', false, 'dodge']], ATK = ['2H_Melee_Attack_Stab', '1H_Melee_Attack_Chop', '2H_Ranged_Shoot'];
const POSE = { lift: 'lib:a:fist.lift', bear: 'lib:a:fist.bear', crush: 'lib:a:fist.press', cast: 'lib:f:Cast', throw: 'lib:a:sword.wave', call: 'lib:a:fist.heave', fly: 'lib:f:Fly', hover: 'lib:f:Hover' };
export class LegionPlay {
  constructor(app) { const h = (x, z) => this.W.terrain.height(x, z); Object.assign(this, { app, W: app.W, fx: app.fx, S: app.S, show: true, on: false, legion: true, cam: { p: [0, 6, 12], dir: [0, -0.2, -1], fov: 0.95 }, tracers: (this.mk = new Marks(h)), h, crowds: [], auto: false }); }
  begin() {
    const W = this.W; this.on = true; W.setPlay(true); const s = W.ents.find((e) => e.role === 'start'); this.from = s ? [s.p[0], s.p[2]] : [0, 0]; for (const e of W.ents) if (e.role === 'start' || e.def.zone || e.anim) e.hidden = true;
    if (!this.bl) { this.bl = blade([0.02, 0.2, 0.24]); this.app.R.upload(this.bl); }
    this.kinds ||= MEN.map((c, k) => { const m = W.cast.model(cleanChar(c)); m.keep = true; return troop(m, [...CL, [ATK[k], false, 'atk'], [k === 2 ? '2H_Ranged_Aiming' : '2H_Melee_Idle', true, 'ready']]); });
    if (!this.A) { const c = cleanChar(HERO), model = W.cast.model(c); model.keep = true; const cl = {}; for (const k in POSE) cl[k] = W.lib.clip(model, POSE[k]); this.A = { model, mv: W.lib.moves(c, model), cl, anim: new Animator(model), c: [0, 0, 0], r: 1.8, tint: [1, 1, 1, 0] }; this.B = { model, anim: new Animator(model), c: [0, 0, 0], r: 16, tint: [1, 1, 1, 0], metal: 2 }; }
    const n = W.rules?.n || 1000; if (this.C?.max !== n) { this.C = new Crowd(this.kinds, n); this.crowds = [this.C]; } this.reset();
  }
  reset() {
    const n = this.C.max, on = (k, o) => this.ev(k, o); this.L = new Legion({ height: this.h, n, seed: (rnd() * 1e6) | 0, on, start: this.from }); this.me = { ch: { p: this.L.P.p } }; this.mk.clear(); this.fx.l.length = 0; Object.assign(this, { yaw: 0, pitch: -0.2, shake: 0, st: '', q: [], bt: 0, gy: 0, gp: null, rise: 0, done: 0, cd: 6, cu: 0, box: false, slow: 0, wg: 0 });
    const L = this.L, C = this.C; C.clear(); this.cs = new Int8Array(n).fill(-1); this.busy = new Float32Array(n); for (let i = 0; i < n; i++) { C.add(L.x[i], L.y[i], L.z[i], L.yaw[i], L.kind[i], 'idle'); C.ta[i] = L.ph[i] * 2; C.s[i] = 1 + (L.ph[i] - 0.5) * 0.1; const g = 0.82 + ((L.ph[i] * 7) % 1) * 0.34; C.tint.set([g, g, g, 0], i * 4); } const A = this.A; A.anim.play(A.mv.idle, { force: true, fade: 0 }); this.app.hud.close(); this.sync(0);
  }
  end() { if (!this.on) return; this.on = false; this.W.setPlay(false); this.fx.l.length = 0; this.mk.clear(); this.L = null; for (const e of this.W.ents) e.dis = 0; }
  look(x, y) { this.yaw -= x; this.pitch = clamp(this.pitch - y, -1.15, 0.5); }
  pop(p, o) { this.fx.add({ p: [...p], ...o }); }
  jolt(k) { this.shake = Math.max(this.shake, k); }
  /** น้ำแตกกระจาย */
  spray(p, n, r, up = 5) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = (0.4 + rnd() * 0.6) * r; this.pop([p[0] + Math.sin(a) * r * 0.3, p[1] + 0.2, p[2] + Math.cos(a) * r * 0.3], { v: [Math.sin(a) * v * 1.6, up * (0.5 + rnd()), Math.cos(a) * v * 1.6], g: 12, life: 0.55 + rnd() * 0.4, s0: 0.16, s1: 0.04, c: AQ, drag: 0.6 }); } }
  mud(p, n, r) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, g = 0.13 + rnd() * 0.06; this.pop([p[0] + Math.sin(a) * r * 0.5, p[1] + 0.1, p[2] + Math.cos(a) * r * 0.5], { v: [Math.sin(a) * r * 0.8, 0.8 + rnd() * 1.6, Math.cos(a) * r * 0.8], life: 0.7 + rnd() * 0.6, s0: 0.35, s1: 1.4, c: [g * 1.15, g, g * 0.85], a: 0.45, drag: 2.4 }); } }
  ev(k, o) {
    const S = this.S, P = this.L?.P, g = (p) => [p[0], this.h(p[0], p[2]), p[2]], H = this.app.hud;
    if (k === 'swing') { S.fx('swing'); if (o.n) { S.fx('hit', Math.min(1, 0.4 + o.n * 0.08)); this.jolt(Math.min(0.3, 0.05 + o.n * 0.02)); } const A = this.arc = { t: 0, k: o.k, y: P.aim, p: [...P.p] }; A.big = P.giant > 0; }
    else if (k === 'splash') { this.spray(o.p, 14, 2.4); this.mk.ring(o.p, 3, 0.4, RIM); S.fx('splash'); }
    else if (k === 'stomp' || k === 'slam') { this.spray(o.p, 34, o.r, 8); this.mud(o.p, 16, o.r); this.mk.ring(o.p, o.r * 1.5, 0.7, RIM); S.fx('boom'); S.fx('splash'); this.jolt(k === 'stomp' ? 0.7 : 0.55); }
    else if (k === 'lift') { S.fx('magic'); this.mk.ring(g(P.p), 5, 0.7, RIM); this.jolt(0.15); }
    else if (k === 'crush') { if (o.n) { S.fx('boom', 0.8); this.mk.ring(g(o.p), 15, 0.8, RIM); this.jolt(0.35 + Math.min(0.4, o.n * 0.008)); } }
    else if (k === 'thud') { const d = Math.hypot(o.p[0] - this.cam.p[0], o.p[2] - this.cam.p[2]); if (d < 45 && rnd() < 0.5) { this.spray(o.p, 4, 1, 3); this.mud(o.p, 2, 0.8); if (rnd() < 0.3) S.fx('thud', clamp(1 - d / 45) * 0.7); } }
    else if (k === 'spear') S.fx('cast'); else if (k === 'volley') { S.fx('swing'); S.fx('magic', 0.7); this.jolt(0.3); this.mk.ring(g(P.p), 6, 0.5, RIM); }
    else if (k === 'stuck') { if (rnd() < 0.3) { this.spray(o.p, 3, 0.8, 3); if (rnd() < 0.25) S.fx('stone', 0.4); } }
    else if (k === 'takeoff') { S.fx('jump'); this.mud(g(P.p), 12, 2.2); this.mk.ring(g(P.p), 4, 0.5, RIM); } else if (k === 'land') S.fx('roll');
    else if (k === 'giant') { S.fx('boom', 0.7); S.fx('magic'); this.gp = null; this.q.length = 0; this.jolt(0.5); } else if (k === 'unmake') { if (this.gp) { this.spray([this.gp[0], this.gp[1] + 6, this.gp[2]], 60, 7, 3); S.fx('splash'); } }
    else if (k === 'stab') { const i = o.i; this.C.play(i, 'atk', { force: true, fade: 0.08, speed: 1.35 }); this.busy[i] = 0.8; this.cs[i] = -1; }
    else if (k === 'draw' || k === 'loose') { const u = this.L.U.findIndex((U) => U.x === o.p[0] && U.z === o.p[2]), sh = k === 'loose'; for (let i = 0; i < this.L.n; i++) if (this.L.unit[i] === u && this.L.st[i] === ST.MARCH) { this.C.play(i, sh ? 'atk' : 'ready', { force: sh, fade: 0.12 }); this.busy[i] = sh ? 0.6 : 0.75; this.cs[i] = -1; } if (sh) S.fx('bow'); else H.say('ธนูกำลังมา ขยับหลบ', 1.2); }
    else if (k === 'hurt') { S.fx('hurt'); this.jolt(0.2); H.hurt(); } else if (k === 'jump') S.fx('jump'); else if (k === 'rout') { S.fx('crowd', 0.5); H.say('กองทหารแตกทัพ', 1.6); }
    else if (k === 'no') H.no(o.k); else if (k === 'win' || k === 'lose') { S.fx(k === 'win' ? 'win' : 'bad'); this.done = k === 'win' ? 2.2 : 2.6; this.slow = 1; if (document.pointerLockElement) document.exitPointerLock(); }
  }
  update(dt, I = {}) {
    const L = this.L; if (!L) return; this.slow = Math.max(0, this.slow - dt); const h = dt * (this.slow > 0 ? 0.35 : 1); let cmd; if (this.auto) { cmd = L.bot(); this.yaw += Math.atan2(Math.sin(cmd.aim - Math.PI - this.yaw), Math.cos(cmd.aim - Math.PI - this.yaw)) * (1 - Math.exp(-2 * dt)); } else { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), x = I.x || 0, y = I.y || 0; cmd = { ...I, x: -s * y + c * x, z: -c * y - s * x, aim: this.yaw + Math.PI }; }
    this.kp = { ...cmd, hit: { ...(this.kp?.hit || {}), ...(cmd.hit || {}) } }; if (L.update(h, this.kp)) this.kp = null; this.sync(h); this.pose(h); { const q = L.P.p; this.C.focus = [q[0], q[1] + 1, q[2]]; } this.mk.update(h, this.cam.p); this.shake *= Math.exp(-dt * 5); this.eye(dt); if (L.over && this.done > 0 && (this.done -= dt) <= 0) this.app.hud.result(L.over === 'win', L);
  }
  /** สถานะของทหาร → ตำแหน่ง ทิศ ท่า */
  sync(dt) {
    const L = this.L, C = this.C, T = L.t; for (let i = 0; i < L.n; i++) {
      const s = L.st[i], o = i * 3, q = i * 4; C.on[i] = s === ST.GONE ? 0 : 1; if (s === ST.GONE) continue; C.p[o] = L.x[i]; C.p[o + 1] = L.y[i]; C.p[o + 2] = L.z[i]; const y = L.yaw[i] / 2, sy = Math.sin(y), cy = Math.cos(y);
      if (s === ST.LIFT || s === ST.FALL) { const w = s === ST.LIFT ? clamp((L.tm[i] - L.dl[i]) / 1.1) : 1, a = L.tl[i] * w * 0.6 + Math.sin(T * 1.7 + i) * 0.05 * w, sa = Math.sin(a), ca = Math.cos(a); /* เอียงคนละข้าง ไหล่ขึ้นก่อนบ้าง เท้าห้อยบ้าง */ if (i & 1) { C.q[q] = cy * sa; C.q[q + 1] = sy * ca; C.q[q + 2] = -sy * sa; C.q[q + 3] = cy * ca; } else { C.q[q] = sy * sa; C.q[q + 1] = sy * ca; C.q[q + 2] = cy * sa; C.q[q + 3] = cy * ca; } } else { C.q[q] = 0; C.q[q + 1] = sy; C.q[q + 2] = 0; C.q[q + 3] = cy; }
      C.dis[i] = s === ST.DEAD ? clamp((L.tm[i] - 3.6) / 1.5) : 0; if (L.hit[i]) { L.hit[i] = 0; C.tint[q + 3] = 0.22; } else if (C.tint[q + 3] > 0) C.tint[q + 3] = Math.max(0, C.tint[q + 3] - dt * 3);
      if (this.busy[i] > 0) { this.busy[i] -= dt; if (s < 2) continue; this.busy[i] = 0; }
      const v = L.sp[i], k = s === ST.DEAD ? 5 : s === ST.LIFT || s === ST.FALL ? 3 : s === ST.STUN ? 4 : s === ST.DODGE && L.tm[i] > L.dl[i] ? 6 : v > 3.3 ? 2 : v > 0.35 ? 1 : 0; if (k !== this.cs[i]) { this.cs[i] = k; C.play(i, CL[k][2], { fade: k === 3 ? 0.35 : k === 5 ? 0.08 : 0.18, at: k < 4 ? L.ph[i] * 1.5 : 0, force: k > 3 }); } if (k === 1) C.sp[i] = clamp(v / 1.7, 0.6, 1.7); else if (k === 2) C.sp[i] = clamp(v / 4.4, 0.8, 1.4); else C.sp[i] = 1;
    } C.tick(dt);
  }
  go(n, o) { if (!n) return; this.A.anim.play(n, o); if (this.L.P.giant > 0) this.q.push([this.L.t + 0.24, n, o]); }
  pose(dt) {
    const L = this.L, P = L.P, A = this.A, m = A.mv, c = A.cl, a = P.act; let s, n, o = {};
    if (L.over === 'lose') { s = 'ko'; n = m.die; o = { loop: false }; } else if (a?.k === 'atk') { const q = m.combo[a.n]; s = 'atk' + a.n; n = q[0]; const d = A.model.clips[n]?.dur || 0.7; o = { loop: false, speed: d / a.dur, fade: 0.07 }; if (a.t < dt * 1.5) this.st = ''; } else if (a?.k === 'lift') { s = a.t < 0.55 ? 'lift' : 'bear'; n = s === 'lift' ? c.lift : c.bear || c.lift; o = { loop: s === 'bear', fade: 0.2 }; } else if (a?.k === 'spear') { s = 'cast'; n = c.cast; } else if (a?.k === 'call') { s = this.st === 'cast' || this.st === 'throw' ? 'throw' : /^(lift|bear|crush)$/.test(this.st) ? 'crush' : 'call'; n = c[s]; o = { loop: false, fade: 0.1, speed: s === 'call' ? 1.15 : 1 }; }
    else if (P.fly) { s = P.fly < 0.3 ? 'up' : P.sp > 5 ? 'fly' : 'hover'; n = s === 'up' ? m.jump : c[s]; o = { loop: s !== 'up', fade: 0.3 }; } else if (!P.ground) { s = 'fall'; n = m.fall || m.jump; o = { fade: 0.2 }; } else if (L.over === 'win') { s = 'win'; n = m.cheer; } else { s = P.sp > 7 ? 'sprint' : P.sp > 2.4 ? 'run' : P.sp > 0.3 ? 'walk' : 'idle'; n = m[s] || m.run; o = { fade: 0.18 }; }
    if (s !== this.st) { this.st = s; this.go(n, { ...o, force: true }); } A.anim.update(dt); this.bank = damp(this.bank || 0, P.fly ? clamp(P.turn * 1.2, -0.6, 0.6) : 0, 5, dt); const q = qMul(qAxis(UP, P.yaw), qAxis(Z, -this.bank)); A.q = q; A.M = mTRS(P.p, q, [1, 1, 1], A.M); A.c = [P.p[0], P.p[1] + 0.9, P.p[2]]; A.tint[3] = P.hurt > 0 ? P.hurt * 1.6 : 0;
    // ร่างยักษ์: เล่นท่าเดียวกันช้ากว่า 0.24 วิ และหมุนตัวหนักกว่า
    const B = this.B; this.rise = damp(this.rise, P.giant > 0.5 ? 1 : 0, P.giant > 0.5 ? 2.4 : 5, dt); if (this.rise > 0.02) { const F = [Math.sin(P.aim), 0, Math.cos(P.aim)], want = [P.p[0] + F[0] * 8.5 + F[2] * 5, 0, P.p[2] + F[2] * 8.5 - F[0] * 5]; if (!this.gp) { this.gp = want; this.gy = P.aim; B.anim.play(m.idle, { force: true, fade: 0 }); } while (this.q.length && this.q[0][0] <= L.t) { const [, k, x] = this.q.shift(); B.anim.play(k, { ...x, speed: (x.speed || 1) * 0.72 }); } this.gp = this.gp.map((v, i) => damp(v, want[i], 1.8, dt)); this.gy += Math.atan2(Math.sin(P.aim - this.gy), Math.cos(P.aim - this.gy)) * (1 - Math.exp(-2.2 * dt)); this.gp[1] = this.h(this.gp[0], this.gp[2]) - 4.4 - (1 - this.rise) * 11; B.anim.update(dt); B.M = mTRS(this.gp, qAxis(UP, this.gy), [8.5, 8.5, 8.5], B.M); B.c = [this.gp[0], this.gp[1] + 8, this.gp[2]]; B.dis = this.rise < 0.9 ? (0.9 - this.rise) * 0.7 : 0; if (dt > 0) for (let i = 0; i < 3; i++) { const a = rnd() * 6.283, g = this.h(this.gp[0], this.gp[2]); this.pop([this.gp[0] + Math.sin(a) * 3.6, g + 0.3, this.gp[2] + Math.cos(a) * 3.6], { v: [0, 2.5 + rnd() * 3, 0], g: 7, life: 0.7, s0: 0.22, s1: 0.05, c: AQ }); } }
    if (this.arc && (this.arc.t += dt) > 0.24) this.arc = null; this.wg = P.wing;
  }
  eye(dt) {
    const L = this.L, P = L.P, c = this.cam, tall = Math.max(1, 1.12 * innerHeight / innerWidth), g = P.giant > 0.5, fl = !!P.fly; this.cd = damp(this.cd, (g ? 12.5 : fl ? 8.4 : 5.4) * tall, 3, dt); this.cu = damp(this.cu, g ? 3.4 : fl ? 1.9 : 1.75, 3, dt); this.pz = damp(this.pz ?? P.p[1], P.p[1], 12, dt); const cp = Math.cos(this.pitch), d = [-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp], s = [-d[2] / cp, 0, d[0] / cp], k = this.shake * 0.14 * FEEL.shake, j = (n) => Math.sin(this.app.time * 67 + n * 2.1) * k; c.dir = norm(d);
    const f = [P.p[0] + s[0] * 0.75, this.pz + this.cu, P.p[2] + s[2] * 0.75], p = mad(f, d, -this.cd); c.p = [p[0] + j(1), Math.max(p[1], this.h(p[0], p[2]) + 0.6) + j(2), p[2] + j(3)]; c.fov = damp(c.fov, (fl ? 1.08 : 0.95) + (P.sp > 7 ? 0.05 : 0), 4, dt);
  }
  /** ปีกน้ำ: แขนปีกสองท่อน ขนปลายกางเป็นพัดจากข้อมือ ขนกลางห้อยจากแขน และขนคลุมสั้นทับด้านบน · w = กางแค่ไหน */
  wings(ents) {
    const w = this.wg, P = this.L.P, A = this.A; if (w < 0.02) return; const t = this.L.t, fp = Math.sin(t * (P.sp > 5 ? 3.2 : 4.6)) * 0.3 * w, b = A.anim.bone('spine_03', [0, 0, 0]), O = mPoint(A.M, [b[0], b[1] + 0.1, b[2] - 0.16]);
    for (const s of [-1, 1]) {
      const at = (x, y, z) => add(O, qRot(A.q, [s * x, y, z])), D = (a, back) => qRot(A.q, norm([s * Math.cos(a), Math.sin(a), -back])), put = (p, a, l, th, back = 0.32) => { const d = D(a, back), f = qRot(A.q, [0, 0, 1]), n = norm(sub(f, mul(d, d[0] * f[0] + d[1] * f[1] + d[2] * f[2]))), r = cross(d, n); ents.push({ model: this.bl, M: [r[0] * th, r[1] * th, r[2] * th, 0, d[0] * l, d[1] * l, d[2] * l, 0, n[0] * th, n[1] * th, n[2] * th, 0, p[0], p[1], p[2], 1], c: p, r: l + 0.5, tint: [1, 1, 1, 0.25], metal: 2 }); };
      const q = (1 - w) * 1.25, a0 = 0.72 + fp - q, a1 = 0.34 + fp * 1.5 - q, l0 = 0.35 + 0.75 * w, l1 = 0.4 + 0.95 * w, S = [0.08, 0], E = [S[0] + Math.cos(a0) * l0, S[1] + Math.sin(a0) * l0], W = [E[0] + Math.cos(a1) * l1, E[1] + Math.sin(a1) * l1], z = (x) => -0.12 - x * 0.22;
      put(at(S[0], S[1], -0.05), a0, l0 * 1.12, 0.15, 0.2); put(at(E[0], E[1], z(E[0])), a1, l1 * 1.15, 0.13, 0.2);
      for (let i = 0; i < 9; i++) { const u = i / 8; put(at(W[0] - u * 0.18, W[1] - u * 0.06, z(W[0])), a1 + 0.12 - u * 1.62 * (0.35 + 0.65 * w), (2.5 - u * 0.75 - (u < 0.12 ? 0.35 : 0)) * (0.3 + 0.7 * w), 0.17, 0.42); }
      for (let i = 0; i < 9; i++) { const u = i / 8, x = u < 0.55 ? [W[0] + (E[0] - W[0]) * u / 0.55, W[1] + (E[1] - W[1]) * u / 0.55] : [E[0] + (S[0] - E[0]) * (u - 0.55) / 0.45, E[1] + (S[1] - E[1]) * (u - 0.55) / 0.45]; put(at(x[0], x[1], z(x[0])), -1.28 - u * 0.2 + fp * 0.6, (1.72 - u * 0.75) * (0.3 + 0.7 * w), 0.16, 0.36); put(at(x[0], x[1] + 0.03, z(x[0]) + 0.05), -0.95 - u * 0.35 + fp * 0.6, (0.85 - u * 0.25) * (0.3 + 0.7 * w), 0.13, 0.2); }
    }
  }
  draw(ents, chars) {
    const L = this.L, P = L.P, B = this.bl, put = (p, d, l, w, g = 0.4) => ents.push({ model: B, M: mTRS(p, toY(d), [w, l, w]), c: p, r: l, tint: [1, 1, 1, g], metal: 2, noShadow: true }); chars.push(this.A); if (this.rise > 0.02 && this.gp) chars.push(this.B); this.wings(ents);
    if (P.act?.k === 'spear') { const n = Math.floor(P.act.got), F = norm([Math.sin(P.aim), -0.22, Math.cos(P.aim)]); for (let i = 0; i < n; i++) { const k = clamp((P.act.got - i) / 14), p = L.rack(i); p[1] += Math.sin(L.t * 3 + i) * 0.05; put(p, F, 1.5 * k, 0.055, 0.5); } } for (const s of L.spears) put(s.on ? mad(s.p, s.d, -1.2) : s.p, s.d, 1.7, 0.06 * (s.on ? clamp((1.6 - s.life) * 2) : 1) + 1e-3, 0.5);
    const am = this.W.defs.get('arrow').model; for (const a of L.arrows) { const d = norm(a.v); ents.push({ model: am, M: mTRS(a.p, qMul(qAxis(UP, Math.atan2(d[0], d[2])), qAxis(X, -Math.asin(clamp(d[1], -1, 1)))), [1, 1, 1]), c: a.p, r: 1, tint: [0.5, 0.45, 0.4, 0] }); }
  }
  /** เส้นน้ำและแถบฟัน ต่อท้ายบัฟเฟอร์ของ Marks */
  extra() {
    const L = this.L; if (!L) return; const K = this.mk, P = L.P, e = this.cam.p; let n = 0; if (P.act?.k === 'lift' || L.t < this.until) for (let i = 0; i < L.n && n < 90; i++) if (L.st[i] === ST.LIFT && L.tm[i] > L.dl[i] * 0.5) {
      n++; const x = L.x[i], z = L.z[i], g = this.h(x, z), top = L.y[i] + 0.9, ph = L.ph[i] * 6.283, S = 5; let a = null; for (let k = 0; k <= S; k++) { const u = k / S, w = Math.sin(u * 3.14), tw = ph + u * 4 + L.t * 1.6, p = [x + Math.sin(tw) * 0.55 * w + Math.cos(ph) * (1 - u) * 0.7, g + (top - g) * u, z + Math.cos(tw) * 0.55 * w + Math.sin(ph) * (1 - u) * 0.7]; if (a) { const d = sub(p, a), s = norm(cross(d, sub(e, a))), r0 = 0.15 * (1 - (k - 1) / S * 0.75), r1 = 0.15 * (1 - u * 0.75); K.quad(mad(a, s, -r0), mad(a, s, r0), mad(p, s, -r1), mad(p, s, r1), WET, 2.95, 2.95); K.quad(mad(a, s, -r0 * 0.3), mad(a, s, r0 * 0.3), mad(p, s, -r1 * 0.3), mad(p, s, r1 * 0.3), AQ, 0.45, 0.45); } a = p; }
    }
    const A = this.arc; if (A) { const f = clamp(A.t / 0.15), k = 1 - clamp((A.t - 0.08) / 0.16), dir = A.k === 1 ? -1 : 1, sp = A.k === 2 ? 5.2 : 2.5, N = 16, y = P.p[1] + 1.05; for (let i = 0; i < N * f; i++) { const g = (q) => A.y + dir * (q / N - 0.5) * sp, a = g(i), b = g(i + 1), R0 = 1.7, R1 = 4, v = (q, r, h) => [P.p[0] + Math.sin(q) * r, y + h, P.p[2] + Math.cos(q) * r], u = (i + 1) / N, t = (q) => (q / N - 0.5) * dir * (A.k === 2 ? 0 : 0.9); K.quad(v(a, R0, t(i) * 0.4), v(a, R1, t(i)), v(b, R0, t(i + 1) * 0.4), v(b, R1, t(i + 1)), AQ, 0.7 * k * u, 0.7 * k * u); } }
  }
  lights() { const L = this.L, o = []; if (!L) return o; const P = L.P, c = this.A.c; if (P.act?.k === 'spear') o.push({ p: [c[0], c[1] + 2, c[2]], c: [0.6, 5 * P.act.got / SPEARS, 5.6 * P.act.got / SPEARS], r: 8 }); else if (P.act?.k === 'lift') { const s = L.spot(13); o.push({ p: [s[0], s[1] + 2.5, s[2]], c: [0.4, 4, 4.6], r: 14 }); } if (this.wg > 0.1) o.push({ p: [c[0], c[1] + 0.6, c[2]], c: [0.2, 1.8 * this.wg, 2.1 * this.wg], r: 5 }); if (this.rise > 0.1 && this.gp) o.push({ p: [this.gp[0], this.gp[1] + 7, this.gp[2]], c: [0.4, 5 * this.rise, 5.6 * this.rise], r: 16 }); return o; }
}
