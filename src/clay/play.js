// ฉากกองดินปั้น: เทของเล่นลงถาด แตะดึงออกแล้วกองถล่มจริง · ตัวอย่างการใช้ engine/clay.js pile.js pick.js
import { mTRS, mPoint, qAxis, qMul, qRot, qNorm, norm, sub, clamp, damp, hex3, rng } from '../engine/math.js';
import { boundsOf } from '../engine/gltf.js';
import { sculpt } from '../engine/clay.js';
import { Pile, shape } from '../engine/pile.js';
import { pick } from '../engine/pick.js';
import { blankScene } from '../game/level.js';
import { h, icon } from '../editor/dom.js';
import { TOYS } from './toys.js';
export const HALF = 2.5, COUNT = 48, KEYS = Object.keys(TOYS), I = [0, 0, 0, 1];
const TRAY = { pal: ['#c98a5e', '#e9b48f'], lumps: [{ c: 1, slab: [[0, -0.12, 0], [HALF + 0.3, 0.12, HALF + 0.3], 0.1] }, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => ({ c: 0, slab: [[x * (HALF + 0.15), 0.12, z * (HALF + 0.15)], x ? [0.15, 0.36, HALF + 0.3] : [HALF + 0.3, 0.36, 0.15], 0.12] }))] };
export function claySceneData() {
  const s = blankScene(); return { ...s, name: 'กองดินปั้น', rules: { mode: 'clay' }, env: { hour: 9.6, clouds: 0.35, fog: 0.6, wind: 0.5, exposure: 1, cycle: 0 } };
}
/** ปั้นก้อนดินเป็นโมเดลของเอนจิ้น */
export function clayModel(lumps, pal, clay = 1) {
  const m = sculpt(lumps), n = m.pos.length / 3, L = pal.map(hex3), col = new Float32Array(n * 4), pos = Float32Array.from(m.pos), idx = Uint32Array.from(m.idx);
  for (let i = 0; i < n; i++) { col.set(L[m.ci[i]] || L[0], i * 4); col[i * 4 + 3] = 1; }
  const mat = { name: 'clay', base: [1, 1, 1, 1], metal: 0, rough: 0.62, map: null, mr: null, nm: null, nmScale: 1, em: [0, 0, 0], cut: 0, blend: false, two: false, gl: null, clay };
  return { geo: { pos, nrm: Float32Array.from(m.nrm), uv: new Float32Array(n * 2), jo: null, we: null, col, idx, parts: [{ mat, start: 0, count: idx.length }] }, bounds: boundsOf(pos), skin: null, clips: {} };
}
export class ClayPlay {
  constructor(app) { Object.assign(this, { app, W: app.W, fx: app.fx, S: app.S, show: true, on: false, cam: { p: [0, 6, 9], dir: [0, -0.5, -1], fov: 0.62 }, tracers: { data: new Float32Array(0), n: 0 }, yaw: 0.6, pitch: 0.72, zoom: 1, models: {}, shapes: {}, fly: [] }); }
  begin() { this.on = true; this.W.setPlay(true); for (const e of this.W.ents) if (e.role === 'start' || e.def.zone) e.hidden = true; this.root = this.W.terrain.height(0, 0) + 0.26; this.todo = KEYS.filter((k) => !this.models[k]); this.reset(); }
  end() { this.on = false; this.W.setPlay(false); this.fly = []; }
  /** ปั้นโมเดลทีละชนิดต่อเฟรม หน้าจอจึงไม่ค้าง */
  make(k) { const T = TOYS[k]; this.shapes[k] = shape(T.solid); this.models[k] = T.pal.map((p) => { const m = clayModel(T.lumps, p); this.app.R.upload(m); return m; }); }
  reset(n = COUNT, seed = 7) { this.r = rng(seed); this.kinds = []; this.left = n; this.wait = 0; this.acc = 0; this.fly = []; this.pile = new Pile({ wall: [HALF, HALF], onhit: (b, v) => { if (v > 1.4 && (this.quiet || 0) <= 0) { this.quiet = 0.06; this.S.fx('thud', Math.min(0.35, v * 0.05)); } } }); }
  pour() { const r = this.r, id = this.kinds.length, k = KEYS[id % KEYS.length], a = r() * 6.2832, d = Math.sqrt(r()) * 1.3; this.kinds.push([k, (r() * TOYS[k].pal.length) | 0]); this.pile.add(id, this.shapes[k], [Math.cos(a) * d, 3.4, Math.sin(a) * d], qNorm([r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5])); this.left--; }
  more(n = 10) { if (this.kinds.length + this.left < 400) this.left += Math.min(n, 100 - this.pile.b.length - this.left); }
  shake() { for (const b of this.pile.b) b.push((Math.random() - 0.5) * 4, 2.5 + Math.random() * 2, (Math.random() - 0.5) * 4, 1); this.S.fx('door'); }
  model(id) { const [k, c] = this.kinds[id]; return this.models[k][c]; }
  /** ตำแหน่งโมเดลในโลก (จุดศูนย์ถ่วงของฟิสิกส์ไม่ตรงกับกลางโมเดล) */
  at(b) { const o = qRot(b.q, b.sh.off); return [b.x - o[0], b.y - o[1] + this.root, b.z - o[2]]; }
  things() { return this.pile.b.map((b) => ({ id: b.id, model: this.model(b.id), p: this.at(b), q: b.q, c: [b.x, b.y + this.root, b.z], r: b.sh.R + 0.12 })); }
  tap(x, y, w, hh, rad) { if (!this.cam.vp) return null; const t = pick(this.things(), this.cam, x, y, w, hh, rad); if (!t) return null; this.pile.remove(t.id); this.fly.push({ id: t.id, p: t.p, q: t.q, t: 0 }); this.S.fx('click'); this.fx.burst(t.c, 8, { sp: 2, life: 0.4, s0: 0.1, s1: 0.02, c: [1.4, 1, 0.6], a: 1, kind: 1, g: 5 }); return t.id; }
  update(dt, inp) {
    if (inp?.drag) { this.yaw -= inp.drag[0] * 0.006; this.pitch = clamp(this.pitch + inp.drag[1] * 0.004, 0.2, 1.35); } if (inp?.zoom) this.zoom = clamp(this.zoom * inp.zoom, 0.6, 1.8); if (inp?.tap) this.tap(...inp.tap); this.quiet = Math.max(0, (this.quiet || 0) - dt);
    if (this.todo.length) this.make(this.todo.shift()); else { this.acc = Math.min(this.acc + dt, 0.05); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; if (this.left > 0 && --this.wait <= 0) { this.wait = 6; this.pour(); } this.pile.step(1 / 60); } }
    if (!this.tray) { this.tray = clayModel(TRAY.lumps, TRAY.pal, 0.3); this.app.R.upload(this.tray); }
    for (const f of this.fly) f.t += dt / 0.55; this.fly = this.fly.filter((f) => f.t < 1); const c = this.cam, bar = Math.min(0.3, 85 / innerHeight), D = 9.6 * this.zoom * Math.max(1.16 / (1 - bar), 1.36 * innerHeight / innerWidth), P = [Math.sin(this.yaw) * Math.cos(this.pitch) * D, Math.sin(this.pitch) * D, Math.cos(this.yaw) * Math.cos(this.pitch) * D], look = [0, this.root + 0.35 - 7 * bar, 0]; c.p = [P[0], look[1] + P[1], P[2]]; c.dir = norm(sub(look, c.p));
  }
  draw(ents) {
    const put = (m, p, q, s = 1) => { const M = mTRS(p, q, [s, s, s]); ents.push({ model: m, M, c: mPoint(M, m.bounds.c), r: m.bounds.r * s, tint: [1, 1, 1, 0] }); }; if (this.tray) put(this.tray, [0, this.root, 0], I);
    for (const b of this.pile.b) put(this.model(b.id), this.at(b), b.q); for (const f of this.fly) { const e = f.t * f.t; put(this.model(f.id), [f.p[0], f.p[1] + f.t * 2.4, f.p[2]], qMul(qAxis([0, 1, 0], f.t * 5), f.q), Math.max(0.01, 1 - e)); }
  }
  lights() { return []; }
}
export class ClayInput {
  constructor(app) {
    this.app = app; this.on = false; this.clear(); const c = app.canvas; let q = null;
    addEventListener('keydown', (e) => { if (!this.on || e.repeat) return; if (e.code === 'Escape') app.stop(); else if (e.code === 'Space' && !e.target.matches?.('button')) { e.preventDefault(); if (app.G.cast) app.G.cast(); else app.G.shake(); } else if (e.code === 'KeyR') app.G.reset?.(); });
    c.addEventListener('pointerdown', (e) => { if (this.on && !q) { q = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, mv: false }; c.setPointerCapture?.(e.pointerId); } });
    c.addEventListener('pointermove', (e) => { if (!this.on || q?.id !== e.pointerId) return; if (!q.mv && Math.hypot(e.clientX - q.sx, e.clientY - q.sy) < 8) return; if (q.mv) { this.d[0] += e.clientX - q.x; this.d[1] += e.clientY - q.y; } q.mv = true; q.x = e.clientX; q.y = e.clientY; });
    c.addEventListener('pointerup', (e) => { if (q?.id !== e.pointerId) return; if (this.on && !q.mv) { const r = c.getBoundingClientRect(); this.t = [q.sx - r.left, q.sy - r.top, r.width, r.height, e.pointerType === 'mouse' ? 12 : 24]; } q = null; }); c.addEventListener('pointercancel', (e) => { if (q?.id === e.pointerId) q = null; });
    c.addEventListener('wheel', (e) => { if (this.on) { e.preventDefault(); this.z *= Math.exp(e.deltaY * 0.001); } }, { passive: false });
  }
  clear() { this.d = [0, 0]; this.z = 1; this.t = null; } begin() { this.on = true; this.clear(); } end() { this.on = false; }
  read() { const o = { drag: this.d[0] || this.d[1] ? this.d : null, zoom: this.z !== 1 ? this.z : 0, tap: this.t }; this.clear(); return o; }
}
export class ClayHud {
  constructor(app) { const b = (t, f) => h('button.bt', { type: 'button', onclick: f }, t); this.tx = h('span.clt', { role: 'status' }); this.root = h('div', { id: 'cl', hidden: true }, h('button.stx', { type: 'button', 'aria-label': 'กลับไปแก้ฉาก', onclick: () => app.stop() }, icon('left')), h('div.clb', null, this.tx, b('เขย่า', () => app.G.shake()), b('เพิ่ม 10 ชิ้น', () => app.G.more()), b('เทใหม่', () => app.G.reset()))); document.body.insertBefore(this.root, document.getElementById('load')); }
  show(on) { this.root.hidden = !on; } off() { }
  tick(G) { const t = G.todo.length ? 'กำลังปั้น' : `${G.pile.b.length} ชิ้น · แตะเพื่อดึงออก`; if (t !== this.was) this.tx.textContent = this.was = t; }
}
