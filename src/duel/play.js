// โหมดดวลแรงโน้มถ่วง: ฉาก กล้อง ท่า เอฟเฟกต์ เสียง · กติกาอยู่ใน sim.js
import { mTRS, qAxis, qMul, qRot, norm, sub, add, mul, mad, len, clamp, smooth, damp, rng } from '../engine/math.js';
import { Terrain } from '../engine/terrain.js';
import { Animator } from '../engine/anim.js';
import { Marks } from '../engine/marks.js';
import { Impact } from '../engine/impact.js';
import { shards, Debris, cracks } from '../engine/shatter.js';
import { cleanChar } from '../game/cast.js';
import { FEEL } from '../game/feel.js';
import { Duel, KIT, other } from './sim.js';
const GY = 2.4, UP = [0, 1, 0], r3 = (v) => Math.round(v * 1000) / 1000, BLUE = [0.12, 0.2, 0.55], AMB = [3.4, 1.5, 0.4];
/** ลานคอนกรีตจมดิน ผนังลาดล้อมรอบ เสาพังได้ */
export function duelScene() {
  const T = new Terrain(110, 221), E = []; for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 55, z = k * T.cell - 55, d = Math.hypot(x, z), o = (k * T.res + i) * 4; T.h[k * T.res + i] = GY + smooth(31, 40, d) * 7 - smooth(44, 54, d) * 14; T.paint[o] = 255 * smooth(31, 28, d); T.paint[o + 1] = 255 * smooth(28, 31, d); } T.touch();
  const at = (x, z, ry, s, y = GY - 0.3, o = {}) => E.push({ k: 'b_concrete', p: [r3(x), r3(y), r3(z)], rot: [0, r3(ry), 0], s: s.map(r3), ...o });
  const N = 12; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, S = Math.sin(a), C = Math.cos(a); for (const [r, h, w] of [[27, 5.5, 15], [29.2, 10, 16.2], [31.6, 14.5 + (i % 3) * 2, 17.6]]) at(S * r, C * r, a * 57.29578, [w, h, 2.4], GY - 0.4, { name: 'ผนังลาน' }); at(Math.sin(a + 0.2618) * 25.7, Math.cos(a + 0.2618) * 25.7, a * 57.29578 + 15, [1.6, 12, 2.2], GY - 0.4, { name: 'ครีบผนัง' }); }
  const R = rng(5); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832 + 0.35, d = 10.5 + (i % 3) * 3.2; at(Math.sin(a) * d, Math.cos(a) * d, 0, [1.3, 3.4 + R() * 2.6, 1.3], GY - 0.2, { name: 'เสา (พังได้)' }); }
  E.push({ k: 'start', p: [0, GY, 7], rot: [0, 180, 0] }); return { naka: 1, name: 'ลานดวลแรงโน้มถ่วง', rules: { mode: 'duel' }, env: { hour: 15.6, clouds: 0.7, fog: 1.1, wind: 0.6, exposure: 1.05, cycle: 0 }, ents: E, terrain: T.save() };
}
const CLIP = { vela: { atk: 'fling', s1: 'lift', s2: 'press', s3: 'heave', guard: 'ward', hold: 'bear' }, phupha: { atk: ['cross', null, 'high'], s1: 'burst', s2: 'rush', s3: 'drop', guard: 'brace' } };
export class DuelPlay {
  constructor(app) { Object.assign(this, { app, W: app.W, fx: app.fx, S: app.S, show: true, on: false, inked: true, cam: { p: [0, 6, 12], dir: [0, -0.3, -1], fov: 0.86 }, I: new Impact(), who: null, lv: 0.6, shake: 0, slow: 0, yaw: 0, side: 1 }); this.tracers = this.mk = new Marks((x, z) => this.W.terrain.height(x, z)); this.deb = new Debris((x, z) => this.W.terrain.height(x, z), 170); }
  begin() {
    const W = this.W, T = W.terrain; this.on = true; W.setPlay(true); this.T0 = { h: T.h.slice(), p: T.paint.slice() }; this.gone = []; for (const e of W.ents) if (e.role === 'start' || e.def.zone || e.anim) e.hidden = true;
    if (!this.st) { this.st = shards('concrete'); for (const m of this.st) this.app.R.upload(m); const g = W.defs.get('b_concrete')?.model.geo.parts[0].mat.gl; if (g) for (const m of this.st) for (const p of m.geo.parts) { p.mat.gl = { ...p.mat.gl, map: g.map, nm: g.nm }; p.mat.nmScale = 1; p.mat.base = p.mat.base.map((v, i) => (i < 3 ? Math.min(1, v * 2) : v)); } }
    this.A = {}; for (const k in KIT) { const c = cleanChar({ mon: k }), model = W.cast.model(c), mv = W.lib.moves(c, model), q = (n) => W.lib.clip(model, 'lib:a:fist.' + n), cl = {}; for (const a in CLIP[k]) cl[a] = Array.isArray(CLIP[k][a]) ? CLIP[k][a].map((n) => (n ? q(n) : W.lib.clip(model, 'lib:m:Hook'))) : q(CLIP[k][a]); cl.fly = q('blown'); model.keep = true; this.A[k] = { k, model, mv, cl, anim: new Animator(model), M: null, c: [0, 0, 0], r: 1.7, tint: [1, 1, 1, 0], glow: 0 }; }
    this.who = null; this.reset(); this.app.hud.lobby();
  }
  /** เริ่มยกใหม่ พื้นกับเสากลับเหมือนเดิม */
  reset() {
    const W = this.W, T = W.terrain; if (this.dug) { T.h.set(this.T0.h); T.paint.set(this.T0.p); T.touch(); this.dug = false; } for (const e of this.gone) { e.gone = e.hidden = false; W.attach(e); } for (const e of W.ents) if (e.fd) e.fd = e.dis = 0; this.gone = [];
    this.mk.clear(); this.deb.clear(); this.fx.l.length = 0; this.I.clear(); this.I.soft = FEEL.shake === 0; this.slow = 0; this.shake = 0; this.done = 0; this.cx = null;
    const walls = W.ents.filter((e) => e.k === 'b_concrete' && !e.hidden && e.s[0] <= 3 && e.s[2] <= 3 && e.s[1] < 8 && Math.hypot(e.p[0], e.p[2]) < 23).map((e) => ({ e, hp: 45, a: [e.p[0] - e.s[0] / 2, e.p[1], e.p[2] - e.s[2] / 2], b: [e.p[0] + e.s[0] / 2, e.p[1] + e.s[1], e.p[2] + e.s[2] / 2] }));
    this.D = new Duel({ phys: W.phys, height: (x, z) => T.height(x, z), walls, seed: (Math.random() * 1e6) | 0, on: (k, o) => this.ev(k, o), dent: (x, z, r, d) => { this.dug = true; T.dent(x, z, r, d, GY - 1.2); } }); this.me = this.D.get(this.who || 'vela');
    for (const k in this.A) { const a = this.A[k]; a.st = ''; a.tip = 0; a.fell = false; a.anim.keep(null); a.anim.play(a.mv.idle, { force: true, fade: 0 }); }
  }
  pick(who) { this.who = who; this.reset(); this.app.hud.lab(); }
  end() { if (!this.on) return; this.who = null; this.reset(); this.on = false; this.W.setPlay(false); this.D = null; this.fx.l.length = 0; }
  pop(p, o) { this.fx.add({ p: [...p], ...o }); }
  dust(p, n, r, s = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (1.5 + Math.random() * 3) * r * 0.5, g = 0.2 + Math.random() * 0.09; this.pop([p[0] + Math.sin(a) * r * 0.5, p[1] + 0.15, p[2] + Math.cos(a) * r * 0.5], { v: [Math.sin(a) * v, 0.5 + Math.random() * 1.4, Math.cos(a) * v], life: 0.8 + Math.random() * 0.8, s0: 0.35 * s, s1: 1.5 * s, c: [g * 1.15, g, g * 0.88], a: 0.5, drag: 2.4 }); } }
  crack(p, r, n = 9) { const l = cracks(p[0], p[2], r, (Math.random() * 1e5) | 0, n); for (const c of l) { c.w = c.w.map((w) => w * 0.5); c.p = c.p.filter((_, i, q) => i % 2 === 0 || i === q.length - 1); c.w = c.w.filter((_, i, q) => i % 2 === 0 || i === q.length - 1); } const main = l.filter((c) => c.d === 0); for (const R of [0.32, 0.6]) for (let i = 0; i < main.length; i++) { const A = main[i].p, B = main[(i + 1) % main.length].p, g = (q) => q[Math.min(q.length - 1, Math.round(R * (q.length - 1)))], a = g(A), b = g(B); if (Math.random() < 0.72 && Math.hypot(a[0] - b[0], a[1] - b[1]) < r) { const m = [(a[0] + b[0]) / 2 + (Math.random() - 0.5) * r * 0.12, (a[1] + b[1]) / 2 + (Math.random() - 0.5) * r * 0.12]; l.push({ p: [a, m, b], w: [0.011 * r, 0.006 * r, 0.011 * r], d: R }); } } this.mk.crack(p, l); }
  jolt(k) { this.shake = Math.max(this.shake, k); }
  /** เหตุการณ์จากกติกา → ภาพและเสียง */
  ev(k, o) {
    const S = this.S, I = this.I; if (/^(hit|return|stone)$/.test(k) && !I.cut) this.vic = o.f; if (k === 'ko') this.vic = this.D.f.find((f) => f.k !== o.win); const g = (p) => [p[0], this.W.terrain.height(p[0], p[2]), p[2]];
    if (k === 'hit') { this.A[o.f.k].glow = 1; if (o.pin) return; this.fx.burst(o.p, o.heavy ? 16 : 7, { sp: o.heavy ? 8 : 4, life: 0.35, s0: 0.12, c: [3, 2.4, 1.6], g: 6 }); S.fx(o.heavy ? 'boom' : 'thud'); this.jolt(o.heavy ? 0.5 : 0.18); if (o.heavy && o.n > 7) { I.hit(o.n > 17 ? 'heavy' : 'light', o.p, 0.07); I.wave(o.p, 5, 0.5); } }
    else if (k === 'absorb') { const b = o.heavy || o.n > 5; S.fx('parry', b ? 0.8 : 0.4); I.wave(this.D.mid(o.f), b ? 3 : 1.7, 0.35, b ? 0.9 : 0.5); this.A[o.f.k].hold = 1; for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, e = Math.random() - 0.2, c = this.D.mid(o.f); this.pop([c[0] + Math.sin(a) * 1.6, c[1] + e * 1.4, c[2] + Math.cos(a) * 1.6], { v: [-Math.sin(a) * 5, -e * 4.4, -Math.cos(a) * 5], life: 0.3, s0: 0.12, s1: 0.03, c: AMB, kind: 2, drag: 0 }); } if (b) this.jolt(0.2); }
    else if (k === 'block') { S.fx('block'); I.wave(o.p || this.D.mid(o.f), 2.4, 0.35, 0.8); }
    else if (k === 'lift') { S.fx('magic'); const p = g(o.f.ch.p); this.crack(p, 2.6, 7); this.dust(p, 10, 2.4, 0.7); this.mk.ring(p, 4, 0.5, BLUE); I.wave(this.D.mid(o.f), 4, 0.6, 0.6); this.jolt(0.12); }
    else if (k === 'hurl' || k === 'push') { S.fx('swing'); I.wave(mad(this.D.mid(o.f), [Math.sin(o.f.yaw), 0, Math.cos(o.f.yaw)], 1), k === 'push' ? 3.6 : 1.4, 0.3, 0.8); }
    else if (k === 'mark') { S.fx('cast'); this.mk.mark(o.p, o.r, o.t, [0.35, 0.5, 1.6]); }
    else if (k === 'crater') { S.fx('boom'); this.crack(o.p, o.r * 1.9, 11); this.dust(o.p, 26, o.r); this.deb.burst('concrete', [o.p[0], o.p[1] + 0.2, o.p[2]], 26, { sp: 8, size: [0.05, 0.24], spread: o.r * 0.7 }); this.deb.slabs('concrete', o.p[0], o.p[2], o.r, 9, 0.7, 2.6); I.wave(add(o.p, [0, 0.5, 0]), 8, 0.6); this.jolt(0.6); }
    else if (k === 'meteor') { S.fx('cast'); I.wave(this.D.mid(o.f), 5, 0.5); this.jolt(0.3); }
    else if (k === 'burst') { S.fx('boom', 0.5 + o.k); const p = mad(this.D.mid(o.f), [Math.sin(o.f.yaw), 0, Math.cos(o.f.yaw)], 0.9); I.wave(p, 4 + 8 * o.k, 0.6, 0.6 + 0.6 * o.k); this.dust(g(p), 12, 2); this.jolt(0.25 + 0.5 * o.k); }
    else if (k === 'rip') { this.deb.burst('concrete', [o.p[0], o.p[1] + 0.2, o.p[2]], 5 + (o.k * 8) | 0, { sp: 5 + 5 * o.k, size: [0.05, 0.16 + 0.2 * o.k], spread: o.w * 0.6 }); this.deb.slabs('concrete', o.p[0], o.p[2], o.w, 3, 0.45 + 0.4 * o.k, 2.4); this.dust(o.p, 4, o.w); this.jolt(0.15 + 0.2 * o.k); }
    else if (k === 'return') { if (o.k > 0.3) { I.cool = 0; I.hit(o.k > 0.75 ? 'final' : 'heavy', o.p, 0.1); } I.wave(o.p, 9, 0.7); }
    else if (k === 'stone') { this.deb.burst('concrete', o.q.p, o.big ? 12 : 6, { sp: o.big ? 7 : 4, size: [0.03, o.big ? 0.22 : 0.12] }); if (o.big && I.hit('heavy', o.q.p, 0.09)) { I.wave(o.q.p, 8, 0.6); this.jolt(0.6); S.fx('boom'); } }
    else if (k === 'land') { if (o.s > 2.4) { this.dust(o.p, 3, 0.7, 0.6); S.fx('stone', Math.min(0.6, o.s * 0.08)); } }
    else if (k === 'chip') { this.deb.burst('concrete', o.p, 9, { sp: 4, size: [0.04, 0.16] }); S.fx('stone'); }
    else if (k === 'wall') { const e = o.w.e; if (e) { e.gone = e.hidden = true; this.W.detach(e); this.gone.push(e); } this.deb.burst('concrete', o.p, 34, { sp: 7, size: [0.08, 0.4], spread: 1.2, life: 3 }); this.dust(g(o.p), 22, 1.8, 1.4); S.fx('boom'); this.jolt(0.45); }
    else if (k === 'swing') S.fx('swing'); else if (k === 'jump') S.fx('jump');
    else if (k === 'cast') { const a = this.A[o.f.k]; a.st = ''; if (o.f.k === 'vela' && o.k === 's3') { S.fx('magic'); this.mk.ring(g(o.f.ch.p), 5, 0.9, BLUE); } }
    else if (k === 'no') { if (o.f.k === this.who) this.app.hud.no(o.k); }
    else if (k === 'ko') { I.cool = 0; I.hit('final', o.p, 0.16); I.wave(o.p, 12, 1); this.slow = 1.6; this.jolt(0.7); S.fx(this.who && o.win !== this.who ? 'bad' : 'win'); this.done = 2.6; }
  }
  /** ปุ่มทิศตามกล้อง */
  wish(I) { const d = this.cam.dir, l = Math.hypot(d[0], d[2]) || 1, f = [d[0] / l, d[2] / l], x = I.x || 0, y = I.y || 0; return { ...I, x: f[0] * y - f[1] * x, z: f[1] * y + f[0] * x }; }
  update(dt, inp = {}) {
    const D = this.D; if (!D) return; const k = this.I.update(dt); this.slow = Math.max(0, this.slow - dt); const h = dt * k * (this.slow > 0 ? 0.3 : 1);
    if (h > 0) { if (this.who) this.keep = { ...inp, hit: { ...(this.keep?.hit || {}), ...(inp.hit || {}) } }; const cmd = {}; for (const f of D.f) cmd[f.k] = f.k === this.who ? this.wish(this.keep || inp) : D.bot(f, this.lv); D.update(h, cmd); this.keep = null; } else if (inp.hit && Object.keys(inp.hit).length) this.keep = { ...inp, hit: { ...(this.keep?.hit || {}), ...inp.hit } }; // ปุ่มที่กดตอนภาพหยุดไม่หาย
    this.deb.update(h); if (h > 0) for (const q of D.M.l) if (q.by && Math.random() < 0.12) this.pop([q.p[0], q.p[1] - q.s * 0.4, q.p[2]], { v: [0, -0.8, 0], life: 0.5, s0: 0.07, s1: 0, c: [0.5, 0.46, 0.4], a: 1, g: 5 });
    if (h > 0) for (const q of D.M.l) if (q.hot > 0) for (let i = 0; i < (q.big ? 2 : 1); i++) { const u = Math.random() * h; this.pop(mad(q.p, q.v, -u), { v: mul(q.v, 0.06), life: q.big ? 0.55 : 0.32, s0: q.s * 0.55, s1: q.s * 1.1, c: [0.42, 0.4, 0.38], a: 0.42, drag: 3 }); }
    { const z = h > 0 && this.core(); if (z) for (let i = 0; i < 4; i++) { const e = norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]); this.pop(mad(z.p, e, 2.6), { v: mul(e, -7), life: 0.36, s0: 0.1, s1: 0.03, c: [0.8, 1.2, 3], kind: 2, drag: 0 }); this.pop(z.p, { life: 0.12, s0: 0.3 + 0.5 * z.k, s1: 0.2, c: [0.16, 0.26, 0.75], kind: 2 }); } }
    for (const f of D.f) this.pose(f, h); this.mk.update(h, this.cam.p); this.shake *= Math.exp(-dt * 6); this.eye(dt);
    if (D.over && (this.done -= dt) <= 0 && this.done > -9) { if (this.who) { this.done = -10; this.app.hud.result(D.over === this.who); } else if (this.done < -1) this.reset(); }
  }
  pose(f, dt) {
    const a = this.A[f.k], A = a.anim, m = a.mv, P = f.ch.p, C = a.model.clips; a.glow *= Math.exp(-dt * 9); a.hold = (a.hold || 0) * Math.exp(-dt * 4); const go = (n, o) => { if (n) A.play(n, o); }; A.keep(f.guard ? a.cl.guard : f.held && f.st === 'move' && !f.act ? a.cl.hold : null);
    if (f.act) { let n = a.cl[f.act.k]; if (Array.isArray(n)) n = n[f.act.n]; const q = C[n]; if (a.st !== 'act') { go(n, { loop: false, force: true, fade: 0.08 }); a.st = 'act'; } if (q) { const hf = f.act.k === 's3' && f.k === 'phupha' ? 0.54 : 0.42, i = f.act.t < f.act.hit; if (A.cur) A.cur.speed = i ? q.dur * hf / f.act.hit : q.dur * (1 - hf) / (f.act.dur - f.act.hit); } }
    else if (f.st !== a.st || f.st === 'move' || f.st === 'guard') { const s = f.st; if (s === 'ko') { if (!f.ch.ground || this.I.cut) { if (a.st !== s) go(a.cl.fly, { loop: true, force: true, fade: 0.06 }); a.fell = false; } else if (!a.fell) { a.fell = true; go(m.die, { loop: false, force: true }); } } else if (s === 'fly' && a.cl.fly) { if (a.st !== s) go(a.cl.fly, { loop: true, force: true, fade: 0.07 }); } else if (/^(hit|break|fly|pin)$/.test(s)) { if (a.st !== s) go(s === 'pin' ? m.sit || m.hit : m.hit, { loop: s === 'pin', force: s !== 'pin', speed: s === 'fly' ? 0.6 : 1 }); } else if (!f.ch.ground && f.ch.air > 0.08) go(m.fall || m.jump, {}); else if (this.D.over === f.k && this.done < 1.7) go(m.cheer, { loop: true }); else if (f.sp > 0.4) { const w = f.sp < 2.6, p = m.pace || [1.55, 4.6, 6.2]; go(w ? m.walk : m.run, { speed: clamp(f.sp / (w ? p[0] : p[1]), 0.6, 1.7) }); } else go(m.idle, {}); a.st = s; }
    A.sway?.(f.sp, f.ch.v[1], 0, Math.max(dt, 1e-4)); A.update(dt); const air = f.st === 'fly' || (f.st === 'ko' && !a.fell); a.tip = air ? damp(a.tip || 0, f.ch.ground && f.t < 0.5 && f.st === 'fly' ? 0.35 : 0.95, 22, dt) : damp(a.tip || 0, 0, 9, dt); /* ปลิว: เอียงทั้งตัวรอบสะโพก เท้าจึงพ้นพื้น */
    const tq = qMul(qAxis(UP, f.yaw), qAxis([1, 0, 0], -a.tip)), hp = [0, 0.92, 0], off = sub(hp, qRot(tq, hp)); a.M = mTRS(add(P, [off[0], Math.max(0, off[1]) * 0.6, off[2]]), tq, [1, 1, 1], a.M || undefined); a.c = [P[0], P[1] + 0.9, P[2]];
    a.tint = f.k === 'phupha' && (f.C.k > 0.05 || a.hold > 0.05) && a.glow < 0.3 ? [1, 0.72, 0.42, f.C.k * 0.35 + a.hold * 0.6] : [1, 1, 1, a.glow * 0.9];
    if (f.k === 'phupha' && f.C.k > 0.2 && dt > 0 && Math.random() < f.C.k * 0.5) this.pop([P[0] + (Math.random() - 0.5) * 0.8, P[1] + 0.4 + Math.random() * 1.2, P[2] + (Math.random() - 0.5) * 0.8], { v: [0, 1.6, 0], life: 0.45, s0: 0.09, s1: 0, c: AMB, kind: 2 });
  }
  /** กล้อง: เล่นเอง = หลังไหล่หันหาคู่ต่อสู้ · ดูบอท = มองข้าง */
  eye(dt) {
    const D = this.D, c = this.cam, tall = Math.max(1, 1.15 * innerHeight / innerWidth), a = D.get(this.who || 'vela').ch.p, b = D.foe(D.get(this.who || 'vela')).ch.p, d = [b[0] - a[0], 0, b[2] - a[2]], l = Math.hypot(d[0], d[2]) || 1, u = [d[0] / l, 0, d[2] / l], s = [-u[2], 0, u[0]]; let to, look; const lift = (this.up = damp(this.up || 0, D.f[0].act?.k === 's3' ? 1 : 0, 6, dt));
    if (this.who) { const R = 4.6 * tall + Math.min(2, l * 0.1) + lift * 2.6; to = add(add([a[0], a[1] + 2.5, a[2]], mul(u, -R)), mul(s, 1.25 + (this.sd = damp(this.sd || 0, D.get(this.who).guard || D.get(this.who).act?.k === 's1' ? 1.5 : 0, 5, dt)))); look = [a[0] + u[0] * Math.min(l, 9) * 0.62, (a[1] + 1.1) * 0.6 + (b[1] + 1.1) * 0.4 + lift * 1.1, a[2] + u[2] * Math.min(l, 9) * 0.62]; } else { const m = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) * 0.4 + Math.min(a[1], b[1]) * 0.6 + 1.2, (a[2] + b[2]) / 2], R = (5 + l * 0.75) * tall; const t = this.app.time * 0.12, w = [Math.sin(t), 0, Math.cos(t)]; to = add(m, add(mul(w, R), [0, 1.5 + l * 0.12, 0])); look = m; }
    const r = Math.hypot(to[0], to[2]); if (r > 24.6) { to[0] *= 24.6 / r; to[2] *= 24.6 / r; to[1] += (r - 24.6) * 0.6; } const from = this.who ? [a[0], a[1] + 1.6, a[2]] : look, v = sub(to, from), L = len(v), w = this.W.phys.ray(from, mul(v, 1 / L), L, { terrain: false }); if (w && !D.walls.some((q) => q.e === w.col?.ent)) to = mad(from, v, Math.max(0.25, (w.t - 0.3) / L)); to[1] = Math.max(to[1], this.W.terrain.height(to[0], to[2]) + 0.5);
    const ik = this.I.ink(); if (ik) { if (!this.shot) this.shot = this.frame(ik.p, u, s, l, a, b, tall); const q = this.shot; q.t += dt; c.p = mad(q.p, q.d, q.t * 0.9); c.dir = q.d; return; } this.shot = null;
    if (!this.cx) this.cx = { p: to, l: look }; const e = this.cx, q = this.who ? 7 : 2.6; e.p = e.p.map((x, i) => damp(x, to[i], q, dt)); e.l = e.l.map((x, i) => damp(x, look[i], q * 1.3, dt)); const j = (n) => Math.sin(this.app.time * 71 + n * 2.3) * this.shake * 0.16 * FEEL.shake; c.p = [e.p[0] + j(1), e.p[1] + j(2), e.p[2] + j(3)]; c.dir = norm(sub(e.l, c.p));
  }
  /** มุมตัดตอนปะทะ: มองจากด้านข้าง ใกล้พอให้เห็นท่า · ไกลกันมากจับคนที่โดน */
  frame(p, u, s, l, a, b, tall) {
    const v0 = this.vic ? this.D.mid(this.vic) : p, both = l < 4.2, m = both ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1, (a[2] + b[2]) / 2] : v0, R = (both ? 3.3 + l * 0.55 : 3.4) * tall; let best = null;
    for (const k of [1, -1]) for (const w of [0.25, 0.6]) { const v = norm([s[0] * k + u[0] * w, -0.04, s[2] * k + u[2] * w]), e = this.W.phys.ray(m, v, R + 0.4, { terrain: false }), t = e ? Math.max(1.2, e.t - 0.4) : R; if (!best || t > best.t + 0.2) best = { t, v }; }
    const q = mad(m, best.v, best.t); q[1] = Math.max(q[1], this.W.terrain.height(q[0], q[2]) + 0.35); return { p: q, d: norm(sub(m, q)), m, t: 0 };
  }
  draw(ents, chars) {
    { const c = this.cam.p; for (const w of this.D.walls) { const e = w.e; if (e.gone) continue; let v = 0; for (const k in this.A) { const q = this.A[k].c, dx = q[0] - c[0], dz = q[2] - c[2], L = dx * dx + dz * dz || 1, t = clamp(((e.p[0] - c[0]) * dx + (e.p[2] - c[2]) * dz) / L, 0, 0.92); if (Math.hypot(e.p[0] - c[0] - dx * t, e.p[2] - c[2] - dz * t) < 1.5) v = 1; } e.fd = damp(e.fd || 0, v, 12, 1 / 60); e.dis = e.fd > 0.9 ? 2 : e.fd > 0.02 ? 1 + e.fd : 0; } } /* บังตัวละคร = หายทั้งต้น เหลือแต่เงา ไม่ค้างเป็นลายจุด */
    for (const k in this.A) { const a = this.A[k]; a.dis = Math.hypot(...sub(a.c, this.cam.p)) < 1.5 ? 1.75 : 0; chars.push(a); }
    const sh = this.shot, bar = (p, r) => { if (!sh) return false; const v = sub(p, sh.p), t = v[0] * sh.d[0] + v[1] * sh.d[1] + v[2] * sh.d[2], L = len(sub(sh.m, sh.p)); return t < L + 0.6 && len(sub(v, mul(sh.d, t))) < r + 1.3; }; /* ภาพหมึก: ไม่ให้หินบังตัวละคร */
    for (const q of this.D.M.l) { if (bar(q.p, q.s)) continue; const s = q.s * 0.78; ents.push({ model: this.st[q.i % this.st.length], M: mTRS(q.p, q.q, [s, s, s]), c: q.p, r: s * 1.4, tint: q.by ? [0.8, 0.88, 1.15, 0.05] : [1, 1, 1, 0] }); } const n0 = ents.length; this.deb.draw(ents, (k, i) => this.st[i % this.st.length]); if (sh) for (let i = ents.length - 1; i >= n0; i--) if (ents[i].r > 0.16 && bar(ents[i].c, 0)) ents.splice(i, 1);
  }
  extra(sc) { sc.ink = this.I.ink(); sc.waves = this.I.rings(); }
  core() { const v = this.D.get('vela'); if (v.act?.k !== 's3' || v.act.fired) return null; const p = v.ch.p; return { p: [p[0], p[1] + 3.9, p[2]], k: clamp(v.act.t / v.act.hit) }; }
  lights() { const o = [], p = this.D.get('phupha'), v = this.D.get('vela'); if (p.C.k > 0.1) o.push({ p: this.D.mid(p), c: [9 * p.C.k, 4 * p.C.k, 1 * p.C.k], r: 5 }); const z = this.core(); if (z) o.push({ p: z.p, c: [4 * z.k, 6 * z.k, 14 * z.k], r: 10 }); if (v.held) o.push({ p: add(this.D.mid(v), [0, 0.8, 0]), c: [1.2, 1.8, 4], r: 5 }); return o; }
}
