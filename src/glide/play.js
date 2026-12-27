// ฉากร่อนเหนือหมู่เกาะ: ตัวอย่างการใช้ engine/glide.js เมฆนุ่ม Puffs และกล้องเอียงมองไกล
import { mTRS, mPoint, qAxis, qMul, qRot, norm, sub, clamp, lerp, damp, dampAngle, smooth, fbm, hex3, rng } from '../engine/math.js';
import { Terrain } from '../engine/terrain.js';
import { Puffs } from '../engine/fx.js';
import { Glider, steer, through } from '../engine/glide.js';
import { cap, box, ell } from '../engine/clay.js';
import { clayModel } from '../clay/play.js';
import { h, icon } from '../editor/dom.js';
const Y = [0, 1, 0], N = 9, GAP = 82, Z0 = 440, START = [0, 172, 520], X = (z) => 95 * Math.sin((Z0 - z) / 135) * smooth(START[2], 330, z), H = (z) => 157 - (Z0 - z) * 0.186;
/** ห่วงเรียงตามแนวร่อน ลาดเท่ากับมุมที่เครื่องร่อนเองพอดี */
export const RINGS = [...Array(N).keys()].map((i) => { const z = Z0 - i * GAP; return { p: [X(z), H(z), z], n: norm([X(z - 2) - X(z + 2), 0, -4]), r: 10 }; });
export function glideTerrain() {
  const T = new Terrain(1400, 281); for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) {
    const x = i * T.cell - 700, z = k * T.cell - 700, n = fbm(x * 0.0052 + 5, z * 0.0052 + 2, 4), edge = smooth(690, 560, Math.max(Math.abs(x), Math.abs(z))); let v = -7 + smooth(0.4, 0.6, n) * 11 + smooth(0.52, 0.8, n) * (24 + 60 * fbm(x * 0.013, z * 0.013, 4)); v = lerp(-7, v, edge);
    T.h[k * T.res + i] = Math.min(v, 58, Math.max(-7, H(clamp(z, -260, 520)) - 24 + Math.abs(x - X(z)) * 0.4)); // เปิดทางใต้แนวบิน
  } T.touch(); return T;
}
export function glideScene() { const T = glideTerrain(); return { naka: 1, name: 'ร่อนเหนือหมู่เกาะ', rules: { mode: 'glide' }, env: { hour: 9.4, clouds: 0.4, fog: 0.42, wind: 1, exposure: 1, cycle: 0 }, ents: [{ k: 'start', p: [0, T.height(0, 520), 520], rot: [0, 180, 0] }], terrain: T.save() }; }
const PLANE = { pal: ['#f0552b', '#fff0d8', '#1fa79c'], lumps: [
  { c: 0, n: 26, k: 0.12, w: 0.003, add: [cap([0, 0, -1.1], [0, 0.05, 1.3], 0.24, 0.09), ell([0, 0.16, -0.45], [0.2, 0.2, 0.42])] },
  ...[-1, 1].flatMap((s) => [{ c: 1, n: 24, k: 0.03, w: 0.003, add: [box([s * 1.05, 0.06, -0.25], [0.95, 0.045, 0.34], 0.04, [0, s * -10, s * 5])] }, { c: 2, n: 10, w: 0.002, add: [box([s * 2.02, 0.15, -0.08], [0.2, 0.05, 0.3], 0.04, [0, s * -10, s * 5])] }]),
  { c: 1, n: 14, w: 0.002, add: [box([0, 0.1, 1.2], [0.6, 0.04, 0.2], 0.035)] }, { c: 2, n: 12, w: 0.002, add: [box([0, 0.36, 1.22], [0.04, 0.3, 0.2], 0.035)] }] };
