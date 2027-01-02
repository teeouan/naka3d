// โหมดโชว์ท่า: คอมโบ 5 อาวุธที่อบไว้ 120 เฟรม/วินาที กล้องกำกับ เส้นแสงตามใบหอก ผ้าสะบัด ประกายไฟ · ทุกอย่างคิดจากเวลาในคอมโบ จึงหยุด เลื่อน และเล่นช้าได้
import { mTRS, norm, cross, len, sub, add, mul, mad, clamp, smooth, rng } from '../engine/math.js';
import { Terrain } from '../engine/terrain.js';
import { Animator } from '../engine/anim.js';
import { bake, curve, qBasis } from '../engine/pose.js';
import { FEEL } from '../game/feel.js';
import { cleanChar, SUPER } from '../game/cast.js';
import { snugSkirt } from './skirt.js';
import { SETS } from './sets.js';
import { Cloth, legShape } from './gear.js';
import { arrowModel } from './arms.js';
import { TwinFx, TwinHud } from './twinfx.js';
import * as FX from './effects.js';
import { h, icon } from '../editor/dom.js';
const GY = 2.4, OX = -2.4, rnd = (a, b) => a + Math.random() * (b - a), r3 = (v) => Math.round(v * 1000) / 1000;
/** ลานหินยามค่ำ ล้อมด้วยเสา โคม และซากุระ */
export function showScene() {
  const T = new Terrain(200, 201), E = [], at = (k, x, z, ry = 0, s = 1, o = {}) => E.push({ k, p: [r3(x), r3(T.height(x, z)), r3(z)], rot: [0, r3(ry), 0], s: [s, s, s], ...o }); for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 100, z = k * T.cell - 100, d = Math.hypot(x * 0.82, z), o = (k * T.res + i) * 4; T.h[k * T.res + i] = GY + smooth(14, 40, d) * (2.2 + Math.sin(x * 0.11) * 1.4 + Math.cos(z * 0.09 + x * 0.05) * 1.6) * smooth(98, 60, Math.hypot(x, z)) - smooth(76, 98, Math.hypot(x, z)) * 7; T.paint[o] = 255 * smooth(15, 11, d) * 0.9; T.paint[o + 2] = 255 * smooth(12.6, 10.6, d); } T.touch();
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2, x = Math.sin(a) * 13.4, z = Math.cos(a) * 11.2; at('pillar', x, z, a * 57.3, 1.25); if (i % 2) at('lantern_standing', Math.sin(a + 0.26) * 12.6, Math.cos(a + 0.26) * 10.5, a * 57.3 + 180, 1.2); }
  const R = rng(11); for (let i = 0; i < 95; i++) { const a = R() * 6.283, d = 17 + R() * 30, x = Math.sin(a) * d * 1.15, z = Math.cos(a) * d, q = R(); at(q < 0.42 ? 'sakura' : q < 0.7 ? 'pine_dusk' : q < 0.86 ? 'pine_a' : 'willow', x, z, R() * 360, 0.95 + R() * 0.6); } for (let i = 0; i < 60; i++) { const a = R() * 6.283, d = 14.6 + R() * 9; at(R() < 0.6 ? 'bush_dusk' : 'fern', Math.sin(a) * d * 1.15, Math.cos(a) * d, R() * 360, 0.8 + R() * 0.7); }
  E.push({ k: 'start', p: [0, GY, 7], rot: [0, 180, 0] }); return { naka: 1, name: 'ลานประลองนาคา', rules: { mode: 'show' }, env: { hour: 19.35, clouds: 0.35, fog: 1.1, wind: 0.8, exposure: 1.3, cycle: 0 }, ents: E, terrain: T.save() };
}
/** กล้องคิดเอง: สลับมุมเป็นจังหวะ ถอยและเงยตามความสูงที่ตัวละครกระโดด */
function autoCam(B, bow, reach) {
  const az = bow ? [30, 34, 12, 26, 6, 30, 40, 24] : [22, -14, 8, 28, -6, 14, 32, -10], o = [];
  for (let i = 0, t = 0; t <= B.dur + 0.01; i++, t += 0.62) { let hi = 0, tp = 0; for (let k = -4; k <= 5; k++) { const u = clamp(t + k * 0.08, 0, B.dur), q = B.spear(u); hi = Math.max(hi, B.hip(u)[1]); tp = Math.max(tp, q.p[1], q.p[1] + q.dir[1] * reach); } const up = Math.max(0, hi - 1, (tp - 2.2) * 0.6), lo = clamp((0.85 - hi) * 1.2, 0, 0.4); o.push([t, az[i % az.length], 4.3 + up * 2 - lo, 0.85 - lo * 0.6 + (i % 3) * 0.1, 0.98 + up * 0.85 - lo * 0.5, 0.2, 0.66 + up * 0.11]); }
  return o;
}
export class ComboShow {
  constructor(app) {
    Object.assign(this, { app, W: app.W, fx: app.fx, S: app.S, show: true, on: false, cam: { p: [0, 4, 8], dir: [0, 0, -1], fov: 0.62 }, tracers: { data: new Float32Array(260 * 6 * 7 * 3), n: 0 }, sets: {}, w: 'spear', tour: true, t: 0, rate: 1, free: null, orb: [0, 0.2, 1] });
  }
  /** เตรียมชุดอาวุธ: อบท่าครั้งแรกครั้งเดียว แล้วเก็บไว้ใช้ซ้ำ */
  prepare(k = this.w) {
    const D = SETS[k], R = this.app.R, o = D.base && this.sets[D.base]; let s = this.sets[k]; if (D.base && !o) { this.prepare(D.base); return this.prepare(k); }
    if (!s) { const m = o ? o.model : this.W.cast.model(cleanChar({ r: '', l: '', ...D.who })); m.keep = true; if (!o && !m.snug) { const K = this.W.cast.kits['sup_' + SUPER[D.who.hero].sex]; snugSkirt(m, K.part(K.j.who[D.who.hero]).n); m.snug = true; R.free(m); R.upload(m); } s = this.sets[k] = { model: m, B: bake(m, D.K.KEYS, D.K.OPT), cl: o ? o.cl : new Cloth(D.cloth), arm: o ? o.arm : D.make() }; s.cv = curve((D.cam || [...autoCam(s.B, D.K.OPT.bow, D.reach).filter((q) => !D.end || q[0] < D.end[0][0] - 0.3), ...(D.end || [])]).map((q) => [q[0], q.slice(1)])); s.anim = new Animator(m, { ...m.clips, combo: s.B.clip }); s.anim.play('combo', { loop: false }); s.sp = s.arm.model || s.arm; if (!o) { R.upload(s.sp); R.upload(s.cl.model); } }
    if (D.bow && !this.arrow) { this.arrow = arrowModel(); R.upload(this.arrow); }
    if (D.twin) this.twin ||= new TwinFx(this); this.w = k; this.D = D; Object.assign(this, { B: s.B, model: s.model, anim: s.anim, sp: s.sp, arm: s.arm, cl: s.cl, cv: s.cv, dur: s.B.dur, hits: D.hits, bang: null, legs: (s.legs ||= o ? o.legs : legShape(s.model, D.leg)) });
    this.swing = s.swing ||= D.swing || FX.swings(this); this.arrows = s.shots ||= D.bow ? FX.flights(this) : [];
  }
  pick(k, tour = false) { this.tour = tour; this.prepare(k); this.seek(0); this.app.hud.lab(); }
  /** เฟรมหมึกและคลื่นบิดอากาศ ใช้เฉพาะชุดดาบคู่ */
  get inked() { return !!this.D?.twin; }
  extra(sc) { sc.ink = null; sc.waves = []; if (this.D.twin) this.twin.extra(sc); }
  begin() { this.on = true; { const w = new URLSearchParams(globalThis.location?.search || '').get('w'); if (w && SETS[w] && !this.asked) { this.w = w; this.tour = false; } this.asked = true; } /* ?w=twin เปิดอาวุธนั้นเลย */ this.prepare(); this.paused = false; this.W.setPlay(true); for (const e of this.W.ents) if (e.role === 'start' || e.def.zone) e.hidden = true; this.root = this.W.terrain.height(0, 0); this.seek(0); this.app.hud.open(); }
  end() { this.on = false; this.W.setPlay(false); this.tracers.n = 0; }
  pose(t) { const a = this.anim; a.cur.t = clamp(t, 0, this.dur); a.cur.done = false; a.update(0); }
  /** จุดยึดผ้าและแคปซูลขาจากกระดูกเฟรมนี้ */
  body() { const F = this.D.fat || 1, a = this.anim, leg = (n, m, r) => { const S = this.legs[n], Q = a.mat(n), w = (v) => norm([0, 1, 2].map((c) => Q[c] * v[0] + Q[4 + c] * v[1] + Q[8 + c] * v[2])); return [a.bone(n), a.bone(m), r, r, S, w(S.u), w(S.v)]; }, b = (n) => a.bone(n), M = a.mat('pelvis'), hip = [M[12], M[13], M[14]], L = b('thigh_l'), R = b('thigh_r'), x = norm(sub(L, R)), up = norm(sub(b('spine_01'), hip)), z = norm(cross(x, up)), q = qBasis(x, cross(z, x), z); return { hip, q, caps: [leg('thigh_l', 'calf_l', 0.08), leg('calf_l', 'foot_l', 0.06), leg('thigh_r', 'calf_r', 0.08), leg('calf_r', 'foot_r', 0.06), [mad(hip, x, 0.05), mad(hip, x, -0.05), 0.15 * F, 0.15 * F], [hip, b('spine_03'), 0.15 * F, 0.17 * F]] }; }
  seek(t) { this.t = clamp(t, 0, this.dur); const t0 = Math.max(0, this.t - 0.5); this.pose(t0); const b = this.body(); this.cl.reset(b.hip, b.q); this.ct = t0; for (let i = 0; i < 70; i++) this.cl.step(1 / 120, b.hip, b.q, b.caps, [0, 0, 0]); this.drape(); this.last = this.t; this.hold = 0; }
  drape() { let n = 0; while (this.ct + 1 / 120 <= this.t + 1e-6 && n++ < 90) { this.ct += 1 / 120; this.pose(this.ct); const b = this.body(), w = Math.sin(this.ct * 2.3) * 0.8; this.cl.step(1 / 120, b.hip, b.q, b.caps, [w - 0.6, 0, w * 0.5]); } this.pose(this.t); }
  /** ความเร็วเล่น: ชะงักตอนกระแทก ช้าตอนลอยสุด */
  pace(t) { let k = 1; for (const [a, p] of this.hits) if (t >= a && t < a + 0.022 * p + 0.012) k = 0.14; for (const [a, b, c, d, m] of this.D.slow) k = Math.min(k, 1 - m * smooth(a, b, t) * (1 - smooth(c, d, t))); return k; }
  update(dt, inp) {
    if (inp?.drag) { this.orb[0] -= inp.drag[0] * 0.006; this.orb[1] = clamp(this.orb[1] + inp.drag[1] * 0.004, 0.02, 1.2); this.free = 1; } if (inp?.zoom) this.orb[2] = clamp(this.orb[2] * inp.zoom, 0.55, 2.4);
    if (!this.paused) { let left = Math.min(dt, 0.1) * this.rate; while (left > 1e-5) { const s = Math.min(left, 1 / 240); this.t += s * this.pace(this.t); left -= s; } if (this.t >= this.dur) { this.t = this.dur; this.hold += dt; if (this.hold > 1) { if (this.tour) { const l = Object.keys(SETS); this.pick(l[(l.indexOf(this.w) + 1) % l.length], true); } else this.seek(0); } } }
    this.drape(); this.events(this.last, this.t); this.last = this.t; this.camera(dt); this.ribbon();
  }
  world(p) { return [p[0] + OX, p[1] + this.root, p[2]]; }
  tip(t, s = this.D.reach) { const q = this.B.spear(t); return mad(q.p, q.dir, s); }
  /** เส้นแสงทำงานไหม ณ เวลา t (ไม่กำหนดช่วง = ตลอด) */
  live(t) { if (this.D.twin && t > 7.2) return 0.3; const l = this.D.trail; if (!l) return 1; let k = 0; for (const [a, b] of l) k = Math.max(k, smooth(a, a + 0.06, t) * (1 - smooth(b - 0.08, b, t))); return k * 0.7; }
  events(a, b) { FX.events(this, a, b); if (this.D.twin && b > a) this.twin.events(a, b); }
  tip2(t, s = this.D.reach) { const q = this.B.spear2(t); return mad(q.p, q.dir, s); }
  speed2(t) { const d = 1 / 120; return this.B.spear2 ? len(sub(this.tip2(t), this.tip2(Math.max(0, t - d)))) / d : 0; }
  speed(t) { const d = 1 / 120; return len(sub(this.tip(t), this.tip(Math.max(0, t - d)))) / d; }
  ribbon() { FX.ribbon(this); }
  /** จอเล็ก: สัดส่วนความสูงที่แผงปุ่มบังอยู่ กล้องจะยกตัวละครพ้นแผง */
  cover() { if (innerHeight > 480 && innerWidth > 560) return 0; const b = this.app.hud.root?.querySelector('.sbr'), r = b?.getBoundingClientRect(); return r?.height ? clamp((innerHeight - r.top) / innerHeight, 0, 0.5) : 0; }
  camera(dt) {
    const [az, d, y, ly, fx, fov] = this.cv(this.t), tall = innerHeight > innerWidth ? 1.55 : 1; let x = 0, z = 0; for (let i = 0; i < 9; i++) { const q = this.B.hip(this.t - 0.16 + i * 0.035); x += q[0] / 9; z += q[2] / 9; } const c = this.cam, k = this.bang ? this.bang.p * Math.exp(-(this.t - this.bang.t) * 9) * (this.t >= this.bang.t ? 1 : 0) * 0.045 * FEEL.shake : 0, j = (s) => Math.sin(this.t * 91 + s * 2.1) * k, look = [x + fx, ly, z];
    let a = az / 57.2958, D = d * this.orb[2] * tall, H = y; if (this.free) { a = this.orb[0]; D = 4.6 * this.orb[2] * tall; H = ly + Math.sin(this.orb[1]) * D; D *= Math.cos(this.orb[1]); look[0] = x; } const dn = this.cover(); if (dn) { const s = 1 / (1 - dn * 0.75); D *= s; H = look[1] + (H - look[1]) * s; const lift = Math.hypot(D, H - look[1]) * Math.tan(fov / 2) * dn; look[1] -= lift; H -= lift * 0.5; } c.p = this.world([look[0] + Math.sin(a) * D + j(1), Math.max(0.18, H) + j(2), look[2] + Math.cos(a) * D]); c.dir = norm(sub(this.world([look[0] + j(3), look[1] + j(4), look[2]]), c.p)); c.fov = fov; if (this.D.twin && !this.free && this.twin.cut(this.t)) Object.assign(c, this.twin.eye());
  }
  draw(ents, chars) {
    const y = this.root, I = [0, 0, 0, 1], M = mTRS([OX, y, 0], I, [1, 1, 1]), hip = this.world(this.B.hip(this.t)); chars.push({ model: this.model, anim: this.anim, M, c: hip, r: 1.7, tint: [1, 1, 1, 0] }); this.cl.sync(this.app.R.gl); ents.push({ model: this.cl.model, M, c: hip, r: 1.7, tint: [1, 1, 1, 0] });
    const s = this.B.spear(this.t), put = (s) => { const d = s.dir, z = norm(mad(s.z, d, -(d[0] * s.z[0] + d[1] * s.z[1] + d[2] * s.z[2]))), p = this.world(s.p); ents.push({ model: this.sp, M: mTRS(p, qBasis(cross(d, z), d, z), [1, 1, 1]), c: mad(p, d, 1), r: 1.3, tint: [1, 1, 1, 0] }); }; put(s); if (this.D.bow) FX.drawBow(this, ents, s); if (this.D.twin) { put(this.B.spear2(this.t)); this.twin.draw(ents, chars, M); }
  }
  /** ไฟตามตัว: ไฟหลักฝั่งกล้อง ไฟขอบด้านหลัง และแสงจากใบหอก */
  lights() { const h0 = this.world(this.B.hip(this.t)), c = this.cam.p, d = norm([c[0] - h0[0], 0, c[2] - h0[2]]), s = [d[2], 0, -d[0]], v = clamp((this.speed(this.t) - 6) / 14), t = this.world(this.tip(this.t, this.D.edge[1])); return [{ p: add(h0, [d[0] * 2.4 + s[0] * 1.8, 1.9, d[2] * 2.4 + s[2] * 1.8]), c: [8.5, 7.6, 6.4], r: 7 }, { p: add(h0, [-d[0] * 2 - s[0] * 1.5, 1.8, -d[2] * 2 - s[2] * 1.5]), c: [5.5, 12, 14.5], r: 7 }, ...(this.D.twin && this.twin.cut(this.t) ? [{ p: add(this.cam.p, [0, 0.12, 0]), c: [2.6, 3, 3.8], r: 2.5 }] : []), { p: t, c: mul(this.D.glow[1], 1.7 * v * this.live(this.t)), r: 4 }]; }
}
export class ShowInput {
  constructor(app) { this.app = app; this.on = false; this.d = [0, 0]; this.z = 1; const c = app.canvas; let q = null; addEventListener('keydown', (e) => { if (!this.on || e.repeat || e.target.matches?.('input,select,button') && e.code === 'Space') return; const H = app.hud; if (e.code === 'Escape') app.stop(); else if (e.code === 'Space') { e.preventDefault(); H.toggle(); } else if (e.code === 'KeyR') app.G.seek(0); else if (e.code === 'KeyS') H.slow(); else if (e.code === 'KeyC') H.view(); else if (e.code === 'KeyX') H.cb.click(); else if (/^Digit[1-6]$/.test(e.code)) { app.G.pick(Object.keys(SETS).filter((k) => !SETS[k].base)[e.code[5] - 1]); H.stop(false); } }); c.addEventListener('pointerdown', (e) => { if (this.on) { q = [e.clientX, e.clientY]; c.setPointerCapture?.(e.pointerId); } }); c.addEventListener('pointermove', (e) => { if (!this.on || !q) return; this.d[0] += e.clientX - q[0]; this.d[1] += e.clientY - q[1]; q = [e.clientX, e.clientY]; }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { q = null; }); c.addEventListener('wheel', (e) => { if (this.on) { e.preventDefault(); this.z *= Math.exp(e.deltaY * 0.001); } }, { passive: false }); }
  begin() { this.on = true; this.d = [0, 0]; this.z = 1; } end() { this.on = false; }
  read() { const o = { drag: this.d[0] || this.d[1] ? this.d : null, zoom: this.z !== 1 ? this.z : 0 }; this.d = [0, 0]; this.z = 1; return o; }
}
export class ShowHud {
  constructor(app) {
    this.app = app; const b = (t, f) => h('button.bt', { type: 'button', onclick: f }, t); this.pp = b('หยุด', () => this.toggle()); this.sl = b('ความเร็ว 100%', () => this.slow()); this.vw = b('กล้อง: กำกับ', () => this.view()); this.rg = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'เวลาในคอมโบ', oninput: (e) => { const G = app.G; G.seek(e.target.value / 1000 * G.dur); this.stop(true); } }); this.tx = h('span.sts'); this.wb = Object.entries(SETS).map(([k, d]) => { if (d.base) return null; const e = b(d.label, () => { app.G.pick(k); this.stop(false); }); e.dataset.w = k; return e; }).filter(Boolean); this.cb = b('ท่าชุด 1', () => { const G = app.G, w = G.D.base || G.w; G.pick(G.D.base || !SETS[w + 2] ? w : w + 2); this.stop(false); }); this.cb.className += ' cb'; this.root = h('div', { id: 'sw', hidden: true }, h('button.stx', { type: 'button', 'aria-label': 'กลับไปแก้ฉาก', onclick: () => app.stop() }, icon('left')), h('div.sbr', null, h('div.swp', { role: 'group', 'aria-label': 'อาวุธ' }, this.wb), h('div.srg', null, this.rg, this.tx), h('div.sbt', null, this.pp, b('เล่นใหม่', () => { app.G.seek(0); this.stop(false); }), this.sl, this.vw, this.cb))); document.body.insertBefore(this.root, document.getElementById('load'));
  }
  open() { this.stop(false); this.app.G.rate = 1; this.app.G.free = null; this.lab(); } show(on) { this.root.hidden = !on; } off() { }
  stop(v) { this.app.G.paused = v; this.pp.textContent = v ? 'เล่นต่อ' : 'หยุด'; } toggle() { this.stop(!this.app.G.paused); }
  slow() { const G = this.app.G, l = [1, 0.5, 0.25, 0.1]; G.rate = l[(l.indexOf(G.rate) + 1) % 4]; this.lab(); } view() { const G = this.app.G; G.free = G.free ? null : 1; this.lab(); }
  lab() { const G = this.app.G; this.sl.textContent = `ความเร็ว ${G.rate * 100}%`; this.vw.textContent = G.free ? 'กล้อง: หมุนเอง' : 'กล้อง: กำกับ'; this.fr = !!G.free; const w = G.D.base || G.w; this.cb.textContent = G.D.base ? 'ท่าชุด 2' : 'ท่าชุด 1'; this.cb.disabled = !SETS[w + 2]; for (const e of this.wb) e.setAttribute('aria-pressed', e.dataset.w === w); }
  tick(G, dt) { (this.tw ||= new TwinHud(this.root)).tick(G, dt); if (document.activeElement !== this.rg || !G.paused) this.rg.value = G.t / G.dur * 1000; this.rg.style.setProperty('--f', G.t / G.dur * 100 + '%'); this.tx.textContent = `${G.t.toFixed(2)} วิ`; if (!!G.free !== this.fr) this.lab(); }
}
