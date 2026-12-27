// โหมดแรลลี่บนจอ: กล้องคนขี่ หน้ารถ หน้าปัด เสียงเครื่อง ละอองน้ำ · กติกาและฟิสิกส์อยู่ใน bike.js
// แนวคิดขี่วิบากกลางฝนมุมมองคนขี่ได้จากเกม Rain Stage VIII ของ Dhruv Saroha · โค้ด โมเดล เส้นทาง และหน้าจอทำใหม่ทั้งหมด
import { mTRS, qAxis, qMul, qRot, add, mad, norm, clamp, damp, lerp } from '../engine/math.js';
import { FEEL } from '../game/feel.js';
import { Track, DS } from './track.js';
import { Bike, Stage, LEVEL } from './bike.js';
import { cockpit } from './gear.js';
const R = Math.random, UP = [0, 1, 0], X = [1, 0, 0], Z = [0, 0, 1], EYE = [0, 1.4, 0.06], BAR = [0, 1.115, -0.5];
const pref = { get: (k, d) => { try { return localStorage.getItem('naka.rally.' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('naka.rally.' + k, v); } catch { } } };
export class RallyGame {
  constructor(app, hud) { Object.assign(this, { app, W: app.W, fx: app.fx, S: app.S, hud, ride: true, on: false, phase: 'off', cam: { p: [0, 5, 0], dir: [0, 0, -1], fov: 1.1 }, tracers: { data: new Float32Array(0), n: 0 }, lens: [0, 0], vel: [0, 0, 0], opt: { lv: clamp(+pref.get('lv', 0) | 0, 0, 2), mode: 'race', from: 0 } }); hud.G = this; }
  begin() {
    const W = this.W; if (!W.ents.some((e) => e.k === 'rl_arch') || W.terrain.size !== 640) throw new Error('ฉากนี้ยังไม่มีเส้นทาง กดสร้างเส้นทางใหม่ในแผงแบบเกมก่อน');
    this.T = new Track(W.rules.seed); this.env = { height: (x, z) => W.terrain.height(x, z), wet: (x, z) => W.terrain.paintAt(x, z, 3), hit: (p, r) => W.phys.sphere(p, r) }; W.setPlay(true); for (const e of W.ents) if (e.role === 'start') e.hidden = true; Object.assign(this, { on: true, phase: 'menu', paused: false, t: 0, bob: 0, shake: 0, splash: 0, turn: 0, tilt: 0, view: null }); this.B = new Bike(this.T, this.env, this.opt.lv); this.build(); this.look(0, 0); this.hud.lobby();
  }
  end() { this.on = false; this.phase = 'off'; this.view = null; this.lens = [0, 0]; this.quiet(); this.W.setPlay(false); }
  /** หน้ารถสร้างครั้งแรกที่เข้าโหมด */
  build() {
    if (this.parts) return; const G = this.app.R, [bars, fender, screen, mat] = cockpit(); for (const m of [bars, fender, screen]) G.upload(m); const c = (this.dial = document.createElement('canvas')); c.width = 256; c.height = 148; mat.gl = { map: G.canvasTex(c) }; this.parts = [[bars, 0], [fender, 0], [screen, 1.6]].map(([model, glow], i) => ({ model, M: null, c: [0, 0, 0], r: 3, tint: [1, 1, 1, glow], turn: i !== 1 }));
  }
  key(lv = this.opt.lv) { return `${this.T.seed}.${lv}`; }
  best(lv) { try { const b = JSON.parse(pref.get(this.key(lv), 'null')); return b?.t > 0 && Array.isArray(b.splits) ? b : null; } catch { return null; } }
  start() {
    const O = this.opt, prac = O.mode === 'practice'; pref.set('lv', O.lv); this.B = new Bike(this.T, this.env, O.lv); const S = (this.Q = new Stage(this.B, prac ? null : this.best())); S.practice = prac; if (prac && O.from) { this.B.place(S.gates[O.from - 1]); S.splits = Array(O.from).fill(0); } this.phase = 'ride'; this.paused = false; this.splash = 0; this.nt = 0; this.motor(); this.hud.go(this);
  }
  update(dt, inp) {
    if (!this.on || this.paused) return; this.t += dt; this.W.tick(dt); if (this.phase === 'menu') { this.look(dt, 0); return; } const B = this.B, S = this.Q; if (inp.back && S.wait <= 0 && !S.done && B.down <= 0) { B.place(clamp(B.i, this.T.i0, this.T.i1 - 2)); S.t += 2; this.hud.say('กลับขึ้นทาง', '+2 วินาที', 1.4, false); }
    // ฟิสิกส์ก้าวละไม่เกิน 1/60 จึงเหมือนกันทุกเครื่อง
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)); for (let i = 0; i < n; i++) { S.step(dt / n, inp); for (const e of S.ev) this.stage(e); for (const e of B.ev) this.event(e); } B.ev.length = S.ev.length = 0;
    this.spray(dt); this.look(dt, inp.x); this.engine(); if (S.done && (this.wait += dt) > 2.4 && this.phase === 'ride') { this.phase = 'done'; this.quiet(); this.hud.result(this); }
  }
  stage([k, a, d]) {
    if (k === 'count') this.beep(440); else if (k === 'go') { this.beep(880, 0.5); this.hud.say('ไป!', '', 0.9, true); } else if (k === 'split') { this.beep(660); this.hud.say(this.Q.practice ? 'จุดเช็ก ' + a : this.hud.time(this.Q.t), d == null ? 'จุดเช็ก ' + a : `${d < 0 ? 'เร็วกว่า' : 'ช้ากว่า'}สถิติ ${Math.abs(d).toFixed(2)} วินาที`, 2.4, d == null ? undefined : d < 0); }
    else if (k === 'finish') { this.wait = 0; const S = this.Q; this.rec = false; if (!S.practice) { const b = this.best(); this.old = b?.t; if (!b || S.t < b.t) { this.rec = true; pref.set(this.key(), JSON.stringify({ t: S.t, splits: S.splits })); } } this.S.fx('win'); this.hud.say('เข้าเส้นชัย', '', 2.2, true); }
  }
  event([k, a, b]) {
    if (k === 'fall') { this.S.fx('hurt'); this.S.fx('land'); this.shake = 0.5; this.splash = Math.min(1, this.splash + 0.4); this.hud.say('ล้ม', a, 1.7, false); } else if (k === 'land') { if (b > 0.12) { this.S.fx('land', clamp(a / 9, 0.25, 1)); this.shake = Math.max(this.shake, clamp(a * 0.03, 0, 0.35)); } }
    else if (k === 'bump') { this.S.fx('thud', 0.5); this.shake = 0.2; } else if (k === 'back') this.hud.say('กลับขึ้นทาง', '', 1.4, false); else if (k === 'gear') { this.cut = 0.09; }
  }
  /** น้ำและโคลนกระเด็นจากล้อหน้า */
  spray(dt) {
    const B = this.B, v = B.v, f = [-Math.sin(B.yaw), 0, -Math.cos(B.yaw)], s = [-f[2], 0, f[0]], w = mad(B.p, f, 1.15), wet = B.wet; this.splash = Math.max(0, this.splash - dt * 0.35); if (B.air > 0.06 || B.down > 0 || v < 3) return; if (wet > 0.45) { if (!this.inW) this.S.fx('splash', clamp(v / 22, 0.2, 0.8)); this.splash = Math.min(1, this.splash + dt * v * 0.09); } this.inW = wet > 0.45;
    const n = Math.min(9, dt * v * (wet > 0.35 ? 13 : 2.2) + R()) | 0; for (let i = 0; i < n; i++) { const q = i % 2 ? 1 : -1, water = wet > 0.35; this.fx.add({ p: add(mad(w, s, q * 0.12), [0, 0.06, 0]), v: [0, 1, 2].map((c) => f[c] * v * (0.75 + R() * 0.3) + s[c] * q * (1 + R() * (water ? 3.6 : 1.6)) + (c === 1 ? (water ? 1.6 + R() * 2.6 : 0.8 + R() * 1.6) : 0)), g: 9, drag: 0.5, life: 0.35 + R() * 0.35, s0: water ? 0.07 : 0.03, s1: water ? 0.2 : 0.02, c: water ? [0.34, 0.38, 0.4] : [0.06, 0.042, 0.028], a: water ? 0.4 : 0.9, kind: water ? 1 : 0 }); }
  }
  look(dt, x) {
    const B = this.B, c = this.cam, k = FEEL.shake, v = B.v, dn = B.down > 0 ? clamp((1.7 - B.down) * 4) * clamp(B.down * 5) : 0; this.bob += dt * v * 0.9; this.shake = Math.max(0, this.shake - dt * 1.6); this.turn = damp(this.turn, x * 0.3, 9, dt); this.tilt = damp(this.tilt, B.lean, 12, dt);
    const j = k * (this.shake * 0.5 + (B.air > 0.06 ? 0 : clamp(v / 33) * (B.road ? 0.006 : 0.016))), lean = lerp(this.tilt, B.side * 1.25, dn), q = qMul(qMul(qAxis(UP, B.yaw), qAxis(X, B.pitch)), qAxis(Z, -lean)), at = (o) => add(B.p, qRot(q, o)), jig = [Math.sin(this.bob * 7.3) * j * 0.5, Math.sin(this.bob * 9.1 + 1) * j + B.dip * 0.9, 0];
    // หัวเอียงตามรถแค่บางส่วนและหันเข้าโค้ง
    const a = this.phase === 'menu' ? Math.sin(this.t * 0.4) * 0.12 : clamp(B.guide(16 + v * 0.7) * -0.16, -0.16, 0.16) * k, h = qMul(qMul(qAxis(UP, B.yaw + a), qAxis(X, B.pitch * 0.75 - 0.13 + B.dip * 0.25 + Math.sin(this.bob * 6.1) * j * 0.3)), qAxis(Z, -lean * lerp(0.42, 0.85, dn) - B.w1 * v * 0.0008)), p0 = c.p; c.p = add(at(EYE), jig); const g = this.env.height(c.p[0], c.p[2]) + 0.25; if (c.p[1] < g) c.p[1] = g; c.dir = norm(qRot(h, [0, 0, -1])); c.up = qRot(h, UP); this.vel = dt > 1e-3 ? c.p.map((v, i) => clamp((v - p0[i]) / dt, -45, 45)) : this.vel;
    const asp = innerWidth / innerHeight, sp = clamp(v / 33); c.fov = (asp < 1 ? 1.32 : 1.08) + 0.12 * sp * k; const rain = this.W.env.rain; this.lens = [B.down > 0 ? 0 : 0.1 * sp * sp * k, clamp(rain * 0.42 + this.splash * 0.6)];
    if (!this.parts) return; const bar = at([BAR[0], BAR[1] + B.dip * 0.35, BAR[2] + (asp < 1 ? -0.12 : 0)]), M = (r) => mTRS(bar, qMul(q, qMul(qAxis(X, B.dip * 0.4), qAxis(UP, r))), [1, 1, 1]), m0 = M(0), m1 = M(-this.turn - B.st * 0.12); for (const e of this.parts) { e.M = e.turn ? m1 : m0; e.c = [...bar]; } this.view = { ents: this.parts, fov: c.fov, vis: true }; this.paint();
  }
  /** หน้าปัดบนรถ: เกียร์ ความเร็ว รอบเครื่อง */
  paint() {
    const B = this.B, km = Math.round(Math.max(0, B.v) * 3.6), rp = Math.round(B.rpm * 16), id = `${km},${B.gear},${rp}`; if (id === this.id) return; this.id = id; const c = this.dial, x = c.getContext('2d'); x.fillStyle = '#07090b'; x.fillRect(0, 0, 256, 148); for (let i = 0; i < 16; i++) { x.fillStyle = i < rp ? (i > 13 ? '#ff4a30' : i > 10 ? '#ffc62e' : '#3ddc84') : '#20262b'; x.fillRect(12 + i * 14.6, 10, 11.5, 18); }
    x.textBaseline = 'alphabetic'; x.fillStyle = '#ffc62e'; x.fillRect(12, 42, 62, 92); x.fillStyle = '#0b0d0f'; x.textAlign = 'center'; x.font = '700 84px Chakra, sans-serif'; x.fillText(B.v < 0.5 && this.Q?.wait > 0 ? 'N' : B.gear, 43, 118); x.fillStyle = '#fff'; x.textAlign = 'right'; x.font = '700 80px Chakra, sans-serif'; x.fillText(km, 242, 108); x.font = '600 21px Chakra, sans-serif'; x.fillStyle = '#b9c2c8'; x.fillText('km/h', 242, 134); this.app.R.canvasTex(c, this.parts[2].model.geo.parts[0].mat.gl.map);
  }
  draw() { }
  lights() { return []; }
  // ---------- เสียง ----------
  beep(f, d = 0.16) { const c = this.S.c; if (c?.state === 'running') this.S.tone(f, c.currentTime, { type: 'square', d, v: 0.07 }); }
  motor() {
    this.quiet(); const c = this.S.c; if (!c) return; const g = c.createGain(), lp = c.createBiquadFilter(), o = [1, 0.5, 2.01].map((k, i) => { const a = c.createOscillator(), v = c.createGain(); a.type = i === 1 ? 'square' : 'sawtooth'; v.gain.value = [0.5, 0.42, 0.14][i]; a.connect(v).connect(lp); a.start(); return [a, k]; }); lp.type = 'lowpass'; lp.Q.value = 1.5; g.gain.value = 0; lp.connect(g).connect(this.S.sfx);
    const rain = c.createBufferSource(), rf = c.createBiquadFilter(), rg = c.createGain(); rain.buffer = this.S.nz; rain.loop = true; rf.type = 'highpass'; rf.frequency.value = 1900; rg.gain.value = 0.035 * this.W.env.rain; rain.connect(rf).connect(rg).connect(this.S.sfx); rain.start(); this.mo = { g, lp, o, rain, rg };
  }
  engine() { const m = this.mo; if (!m) return; const B = this.B, t = this.S.c.currentTime, f = 38 + B.rpm * 128; this.cut = Math.max(0, (this.cut || 0) - 1 / 60); for (const [a, k] of m.o) a.frequency.setTargetAtTime(f * k, t, 0.03); const on = B.down > 0 || this.cut > 0; m.lp.frequency.setTargetAtTime(on ? 260 : 380 + B.rpm * 1900, t, 0.04); m.g.gain.setTargetAtTime(on ? 0.05 : 0.09 + B.rpm * 0.1, t, 0.03); }
  hush(on) { const m = this.mo; if (!m) return; const t = this.S.c.currentTime; if (on) for (const g of [m.g, m.rg]) g.gain.setTargetAtTime(0, t, 0.03); else m.rg.gain.setTargetAtTime(0.035 * this.W.env.rain, t, 0.1); }
  quiet() { const m = this.mo; if (!m) return; this.mo = null; const t = this.S.c.currentTime; for (const g of [m.g, m.rg]) g.gain.setTargetAtTime(0, t, 0.08); for (const [a] of m.o) a.stop(t + 0.5); m.rain.stop(t + 0.5); }
  /** โน้ตสองอันถัดไป พร้อมระยะเป็นเมตร */
  next() { const B = this.B, N = this.T.notes; while (this.nt < N.length && N[this.nt].e * DS < B.s) this.nt++; if (this.nt > 0 && N[this.nt - 1] && N[this.nt - 1].e * DS >= B.s) this.nt = 0; const far = Math.max(70, B.v * 4.5), a = N[this.nt], b = N[this.nt + 1], d = (n) => Math.max(0, Math.round(n.i * DS - B.s)); return [a && d(a) < far * 1.6 ? [a, d(a)] : null, b && d(b) < far * 2.2 ? [b, d(b)] : null]; }
}
export { LEVEL };
