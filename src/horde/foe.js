// สมองของฝูง: แมงซอย แมงบิน แมงพ่นกรด ยักษ์ และจอมอสูร · ไม่แตะ WebGL
import { Animator } from '../engine/anim.js';
import { clamp, lerp, smooth, damp, wrapAngle, mTRS, qAxis, qMul, dist } from '../engine/math.js';
import { KIND } from './data.js';
const PI = Math.PI, UP = 0.56, RED = [1, 0.08, 0.1], flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), rnd = (a, b) => a + Math.random() * (b - a);

export class Foe {
  constructor(G, kind, p) {
    const K = KIND[kind]; Object.assign(this, { G, kind, k: K, p: [...p], y0: p[1], hp: K.hp * G.lv.hp, r: K.r, h: K.h, sp: K.sp, alive: true, gone: false, big: !!K.mon, yaw: Math.random() * 6.28, cd: rnd(1.5, 4), atk: 0, stun: 0, dead: 0, mode: '', mt: 0, ml: 1, side: Math.random() < 0.5 ? 1 : -1, think: 0, gait: Math.random() * 6, gw: 0, recoil: 0, sum: 9, rage: false, tilt: 0, roll: 0, hop: 0, see: false });
    this.max = this.hp; this.pulse = new Float32Array([this.gait, 0, 0, 0, 0, 0, 1, 1]); this.tint = [1, 1, 1, 0]; if (kind === 'fly') this.p[1] += 4; this.old = [...this.p];
    if (this.big) { this.model = G.mon(K.mon); this.s = K.h / (this.model.bounds.max[1] - this.model.bounds.min[1]); this.anim = new Animator(this.model); this.anim.play('Walk'); this.anim.update(0); } else { this.model = G.foeM[kind]; this.s = K.h / 0.8 * (kind === 'spit' ? 0.55 : 1); }
    this.place();
  }
  center() { return [this.p[0], this.p[1] + this.h * 0.5, this.p[2]]; }
  /** ทรงกลมรับกระสุน */
  balls() { const { p, h, r } = this; return this.big ? [[p[0], p[1] + h * 0.28, p[2], r * 0.95], [p[0], p[1] + h * 0.68, p[2], r]] : [[p[0], p[1] + h * 0.52, p[2], r]]; }
  set(m, len) { this.mode = m; this.mt = 0; this.ml = len; }
  play(n, speed = 1, once = false) { const c = this.anim?.cur; if (!once && c && !c.loop && !c.done && c.c.name === 'HitReact') return; this.anim?.play(n, { speed, loop: !once, force: once, fade: 0.12 }); }
  hurt(d) {
    this.hp -= d; this.recoil = Math.min(1, this.recoil + 0.6); if (this.hp > 0) { if (this.big && !this.mode && this.recoil > 0.9 && this.anim.cur?.c.name !== 'HitReact') this.play('HitReact', 1.4, true); return false; }
    this.alive = false; this.mode = ''; this.dead = 0; this.play('Death', 1, true); return true;
  }
  shove(t, x, z) { const k = this.kind === 'boss' ? 0.15 : this.big ? 0.4 : 1; this.stun = Math.max(this.stun, t * k); if (this.mode && this.kind !== 'boss') this.mode = ''; this.step(x * k, z * k); }
  /** ก้าวบนตารางเดิน ชนกำแพงแล้วไถลไปตามแนว */
  step(x, z) {
    const g = this.G.grid, p = this.p; if (this.kind === 'fly') { p[0] = clamp(p[0] + x, -95, 95); p[2] = clamp(p[2] + z, -95, 95); return true; }
    for (const [a, b] of [[x, z], [x, 0], [0, z]]) { const n = g.at.get(Math.round((p[0] + a) / g.c) * 8192 + Math.round((p[2] + b) / g.c)); if (n === undefined || Math.abs(g.y[n] - this.y0) > UP * 1.6 || (!a && !b)) continue; p[0] += a; p[2] += b; this.y0 = g.y[n]; return a === x && b === z; }
    return false;
  }
  tick(dt) {
    const G = this.G; this.recoil = Math.max(0, this.recoil - dt * 4); if (!this.alive) return this.die(dt);
    this.atk -= dt; this.cd -= dt; if ((this.think -= dt) <= 0 || !this.T?.alive) { this.think = rnd(0.2, 0.32); this.T = G.prey(this.p); this.see = !!this.T && (this.kind === 'fly' || (flat(this.p, this.T.ch.p) < 26 && G.grid.line(this.p, this.T.ch.p))); }
    const T = this.T; if (!T) { this.play('Idle'); return this.after(dt); } const q = T.ch.p, dx = q[0] - this.p[0], dz = q[2] - this.p[2], D = Math.hypot(dx, dz) || 0.01, d = [dx / D, dz / D];
    if (this.stun > 0) { this.stun -= dt; this.play('Idle'); } else if (this.mode) this.act(dt, T, D, d); else this[this.big ? 'brute' : this.kind](dt, T, D, d);
    this.after(dt);
  }
  face(x, z, k, dt) { this.yaw += wrapAngle(Math.atan2(x, z) - this.yaw) * Math.min(1, dt * k); }
  /** เดินเข้าหาเป้า: เห็นตรง ๆ ก็ตรงไป ไม่เห็นให้ตามตารางไหล */
  chase(dt, d, sp, bend = 0) {
    let [x, z] = d; if (!this.see) { const n = this.G.flow.next(this.p); if (n) { x = n[0] - this.p[0]; z = n[2] - this.p[2]; } } else if (bend) { x += d[1] * bend; z -= d[0] * bend; }
    const l = Math.hypot(x, z); if (l < 0.02) return; x /= l; z /= l; this.face(x, z, 8, dt); if (this.step(x * sp * dt, z * sp * dt)) return;
    // มุมกำแพงบัง: ถอยมาเดินทีละช่องตามตารางไหล
    const n = this.G.flow.next(this.p, 1); if (!n) return; x = n[0] - this.p[0]; z = n[2] - this.p[2]; const k = Math.hypot(x, z); if (k > 0.02) this.step(x / k * sp * dt, z / k * sp * dt);
  }
  mite(dt, T, D, d) {
    const G = this.G, near = Math.abs(T.ch.p[1] - this.p[1]) < 1.6; if (D < this.k.reach + this.r && near) { this.face(...d, 10, dt); if (this.atk <= 0) this.set('bite', 0.3); return; }
    if (this.see && this.cd <= 0 && D > 3.5 && D < 9) { this.set('leap', 0.75); this.from = [...this.p]; this.to = [T.ch.p[0] - d[0] * 0.9, T.ch.p[2] - d[1] * 0.9]; this.cd = rnd(4, 7); return; }
    this.chase(dt, d, this.sp, D > 4 ? this.side * clamp((D - 3) / 10, 0, 0.7) : 0);
  }
  spit(dt, T, D, d) {
    const G = this.G; if (this.see && this.cd <= 0 && D < 24) { const v = T.vel || [0, 0], x = T.ch.p[0] + v[0] * 0.5, z = T.ch.p[2] + v[1] * 0.5; this.to = [x, G.floor(x, z, T.ch.p[1]), z]; this.set('spew', 0.65); G.marks.mark(this.to, 2.4, 1.6, [0.45, 1, 0.2]); return; }
    if (!this.see || D > 17) this.chase(dt, d, this.sp); else { const k = D < 9 ? -1 : 0; this.face(...d, 6, dt); this.step((d[0] * k + d[1] * this.side * 0.6) * this.sp * 0.7 * dt, (d[1] * k - d[0] * this.side * 0.6) * this.sp * 0.7 * dt) || (this.side = -this.side); }
  }
  fly(dt, T, D, d) {
    this.orb = (this.orb ?? Math.random() * 6) + dt * 0.8 * this.side; const q = T.ch.p, x = q[0] + Math.cos(this.orb) * 8 - this.p[0], z = q[2] + Math.sin(this.orb) * 8 - this.p[2], l = Math.max(1, Math.hypot(x, z)); this.step(x / l * this.sp * dt, z / l * this.sp * dt); if (Math.hypot(x, z) > 0.4) this.face(x, z, 5, dt);
    if ((this.scan = (this.scan || 0) - dt) <= 0) { this.scan = 0.2; this.alt = Math.max(q[1] + 3.4, this.G.floor(this.p[0], this.p[2], this.p[1] + 9, 22) + 1.8); } this.p[1] = damp(this.p[1], this.alt + Math.sin(this.gait * 0.2) * 0.3, 3, dt); this.roll = damp(this.roll, -0.3 * this.side, 3, dt); this.tilt = damp(this.tilt, 0, 4, dt);
    if (this.cd <= 0 && D < 14) { this.set('dive', 0.85); this.from = [...this.p]; this.G.cry('swing', this.p, 0.7); }
  }
  brute(dt, T, D, d) {
    const G = this.G, B = this.kind === 'boss'; if (B) { if ((this.sum -= dt) <= 0) { this.sum = this.rage ? 9 : 13; G.summon(this, 3 + (this.rage ? 2 : 0)); } if (!this.rage && this.hp < this.max * 0.5) { this.rage = true; this.sp *= 1.4; G.enrage(this); } }
    if (D < this.k.reach + this.r) { this.face(...d, 6, dt); if (this.atk > 0) return this.play('Idle'); this.set('slam', 0.85); this.play('Punch', 0.9, true); G.marks.mark([this.p[0], this.y0, this.p[2]], this.k.slam, 0.85, RED); return; }
    if (this.see && this.cd <= 0 && D > 7 && D < 22) { this.set('wind', this.rage ? 0.6 : 0.9); this.play('Idle'); this.dir = d; G.cry('groan', this.p, 1); G.marks.lane([this.p[0], this.y0, this.p[2]], [d[0], 0, d[1]], Math.min(D + 3, 18), this.r + 0.25, this.ml + 0.4, RED); return; }
    this.chase(dt, d, this.sp); this.play(this.rage ? 'Run' : 'Walk', this.rage ? 1 : 1.2);
  }
  act(dt, T, D, d) {
    const G = this.G, m = this.mode, f = clamp((this.mt += dt) / this.ml), dmg = this.k.dmg * G.lv.dmg, hit = (a, k = 1) => G.harm(a, dmg * k, this.p);
    if (m === 'bite') { if (f >= 1) { if (D < this.k.reach + this.r + 0.5 && Math.abs(T.ch.p[1] - this.p[1]) < 1.6) hit(T); this.atk = 0.9; this.mode = ''; } }
    else if (m === 'leap') { const w = 0.22; if (this.mt < w) return this.face(...d, 10, dt); const u = clamp((this.mt - w) / (this.ml - w)), x = lerp(this.from[0], this.to[0], u) - this.p[0], z = lerp(this.from[2], this.to[1], u) - this.p[2]; const ok = this.step(x, z); this.hop = Math.sin(u * PI) * 1.7; this.tilt = -0.5 + u; if (u >= 1 || !ok) { this.hop = this.tilt = 0; this.mode = ''; this.atk = 0.7; if (dist(this.p, T.ch.p) < this.r + 1.3) hit(T, 1.3); } }
    else if (m === 'spew') { this.face(this.to[0] - this.p[0], this.to[2] - this.p[2], 9, dt); if (f >= 1) { G.lob([this.p[0] + Math.sin(this.yaw) * 0.9, this.p[1] + this.h * 0.55, this.p[2] + Math.cos(this.yaw) * 0.9], this.to, dmg); this.cd = rnd(2.8, 4.4); this.mode = ''; } }
    else if (m === 'dive') { const e = f * f, q = T.ch.p; this.p = [lerp(this.from[0], q[0], e), lerp(this.from[1], q[1] + 0.7, e), lerp(this.from[2], q[2], e)]; this.face(...d, 10, dt); this.tilt = damp(this.tilt, 0.7, 6, dt); this.roll = damp(this.roll, 0, 6, dt); if (f >= 1) { hit(T); this.dir = [Math.sin(this.yaw), Math.cos(this.yaw)]; this.set('climb', 1); } }
    else if (m === 'climb') { this.step(this.dir[0] * this.sp * dt, this.dir[1] * this.sp * dt); this.p[1] += dt * 3.4; this.tilt = damp(this.tilt, -0.4, 5, dt); if (f >= 1) { this.mode = ''; this.cd = rnd(3, 5.5); } }
    else if (m === 'slam') { if (f >= 1) { const c = [this.p[0], this.y0, this.p[2]]; G.marks.ring(c, this.k.slam + 1, 0.4, [1, 0.6, 0.3]); G.dust(c, 14); G.kick(0.55, c); G.cry('explode', c, 0.45); for (const a of G.team()) if (dist(a.ch.p, c) < this.k.slam + 0.3) hit(a); this.atk = 1.5; this.mode = ''; } }
    else if (m === 'wind') { this.face(...d, 8, dt); if (f >= 1) { this.set('rush', clamp((D + 4) / 14, 0.5, 1.4)); this.hits = new Set(); this.play('Run', 1.7); } }
    else if (m === 'rush') { const [x, z] = this.dir, ok = this.step(x * 14 * dt, z * 14 * dt); this.yaw = Math.atan2(x, z); if (Math.random() < dt * 12) G.dust(this.p, 3); for (const a of G.team()) if (!this.hits.has(a) && flat(a.ch.p, this.p) < this.r + 0.8 && Math.abs(a.ch.p[1] - this.p[1]) < 1.8) { this.hits.add(a); hit(a, 1.2); a.kx = x * 9; a.kz = z * 9; } if (f >= 1 || !ok) { this.mode = ''; this.stun = 0.8; this.cd = rnd(5, 8); G.kick(0.25, this.p); } }
  }
  after(dt) {
    const tr = flat(this.p, this.old), t = clamp(this.mt / this.ml), m = this.mode; this.old = [...this.p]; this.gw = damp(this.gw, clamp(tr / Math.max(dt * this.sp, 1e-3), 0, 1.3), 12, dt); this.gait += dt * (this.kind === 'fly' ? 17 : this.k.gait || 7) * (this.kind === 'fly' ? 1 : Math.max(0.12, this.gw));
    if (this.kind !== 'fly') this.p[1] = damp(this.p[1], this.y0, 14, dt); if (this.big) this.anim.update(dt); else { const br = m === 'bite' ? Math.sin(t * PI) : m === 'leap' && this.mt < 0.22 ? this.mt / 0.22 : m === 'spew' ? smooth(0, 1, t) : 0, st = m === 'bite' ? Math.sin(smooth(0.5, 1, t) * PI) : 0; this.pulse.set([this.gait, this.gw, br, this.recoil, st, m === 'dive' ? smooth(0, 0.6, t) : 0, m === 'climb' ? 1.5 : 1, 1]); }
    this.place();
  }
  die(dt) {
    const t = (this.dead += dt); if (this.big) { this.anim.update(dt); if (t > 1.8) this.p[1] -= dt * 1.4; this.gone = t > 3.6; } else { this.p[1] = this.kind === 'fly' ? Math.max(this.G.floor(this.p[0], this.p[2], this.p[1] + 1, 20), this.p[1] - dt * 11) : this.y0; this.hop = Math.sin(Math.min(t * 3, PI)) * 0.55; this.roll = Math.min(t * 9, PI); this.shrink = Math.max(0.02, 1 - Math.max(0, t - 0.8) * 2.2); this.pulse[7] = 0; this.gone = t > 1.25; } this.place();
  }
  place() {
    const p = [this.p[0], this.p[1] + this.hop + (this.alive || this.big ? 0 : this.h * 0.6 * Math.min(1, this.dead * 3)), this.p[2]], s = this.s * (this.shrink || 1), q = qMul(qAxis([0, 1, 0], this.yaw), qMul(qAxis([1, 0, 0], this.tilt), qAxis([0, 0, 1], this.roll)));
    this.M = mTRS(p, q, [s, s, s], this.M); this.c = [p[0], p[1] + this.h * 0.5, p[2]]; this.rr = this.h; this.tint[3] = this.alive ? this.recoil * 0.5 : 0; if (this.rage) { this.tint[1] = 0.6; this.tint[2] = 0.6; this.tint[3] += 0.12; }
  }
  /** รายการสำหรับตัวเรนเดอร์ */
  view() { const v = (this.v ||= { model: this.model, tint: this.tint, anim: this.anim }); v.M = this.M; v.c = this.c; v.r = this.h * 1.3; v.pulse = this.pulse; return v; }
}