const RING = { pal: ['#ffffff'], lumps: [{ c: 0, lathe: [[...Array(11).keys()].map((i) => { const a = i / 10 * Math.PI * 2; return [1 + 0.045 * Math.cos(a), 0.045 * Math.sin(a)]; }), 56] }] };
export class GlidePlay {
  constructor(app) { Object.assign(this, { app, W: app.W, fx: app.fx, S: app.S, show: true, on: false, cam: { p: [0, 180, 530], dir: [0, 0, -1], up: [0, 1, 0], fov: 1, near: 0.3, far: 3200 }, tracers: { data: new Float32Array(0), n: 0 }, g: new Glider({ speed: 44, sink: 0.185 }), sky: new Puffs() }); }
  begin() {
    this.on = true; this.W.setPlay(true); for (const e of this.W.ents) if (e.role === 'start' || e.def.zone) e.hidden = true; if (!this.plane) for (const [k, o, c] of [['plane', PLANE, 0.25], ['ring', RING, 0]]) this.app.R.upload(this[k] = clayModel(o.lumps, o.pal, c));
    this.sky.l = []; const r = rng(4); for (let i = 0; i < 26; i++) { const z = 560 - r() * 1250, s = r() < 0.5 ? -1 : 1; this.sky.cloud([X(z) + s * (110 + r() * 480), 70 + r() * 130, z], 16 + r() * 24, r); } this.app.scene.parts = this.sky; this.app.R.smAll = true; this.reset();
  }
  end() { this.on = false; this.W.setPlay(false); this.app.scene.parts = this.fx; }
  reset() { this.at = 0; this.got = 0; this.st = RINGS.map(() => 0); this.done = false; this.spawn(); }
  /** เริ่มใหม่หลังห่วงล่าสุดที่ผ่านมา */
  spawn() { const q = this.at ? RINGS[this.at - 1] : null; this.g.reset(q ? [q.p[0], q.p[1] + 2, q.p[2]] : START, q ? Math.atan2(q.n[0], -q.n[2]) : 0); this.ya = this.g.yaw; this.ga = this.g.gam; this.down = 0; this.old = null; }
  update(dt, inp = {}) {
    const g = this.g; if (this.down > 0) { if ((this.down -= dt) <= 0) this.done ? this.reset() : this.spawn(); } else {
      const n = Math.max(1, Math.ceil(dt * 60)); for (let k = 0; k < n && !this.down; k++) {
        const was = [...g.p]; g.step(dt / n, inp.auto || this.done ? steer(g, this.done ? [g.p[0] + 60, g.p[1] - 9, g.p[2] - 40] : RINGS[this.at].p) : inp);
        if (!this.done) { const t = through(was, g.p, RINGS[this.at]); if (t) { this.st[this.at] = t; if (t > 0) { this.got++; g.boost = 0.9; this.S.fx('gem'); this.fx.burst(g.p, 24, { sp: 9, life: 0.7, s0: 0.35, s1: 0.03, c: [2.6, 1.9, 0.6], a: 0 }); } if (++this.at >= N) this.done = true; } }
        if (g.p[1] < Math.max(0, this.W.terrain.height(g.p[0], g.p[2])) + 0.6) { this.down = 1.1; this.S.fx('thud'); for (let i = 0; i < 22; i++) this.fx.add({ p: [...g.p], v: [(Math.random() - 0.5) * 14, 2 + Math.random() * 7, (Math.random() - 0.5) * 14], g: 3, life: 1, s0: 0.8, s1: 3.4, c: [1, 1, 1], a: 0.8, kind: 4 }); }
      }
      const T = [-1, 1].map((s) => this.tip(s)), O = this.old || T, m = Math.min(12, Math.ceil(Math.hypot(...sub(T[0], O[0])) / 0.4)); this.old = T; for (let j = 1; j <= m; j++) { for (const s of [-1, 1]) this.fx.add({ p: O[(s + 1) / 2].map((v, k) => lerp(v, T[(s + 1) / 2][k], j / m)), v: [0, 0, 0], life: 0.7, s0: 0.2, s1: 0.75, c: s < 0 ? [1.25, 0.5, 0.32] : [0.4, 1.1, 1], a: 0.3, kind: 4 }); }
    }
    const c = this.cam, v = clamp((g.v - 30) / 55), U = 1.5; this.ya = dampAngle(this.ya, g.yaw, 6, dt); this.ga = damp(this.ga, g.gam, 5, dt); const cg = Math.cos(this.ga), f = [Math.sin(this.ya) * cg, Math.sin(this.ga), -Math.cos(this.ya) * cg], B = lerp(7.5, 9.5, v) * (innerHeight > innerWidth ? 1.25 : 1); c.p = [g.p[0] - f[0] * B, g.p[1] - f[1] * B + U, g.p[2] - f[2] * B]; c.p[1] = Math.max(c.p[1], Math.max(0, this.W.terrain.height(c.p[0], c.p[2])) + 1.2);
    c.dir = norm(sub([g.p[0] + f[0] * 18, g.p[1] + f[1] * 18 + U * 0.5, g.p[2] + f[2] * 18], c.p)); const rl = g.roll * 0.35; c.up = [Math.cos(this.ya) * Math.sin(rl), Math.cos(rl), Math.sin(this.ya) * Math.sin(rl)]; c.fov = damp(c.fov, lerp(0.95, 1.2, v) + (g.boost > 0 ? 0.06 : 0), 4, dt);
  }
  quat() { const g = this.g; return qMul(qAxis(Y, -g.yaw), qMul(qAxis([1, 0, 0], g.gam + 0.06), qAxis([0, 0, 1], -g.roll))); }
  tip(s) { const o = qRot(this.quat(), [s * 2.2, 0.15, 0.2]); return this.g.p.map((v, i) => v + o[i]); }
  draw(ents) {
    const put = (m, p, q, s, tint, o) => { const M = mTRS(p, q, [s, s, s]); ents.push({ model: m, M, c: mPoint(M, m.bounds.c), r: m.bounds.r * s, tint, ...o }); }; if (!(this.down > 0)) put(this.plane, this.g.p, this.quat(), 1, [1, 1, 1, 0]);
    RINGS.forEach((q, i) => { if (this.st[i] > 0) return; const on = i === this.at && !this.done; put(this.ring, q.p, qMul(qAxis(Y, -Math.atan2(q.n[0], -q.n[2])), qAxis([1, 0, 0], Math.PI / 2)), q.r, [...hex3(this.st[i] < 0 ? '#8a94a0' : on ? '#ff9a1f' : '#19c9bd'), on ? 2.2 : this.st[i] ? 0.1 : 0.7], { noShadow: true }); }); this.sky.build(this.cam, this.fx);
  }
  lights() { return []; }
}
export class GlideInput {
  constructor(app) {
    this.app = app; this.on = false; this.clear(); const c = app.canvas, K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'sp' };
    addEventListener('keydown', (e) => { if (!this.on) return; if (e.code === 'Escape') return app.stop(); if (e.code === 'KeyR' && !e.repeat) return app.G.reset(); if (K[e.code] && !(e.code === 'Space' && e.target.matches?.('button'))) { e.preventDefault(); this.k[K[e.code]] = true; } }); addEventListener('keyup', (e) => { if (K[e.code]) this.k[K[e.code]] = false; }); addEventListener('blur', () => this.clear());
    c.addEventListener('pointerdown', (e) => { if (this.on && !this.q) { this.q = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { c.setPointerCapture(e.pointerId); } catch { } } }); c.addEventListener('pointermove', (e) => { const q = this.q; if (q?.id !== e.pointerId) return; q.dx = clamp((e.clientX - q.x) / 60, -1, 1); q.dy = clamp((e.clientY - q.y) / 60, -1, 1); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(t, (e) => { if (this.q?.id === e.pointerId) this.q = null; });
  }
  clear() { this.k = {}; this.q = null; this.dive = false; } begin() { this.on = true; this.clear(); } end() { this.on = false; this.clear(); }
  read() { const k = this.k, q = this.q; return { x: clamp((k.r ? 1 : 0) - (k.l ? 1 : 0) + (q?.dx || 0), -1, 1), y: clamp((k.u ? 1 : 0) - (k.d ? 1 : 0) - (q?.dy || 0), -1, 1), dive: !!k.sp || this.dive, auto: this.auto }; }
}
export class GlideHud {
  constructor(app) {
    this.app = app; this.tx = h('span', { role: 'status' }); this.sp = h('b'); this.al = h('b'); const dv = h('button.bt.gdv', { type: 'button' }, 'ดิ่ง'), set = (v) => (e) => { e.preventDefault(); app.inputG.dive = v; }; dv.addEventListener('pointerdown', set(true)); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) dv.addEventListener(t, set(false));
    this.root = h('div', { id: 'gli', hidden: true }, h('button.stx', { type: 'button', 'aria-label': 'กลับไปแก้ฉาก', onclick: () => app.stop() }, icon('left')), h('div.gtx', null, this.tx), h('div.gnm', null, h('span', null, this.sp, ' กม./ชม.'), h('span', null, this.al, ' ม.')), h('div.gbt', null, h('button.bt', { type: 'button', onclick: () => app.G.reset() }, 'เริ่มใหม่'), dv)); document.body.insertBefore(this.root, document.getElementById('load'));
  }
  show(on) { this.root.hidden = !on; } off() { }
  tick(G) { const put = (k, e, t) => { if (this[k] !== t) e.textContent = this[k] = t; }; put('a', this.tx, G.done ? `ลอดได้ ${G.got} จาก ${N} ห่วง` : G.at === 0 ? (this.app.touch ? 'ลากนิ้วบังคับ ลอดห่วงสีส้ม' : 'ลูกศรหรือ WASD บังคับ เว้นวรรคดิ่ง') : `ห่วง ${G.at + 1} จาก ${N} · ลอดแล้ว ${G.got}`); put('b', this.sp, String(Math.round(G.g.v * 3.6))); put('c', this.al, String(Math.max(0, Math.round(G.g.p[1] - Math.max(0, G.W.terrain.height(G.g.p[0], G.g.p[2])))))); }
}
