// โหมดยิงฝูง: มุมมองบุคคลที่สาม สู้เป็นระลอกกับเพื่อนร่วมทีม AI · ไม่แตะ WebGL บอทจึงเล่นใน node ได้
import { Character } from '../engine/physics.js';
import { Animator } from '../engine/anim.js';
import { Flow } from '../engine/flow.js';
import { Marks } from '../engine/marks.js';
import { Grid } from '../fps/grid.js';
import { show } from '../fps/show.js';
import { rigOf, MUZ } from '../fps/view.js';
import { dirOf } from '../fps/data.js';
import { FEEL } from '../game/feel.js';
import { cleanChar, PRESETS } from '../game/cast.js';
import { add, sub, mul, mad, dot, cross, norm, dist, len, damp, clamp, lerp, wrapAngle, mTRS, mPoint } from '../engine/math.js';
import { Foe } from './foe.js';
import { GUN, ORDER, SKILL, LEVEL, MAXLIVE, waveOf } from './data.js';

const RAD = Math.PI / 180, solid = (c) => !c.ent?.def?.clip, rnd = (a, b) => a + Math.random() * (b - a), SLOT = [[3.6, -1.4], [-3.8, -0.8]], NAMES = ['คุณ', 'วิภา', 'อรุณ'];

export class HordeGame {
  constructor({ world, guns, foes, fx, sound, hud = null }) {
    Object.assign(this, { W: world, guns, foeM: foes, fx, S: sound, hud }); if (hud) hud.G = this; this.horde = true; this.on = false; this.sens = 1; this.opt = { mates: 2, level: 1 };
    this.cam = { p: [0, 5, 0], dir: [0, 0, -1], fov: 1.05 }; this.marks = this.tracers = new Marks((x, z, y) => this.ground(x, z, y)); this.reset();
  }
  reset() { Object.assign(this, { list: [], foes: [], shots: [], drops: [], pools: [], lamps: [], q: [], t: 0, wave: 0, score: 0, kills: 0, phase: 'menu', paused: false, me: null, boss: null, shake: 0, brk: 2.5, qcd: 0, over: -1, won: false, camK: 1, camD: 3, zoom: false, aimed: null, aimP: [0, 0, 0], flowT: 0, hold: 0, used: { shots: 0, hits: 0 } }); this.marks.clear(); }
  // ---------- เตรียมสนาม ----------
  begin() {
    const W = this.W; this.reset(); W.setPlay(true); this.on = true; const at = (e) => [e.p[0], e.p[1] + 0.05, e.p[2]]; let st = null; const nest = [], blue = [];
    for (const e of W.ents) { if (e.role === 'start') st = e; if (e.def.fps === 'nest' || e.def.fps === 'red') nest.push(at(e)); if (e.def.fps === 'blue') blue.push(at(e)); if (e.role === 'start' || e.def.zone || ((e.role === 'enemy' || e.role === 'npc') && e.anim)) e.hidden = true; }
    const p = st ? at(st) : blue[0] || [0, W.terrain.height(0, 0) + 0.05, 0]; this.grid = new Grid(W.phys, [p]); if (this.grid.n < 40) throw new Error('จุดเริ่มเล่นอยู่ในกำแพงหรือที่แคบเกินไป ย้ายจุดเริ่มก่อน');
    this.home = { p: this.grid.p(this.grid.near(p, 8)), yaw: st ? st.rot[1] * RAD + Math.PI : 0 }; this.flow = new Flow(this.grid); this.lead = new Flow(this.grid); this.flow.aim([this.home.p]);
    // รังที่เดินมาหาผู้เล่นได้จริงเท่านั้น
    this.nests = nest.filter((n) => { const i = this.grid.near(n, 6); return i >= 0 && this.flow.dist(this.grid.p(i)) < 200; }); this.rule = { waves: 5, mates: 2, ...W.rules }; this.opt.mates = this.rule.mates; this.lv = LEVEL[this.opt.level];
    const y = this.home.yaw; this.cam.p = [p[0] + Math.sin(y) * 7, p[1] + 5, p[2] + Math.cos(y) * 7]; this.cam.dir = norm([-Math.sin(y), -0.35, -Math.cos(y)]); this.hud?.lobby(this);
  }
  start() {
    this.lv = LEVEL[this.opt.level]; this.list = Array.from({ length: 1 + this.opt.mates }, (_, i) => this.soldier(i)); this.me = this.list[0]; this.me.cd = { nade: 0, dash: 0, wave: 0 }; this.me.ammo = Object.fromEntries(ORDER.map((k) => [k, [GUN[k].mag, GUN[k].res]])); this.phase = 'play'; this.lead.aim([this.me.ch.p]); this.hud?.play(this);
  }
  soldier(i) {
    const m = this.W.cast.model(cleanChar(PRESETS[i === 2 ? 'gang' : 'swat'][2])), h = this.home, s = i ? SLOT[i - 1] : [0, 0], c = Math.cos(h.yaw), n = Math.sin(h.yaw), q = this.grid.near([h.p[0] + c * s[0] + n * s[1], h.p[1], h.p[2] - n * s[0] + c * s[1]], 6), p = i && q >= 0 ? this.grid.p(q) : h.p;
    const a = { i, name: NAMES[i], bot: i > 0, side: 0, model: m, anim: new Animator(m), rig: rigOf(m), ch: new Character(this.W.phys, [p[0], p[1] + 0.03, p[2]], { r: 0.34, h: 1.76, step: 0.5 }), alive: true, hp: 100, max: 100, sh: 60, hurtT: 9, gun: null, id: ['rifle', 'rifle', 'shotgun'][i], yaw: h.yaw, pitch: 0, rp: 0, hy: 0, vx: 0, vz: 0, kx: 0, kz: 0, vel: [0, 0], sp: 0, spS: 0, rel: 0, next: 0, tint: [1, 1, 1, 0], r: 1.6, c: p, stepD: 0 }; this.pose(a, 0.016); return a;
  }
  cur(a) { return a.id; }
  /** โมเดลมอนสเตอร์มีกระดูก */
  mon(k) { return this.W.cast.model(cleanChar({ mon: k })); }
  team() { return this.list.filter((a) => a.alive); }
  prey(p) { let b = 1e9, w = null; for (const a of this.list) if (a.alive) { const d = dist(a.ch.p, p) * (a.bot ? 1.25 : 1); if (d < b) { b = d; w = a; } } return w; }
  /** ความสูงพื้นแบบเร็ว อ่านจากตารางเดิน */
  ground(x, z, y) { const g = this.grid, n = g?.at.get(Math.round(x / g.c) * 8192 + Math.round(z / g.c)); if (n !== undefined && Math.abs(g.y[n] - y) < 1.2) return g.y[n]; const h = this.W.terrain.height(x, z); return Math.abs(h - y) < 2.5 ? Math.max(h, y - 0.6) : y; }
  /** ความสูงพื้นด้วยเส้นยิงจริง */
  floor(x, z, y, max = 6) { const h = this.W.phys.ray([x, y + 1, z], [0, -1, 0], max, { filter: solid }); return h ? h.p[1] : y; }
  // ---------- ลูป ----------
  look(dx, dy) { const a = this.me; if (this.phase !== 'play' || !a) return; const k = this.sens * (this.zoom ? 0.6 : 1); a.yaw = wrapAngle(a.yaw - dx * k); a.pitch = clamp(a.pitch - dy * k, -1.1, 0.95); }
  turn() { }
  update(dt, inp) {
    if (!this.on || this.paused) return; if (this.phase === 'menu') this.W.tick(dt); else { const n = Math.max(1, Math.min(4, Math.round(dt * 60))); for (let i = 0; i < n && this.phase !== 'end'; i++) this.tick(dt / n, inp, i ? {} : inp.hit || {}); }
    for (const a of this.list) this.pose(a, dt); this.camera(dt); this.marks.update(this.phase === 'end' ? 0 : dt, this.cam.p);
  }
  tick(dt, I, h) {
    this.t += dt; this.W.tick(dt); if (this.W.phys.bodies.length) this.W.phys.step(dt); this.shake = Math.max(0, this.shake - dt * 2.2);
    if ((this.flowT -= dt) <= 0) { this.flowT = 0.15; const l = this.team().filter((a) => a.ch.ground || a.ch.air < 0.3).map((a) => a.ch.p); if (l.length) this.flow.aim(l); if (this.me.alive) this.lead.aim([this.me.ch.p]); }
    for (const a of this.list) { a.hurtT += dt; a.rp = damp(a.rp, 0, 9, dt); if (a.alive) { if (a.hurtT > 4) a.sh = Math.min(60, a.sh + dt * 16); if (a.bot) this.mate(a, dt); else this.human(a, dt, I, h); } }
    for (const f of this.foes) f.tick(dt); this.apart(); this.foes = this.foes.filter((f) => !f.gone); this.fly(dt); this.pick(dt); this.waves(dt); for (const l of this.lamps) l.t -= dt; this.lamps = this.lamps.filter((l) => l.t > 0);
    if (this.over >= 0 && (this.over -= dt) < 0) { this.phase = 'end'; this.hud?.result(this); }
  }
  /** เดินด้วยฟิสิกส์จริง ใช้ทั้งผู้เล่นและเพื่อน */
  walk(a, x, z, sp, dt, jump) {
    const C = a.ch, k = C.ground ? 12 : 3; a.vx = damp(a.vx, x * sp, k, dt); a.vz = damp(a.vz, z * sp, k, dt); a.kx = damp(a.kx, 0, 5, dt); a.kz = damp(a.kz, 0, 5, dt); if (jump && (C.ground || C.air < 0.1)) { C.v[1] = 7.8; C.ground = false; C.air = 0.2; }
    for (const q of this.list) if (q !== a && q.alive) { const dx = C.p[0] - q.ch.p[0], dz = C.p[2] - q.ch.p[2], d = Math.hypot(dx, dz); if (d < 1.7 && d > 1e-3 && a.bot) { a.vx += dx / d * 30 * dt; a.vz += dz / d * 30 * dt; } }
    const p = C.p, was = C.ground, vy = C.v[1]; C.move(dt, [a.vx + a.kx, 0, a.vz + a.kz]); const mx = C.p[0] - p[0], mz = C.p[2] - p[2]; a.sp = Math.min(9, Math.hypot(mx, mz) / dt); a.spS = damp(a.spS, a.sp, 12, dt); a.vel = [mx / dt, mz / dt]; if (a.sp > 0.4) a.mv = Math.atan2(-mx, -mz);
    if (C.ground && !was && vy < -5) { this.cry('land', C.p, 0.5); if (!a.bot) this.kick(0.12); } if (C.ground && a.sp > 2.5 && (a.stepD += a.sp * dt) > 2.1) { a.stepD = 0; this.cry('boot' + Math.floor(Math.random() * 3), C.p, a.bot ? 0.3 : 0.4); }
    // หน้าผารอบแอ่งปีนได้แต่ฝูงตามไม่ถึง จึงกันไม่ให้ออกห่างช่องเดิน (ยืนบนตู้หรือลังได้ปกติ)
    if (C.ground || C.p[1] - this.W.terrain.height(C.p[0], C.p[2]) < 0.4) { if (this.grid.near([C.p[0], undefined, C.p[2]], C.surf ? 4 : 2) >= 0) a.safe = [...C.p]; else if (a.safe) { C.p = [...a.safe]; a.vx = a.vz = a.kx = a.kz = 0; } }
    if (C.p[1] < -1.2) { C.p = [this.home.p[0], this.home.p[1] + 0.1, this.home.p[2]]; C.v = [0, 0, 0]; this.harm(a, 25, C.p); }
  }
  human(a, dt, I, h) {
    for (const k in a.cd) a.cd[k] = Math.max(0, a.cd[k] - dt); if (h.slot && ORDER[h.slot - 1]) this.arm(a, ORDER[h.slot - 1]); if (h.wheel) this.arm(a, ORDER[(ORDER.indexOf(a.id) + (h.wheel > 0 ? 1 : 2)) % 3]); if (h.aim) this.zoom = !this.zoom; if (h.jump) a.jb = this.t + 0.12;
    const s = Math.sin(a.yaw), c = Math.cos(a.yaw); let x = (I.x || 0) * c - (I.y || 0) * s, z = -(I.x || 0) * s - (I.y || 0) * c; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
    this.aim(a); if (h.nade) this.nade(a); if (h.wave) this.wavePush(a); if (h.dash && a.cd.dash <= 0) { a.cd.dash = SKILL.dash.cd; a.dash = 0.2; a.dd = l > 0.15 ? [x / Math.min(l, 1), z / Math.min(l, 1)] : [s, c]; this.cry('swing', a.ch.p, 0.8); this.dust(a.ch.p, 8); }
    const run = I.sprint && (I.y || 0) > 0.1 && !I.atk && !this.zoom; let sp = (run ? 6.8 : this.zoom ? 3 : 4.7) * GUN[a.id].mv; if (a.dash > 0) { a.dash -= dt; [x, z] = a.dd; sp = 18; a.vx = x * sp; a.vz = z * sp; } this.walk(a, x, z, sp, dt, this.t < (a.jb || 0)); if (!a.ch.ground) a.jb = 0;
    const g = GUN[a.id], m = a.ammo[a.id]; if (a.rel > 0) { if ((a.rel -= dt) <= 0) { const n = Math.min(g.mag - m[0], m[1]); m[0] += n; m[1] -= n; } return; }
    if ((h.reload && m[0] < g.mag || !m[0]) && m[1] > 0) { a.rel = g.rl; a.anim.playUpper('RfRel', { speed: a.anim.clips.RfRel.dur / g.rl }); this.cry('reload', a.ch.p, 0.6); return; }
    if ((I.atk || h.attack) && this.t >= a.next) { if (!m[0]) { if (h.attack) this.cry('empty', a.ch.p, 0.6); return; } m[0]--; a.next = this.t + g.dt; this.fire(a, this.cam.p, this.cam.dir, this.camD * 0.9); }
  }
  arm(a, id) { if (a.id === id) return; a.id = id; a.rel = 0; a.next = this.t + 0.3; if (id !== 'sniper') this.zoom = false; this.cry('pickup', a.ch.p, 0.4); }
  // ---------- เล็งและยิง ----------
  /** ศัตรูตัวแรกที่เส้นยิงผ่าน */
  hitFoe(o, d, max, min = 0, skip = null) { let best = null; for (const f of this.foes) { if (!f.alive || skip?.has(f)) continue; for (const [x, y, z, r] of f.balls()) { const v = [x - o[0], y - o[1], z - o[2]], t = dot(v, d), q = dot(v, v) - t * t; if (t < min || q > r * r) continue; const s = Math.max(min, t - Math.sqrt(r * r - q)); if (s < max) { max = s; best = { f, t: s }; } } } return best; }
  aim() { const { p, dir } = this.cam, w = this.W.phys.ray(p, dir, 120, { filter: solid }), max = w ? w.t : 120, h = this.hitFoe(p, dir, max, this.camD * 0.9); this.aimed = h?.f || null; this.aimP = mad(p, dir, h ? h.t : max); }
  muzzle(a) { return a.gun ? mPoint(a.gun.M, MUZ[a.id]) : [a.ch.p[0], a.ch.p[1] + 1.4, a.ch.p[2]]; }
  fire(a, o, dir, min = 0, dmgK = 1) {
    const g = GUN[a.id], from = this.muzzle(a), x = norm(cross(dir, [0, 1, 0])), y = cross(x, dir), sp = g.sp * (a.bot ? 3 : this.zoom ? 0.45 : a.sp > 3 ? 1.6 : 1); let any = false, dead = false; a.rp += g.kick * 2.2; if (!a.bot) { this.used.shots++; a.pitch = clamp(a.pitch + g.kick * 0.55, -1.1, 0.95); this.kick(g.kick * 9); }
    for (let i = 0; i < (g.pel || 1); i++) {
      const r = sp * Math.sqrt(Math.random()), t = Math.random() * 6.283, d = norm(add(dir, add(mul(x, Math.cos(t) * r), mul(y, Math.sin(t) * r)))), w = this.W.phys.ray(o, d, g.far || 110, { filter: solid, bodies: true }), max = w ? w.t : g.far || 110, seen = new Set(); let end = max, n = 0;
      for (; n < (g.thru || 1); n++) { const h = this.hitFoe(o, d, max, min, seen); if (!h) break; seen.add(h.f); any = true; const q = mad(o, d, h.t); if (n + 1 >= (g.thru || 1)) end = h.t; this.blood(q, d); if (g.push && !h.f.big) h.f.shove(0.25, d[0] * g.push * 0.2, d[2] * g.push * 0.2); if (this.damage(h.f, g.dmg * dmgK * 0.8 ** n, a)) dead = true; }
      const e = mad(o, d, end); if (w && end === max) { this.fx.burst(e, 5, { sp: 3, up: 0.6, g: 12, life: 0.3, s0: 0.05, s1: 0, c: [5, 3.4, 1.4] }); if (w.body) w.body.push(e, mul(d, 2 / w.body.im)); } if (a.id === 'sniper') this.marks.bolt(from, e, 0.03, 0.22, [0.6, 1.8, 2.2]); else if (i % 3 === 0) this.marks.tracer(from, e);
    }
    if (any && !a.bot) { this.used.hits++; this.hud?.hit(dead); } this.fx.add({ p: from, life: 0.05, s0: 0.42, s1: 0.2, c: [9, 6, 2.2], kind: 2 }); this.lamps.push({ p: from, c: [11, 7, 3], r: 6, t: 0.05 }); this.cry(a.id, from, a.bot ? 0.45 : 0.8);
  }
  damage(f, d, by) {
    if (!f.alive || !f.hurt(d)) return false; this.kills++; this.score += Math.round(f.k.score * (1 + this.wave * 0.1)); const c = f.center(); this.gib(c, f.big ? 34 : 14, f.kind === 'spit'); this.cry(f.big ? 'groan' : 'bone', c, f.big ? 1 : 0.7); if (f.big) this.kick(0.35, c); if (f === this.boss) this.boss = null;
    if (f.big || Math.random() < 0.09) this.drops.push({ p: [f.p[0], f.y0 + 0.1, f.p[2]], t: 18 }); this.hud?.feed(by?.name || 'แรงระเบิด', f.k.n); return true;
  }
  area(p, r, d, by, stun = 0, push = 0) { for (const f of [...this.foes]) { if (!f.alive) continue; const c = f.center(), l = dist(c, p); if (l > r + f.r) continue; const x = f.p[0] - p[0], z = f.p[2] - p[2], q = Math.hypot(x, z) || 1; if (stun) f.shove(stun, x / q * push, z / q * push); this.damage(f, d * (1 - 0.45 * clamp(l / r)), by); } }
  harm(a, d, from) {
    if (!a.alive || this.over >= 0 || this.phase !== 'play' || a.dash > 0) return; a.hurtT = 0; const s = Math.min(a.sh, d); a.sh -= s; a.hp -= (d - s) * (a.bot ? 0.6 : 1); a.tint[3] = 0.4; if (!a.bot) { this.kick(0.3); this.cry('hurt', a.ch.p, 0.8); const x = from[0] - a.ch.p[0], z = from[2] - a.ch.p[2]; this.hud?.hurt(wrapAngle(Math.atan2(-x, -z) - a.yaw), clamp(d / 30, 0.3, 1)); }
    if (a.hp > 0) return; a.hp = 0; a.alive = false; a.gun = null; a.anim.keep(null); a.anim.play('Die', { loop: false, force: true, fade: 0.1, speed: 1.3 }); if (a.bot) this.hud?.feed(a.name, 'ล้มลง', 1); else { this.over = 2.4; this.hud?.banner('คุณล้มแล้ว', `ยื้อได้ถึงระลอก ${this.wave}`); }
  }
  // ---------- ทักษะ ----------
  nade(a) { if (a.cd.nade > 0) return; a.cd.nade = SKILL.nade.cd; const o = this.muzzle(a); let to = this.aimP, d = sub(to, o); const l = len(d); if (l > 26) to = mad(o, norm(d), 26); to = [to[0], this.floor(to[0], to[2], to[1], 14), to[2]]; this.shots.push({ k: 'nade', a: o, b: to, p: [...o], t: 0, len: 0.35 + Math.min(l, 26) / 32, h: 2.2, by: a }); a.anim.playUpper('Throw', { speed: 1.8 }); }
  wavePush(a) { if (a.cd.wave > 0) return; a.cd.wave = SKILL.wave.cd; const p = [...a.ch.p]; this.marks.ring(p, 8, 0.45, [0.4, 1, 1]); this.fx.burst([p[0], p[1] + 1, p[2]], 22, { sp: 9, drag: 2, life: 0.35, s0: 0.12, s1: 0, kind: 2, c: [1.6, 4.5, 5] }); this.lamps.push({ p: [p[0], p[1] + 1, p[2]], c: [4, 14, 16], r: 10, t: 0.2 }); this.kick(0.45); this.cry('magic', p, 1); this.area(p, 8, 45, a, 2.2, 2.4); }
  lob(a, b, dmg) { this.shots.push({ k: 'acid', a, b: [...b], p: [...a], t: 0, len: 0.95, h: 3.6, dmg }); this.cry('splash', a, 0.35); }
  fly(dt) {
    for (const s of this.shots) {
      s.t += dt; const f = clamp(s.t / s.len); s.p = [lerp(s.a[0], s.b[0], f), lerp(s.a[1], s.b[1], f) + Math.sin(f * Math.PI) * s.h, lerp(s.a[2], s.b[2], f)]; if (Math.random() < dt * 60) this.fx.add({ p: [...s.p], life: 0.3, s0: s.k === 'acid' ? 0.26 : 0.1, s1: 0.03, c: s.k === 'acid' ? [0.5, 1.6, 0.1] : [4, 1.4, 0.3] });
      if (f < 1) continue; s.end = true; const p = s.b; if (s.k === 'nade') { this.blast(p); this.area([p[0], p[1] + 0.6, p[2]], 5.6, 190, s.by, 0.4, 1.4); continue; }
      this.fx.burst([p[0], p[1] + 0.2, p[2]], 14, { sp: 5, up: 0.9, g: 13, life: 0.6, s0: 0.18, s1: 0.04, a: 0.6, kind: 1, c: [0.6, 1.6, 0.12] }); this.cry('splash', p, 0.8); for (const a of this.team()) if (dist(a.ch.p, p) < 2.5) this.harm(a, s.dmg, p); this.pools.push({ p, t: 5, tick: 0.5 }); this.marks.pool(p, 2.4, 5, [0.16, 0.75, 0.03]);
    } this.shots = this.shots.filter((s) => !s.end);
    for (const q of this.pools) { q.t -= dt; if ((q.tick -= dt) <= 0) { q.tick = 0.5; for (const a of this.team()) if (dist(a.ch.p, q.p) < 2.3) this.harm(a, 5 * this.lv.dmg, q.p); } } this.pools = this.pools.filter((q) => q.t > 0);
  }
  pick(dt) { const a = this.me; for (const d of this.drops) { d.t -= dt; if (a.alive && a.hp < a.max && dist(d.p, a.ch.p) < 1.4) { d.t = 0; a.hp = Math.min(a.max, a.hp + 30); this.cry('gem', d.p, 0.7); this.fx.burst([d.p[0], d.p[1] + 0.6, d.p[2]], 14, { sp: 2, up: 1, life: 0.7, s0: 0.1, s1: 0.02, kind: 2, c: [0.6, 3, 1.4] }); } } this.drops = this.drops.filter((d) => d.t > 0); }
  // ---------- เพื่อนร่วมทีม ----------
  mate(a, dt) {
    const L = this.me, S = SLOT[a.i - 1], c = Math.cos(L.yaw), s = Math.sin(L.yaw), g = L.alive ? [L.ch.p[0] + c * S[0] + s * S[1], L.ch.p[1], L.ch.p[2] - s * S[0] + c * S[1]] : a.ch.p, p = a.ch.p; let x = g[0] - p[0], z = g[2] - p[2], l = Math.hypot(x, z); a.go = l > (a.go ? 0.7 : 1.8); let sp = 0;
    if (a.go) { if ((a.lt = (a.lt || 0) - dt) <= 0) { a.lt = 0.25; a.clear = this.grid.line(p, g); } if (!a.clear) { const n = this.lead.next(p); if (n) { x = n[0] - p[0]; z = n[2] - p[2]; l = Math.hypot(x, z); } } if (l > 0.05) { x /= l; z /= l; sp = Math.min(6.6, 2.4 + l * 1.4); } } this.walk(a, x * (sp ? 1 : 0), z * (sp ? 1 : 0), sp, dt, sp > 1 && a.sp < 0.3 && (a.stuck = (a.stuck || 0) + dt) > 0.6 && !(a.stuck = 0));
    const eye = [p[0], p[1] + 1.5, p[2]]; if ((a.tt = (a.tt || 0) - dt) <= 0 || !a.foe?.alive) { a.tt = 0.25; a.foe = null; let best = a.id === 'shotgun' ? 15 : 28; for (const f of this.foes) { if (!f.alive) continue; const q = f.center(), d = dist(q, eye); if (d < best && !this.W.phys.ray(eye, mul(sub(q, eye), 1 / d), d, { filter: solid })) { best = d; a.foe = f; } } }
    if (a.foe) { const v = sub(a.foe.center(), eye), y = Math.atan2(-v[0], -v[2]), w = wrapAngle(y - a.yaw); a.yaw = wrapAngle(a.yaw + w * Math.min(1, dt * 9)); a.pitch = damp(a.pitch, Math.atan2(v[1], Math.hypot(v[0], v[2])), 9, dt); if (Math.abs(w) < 0.12 && this.t >= a.next) { a.next = this.t + (a.id === 'shotgun' ? 1.3 : rnd(0.2, 0.34)); this.fire(a, eye, norm(v), 0, 0.6); } } else { a.yaw += wrapAngle((sp > 1 ? Math.atan2(-x, -z) : L.yaw) - a.yaw) * Math.min(1, dt * 5); a.pitch = damp(a.pitch, 0, 5, dt); }
  }
  // ---------- ระลอก ----------
  waves(dt) {
    if (this.over >= 0) return; const live = this.foes.reduce((n, f) => n + f.alive, 0); if (this.q.length) { if ((this.qcd -= dt) <= 0 && live < MAXLIVE) { this.qcd = 0.32; this.enter(this.q.shift()); } return; } if (live) return;
    if (this.wave >= this.rule.waves) { this.won = true; this.over = 2.6; this.hud?.banner('ป้องกันฐานสำเร็จ', 'กวาดล้างได้ทุกระลอก'); this.cry('win', this.me.ch.p, 1); return; } if ((this.brk -= dt) > 0) return; this.brk = 4; this.wave++;
    const w = waveOf(this.wave, this.rule.waves), q = []; for (let i = 0; i < w.mite; i++) q.push('mite'); for (const [k, at, by] of [['fly', 2, 3], ['spit', 3, 4], ['brute', 5, 5]]) for (let i = 0; i < w[k]; i++) q.splice(Math.min(q.length, at + i * by), 0, k); if (w.boss) q.splice(3, 0, 'boss'); this.q = q; this.total = q.length;
    if (this.wave > 1) { const a = this.me; for (const k of ORDER) a.ammo[k][1] = GUN[k].res; a.hp = Math.min(a.max, a.hp + 25); for (const b of this.list) if (b.bot) { if (!b.alive) this.revive(b); else b.hp = b.max; } } this.hud?.banner(`ระลอก ${this.wave} จาก ${this.rule.waves}`, w.boss ? 'จอมอสูรมาแล้ว ระวังทางสีแดง' : this.wave > 1 ? 'เติมกระสุนและพลังให้แล้ว' : 'ฝูงกำลังออกจากรัง'); this.cry('bad', this.me.ch.p, 0.7);
  }
  revive(b) { const n = this.grid.near([this.me.ch.p[0] + 1.5, this.me.ch.p[1], this.me.ch.p[2] + 1.5], 6); if (n >= 0) { b.ch.p = this.grid.p(n); b.ch.p[1] += 0.05; } Object.assign(b, { alive: true, hp: b.max, sh: 60 }); b.anim.play('Idle', { force: true }); }
  /** จุดโผล่: รังที่วางไว้ ถ้าไม่มีสุ่มจากที่เดินได้ไกลจากผู้เล่น */
  gate() {
    const far = this.nests.filter((n) => dist(n, this.me.ch.p) > 12), l = far.length ? far : this.nests; if (l.length) { const n = l[Math.floor(Math.random() * l.length)], i = this.grid.near([n[0] + rnd(-2.2, 2.2), n[1], n[2] + rnd(-2.2, 2.2)], 5); if (i >= 0) return this.grid.p(i); }
    let b = this.home.p, best = -1; for (let i = 0; i < 24; i++) { const p = this.grid.any(), d = this.flow.dist(p); if (d === Infinity) continue; const s = -Math.abs(d - 28); if (best === -1 || s > best) { best = s; b = p; } } return b;
  }
  enter(k) { const f = this.add(k, this.gate()); if (k === 'boss') { this.boss = f; this.cry('groan', f.p, 1); this.kick(0.4, f.p); } }
  add(k, p) { const f = new Foe(this, k, p); this.foes.push(f); this.dust(p, 6); return f; }
  summon(b, n) { this.marks.ring([b.p[0], b.y0, b.p[2]], 7, 0.5, [1, 0.2, 0.3]); this.cry('groan', b.p, 1); for (let i = 0; i < n && this.foes.length < MAXLIVE + 6; i++) { const a = i / n * 6.283, q = this.grid.near([b.p[0] + Math.sin(a) * 3, b.y0, b.p[2] + Math.cos(a) * 3], 4); if (q >= 0) this.add('mite', this.grid.p(q)); } }
  enrage(b) { this.marks.ring([b.p[0], b.y0, b.p[2]], 9, 0.6, [1, 0.15, 0.2]); this.kick(0.6, b.p); this.cry('groan', b.p, 1); this.hud?.banner('จอมอสูรคลั่ง', 'เร็วขึ้นและเรียกฝูงถี่ขึ้น'); }
  /** กันฝูงซ้อนตัวกัน */
  apart() { const l = this.foes.filter((f) => f.alive && f.kind !== 'fly' && f.mode !== 'leap' && f.mode !== 'rush'); for (let i = 0; i < l.length; i++) { const a = l[i]; for (let k = i + 1; k < l.length; k++) { const b = l[k], x = a.p[0] - b.p[0], z = a.p[2] - b.p[2], R = (a.r + b.r) * 0.85, q = x * x + z * z; if (q >= R * R) continue; const d = Math.sqrt(q) || 0.01, o = (R - d) * 0.5, m = a.big === b.big ? 0.5 : a.big ? 0.1 : 0.9; a.step(x / d * o * m, z / d * o * m); b.step(-x / d * o * (1 - m), -z / d * o * (1 - m)); } for (const q of this.list) { if (!q.alive) continue; const x = a.p[0] - q.ch.p[0], z = a.p[2] - q.ch.p[2], d = Math.hypot(x, z), R = a.r * 0.7 + 0.34; if (d < R && d > 0.01 && Math.abs(a.p[1] - q.ch.p[1]) < 1.4) a.step(x / d * (R - d), z / d * (R - d)); } } }
  get left() { return this.q.length + this.foes.reduce((n, f) => n + f.alive, 0); }
  // ---------- ภาพและเสียง ----------
  pose(a, dt) { show.pose.call(this, a, dt); }
  camera(dt) {
    const c = this.cam, a = this.me; if (!a) return; const z = this.zoom && a.alive, d = dirOf(a.yaw, a.pitch), r = [Math.cos(a.yaw), 0, -Math.sin(a.yaw)], pv = [a.ch.p[0], a.ch.p[1] + (a.alive ? 1.62 : 0.9), a.ch.p[2]]; this.zk = damp(this.zk || 0, z ? 1 : 0, 12, dt);
    const off = add(add(mul(r, lerp(0.72, 0.5, this.zk)), [0, lerp(0.22, 0.12, this.zk), 0]), mul(d, -lerp(3, 1.5, this.zk))), L = len(off), n = mul(off, 1 / L), h = this.W.phys.ray(pv, n, L + 0.3, { filter: solid }), k = h ? clamp((h.t - 0.3) / L, 0.12, 1) : 1; this.camK = k < this.camK ? k : damp(this.camK, k, 5, dt); this.camD = L * this.camK;
    const s = this.shake * this.shake * 0.22 * FEEL.shake, j = () => (Math.random() - 0.5) * s; c.p = add(mad(pv, n, this.camD), [j(), j(), j()]); c.dir = d; c.fov = damp(c.fov, z ? (a.id === 'sniper' ? 0.42 : 0.72) : 1.05, 14, dt);
  }
  draw(ents, chars) {
    for (const a of this.list) { const near = dist(a.c, this.cam.p); a.dis = (a === this.me ? this.camK < 0.3 : near < 1.9) ? 1.75 : 0; if (a.gun) a.gun.dis = a.dis; chars.push(a); if (a.gun) ents.push(a.gun); } for (const f of this.foes) (f.big ? chars : ents).push(f.view());
    const orb = this.foeM.orb, nd = this.guns.get('nade'); for (const s of this.shots) { const A = s.k === 'acid', z = A ? 0.24 : 1.6; ents.push({ model: A ? orb : nd, M: mTRS(s.p, [0, 0, 0, 1], [z, z, z]), c: s.p, r: 0.5, tint: [1, 1, 1, 0], noShadow: A }); }
    const H = this.W.defs.get('heart'); for (const d of this.drops) { const s = d.t < 3 && Math.sin(this.t * 16) < 0 ? 0.01 : 1; ents.push({ model: H.model, M: mTRS([d.p[0], d.p[1] + 0.15 + Math.sin(this.t * 3) * 0.07, d.p[2]], [0, Math.sin(this.t), 0, Math.cos(this.t)], [s, s, s]), c: d.p, r: 1, tint: [1, 0.37, 0.52, 1.5] }); }
  }
  lights() { return this.lamps.slice(-5).map(({ p, c, r }) => ({ p, c, r })); }
  kick(v, p) { this.shake = Math.min(1, this.shake + v * (p ? clamp(1.2 - dist(p, this.cam.p) / 30) : 1)); }
  dust(p, n) { this.fx.burst([p[0], p[1] + 0.2, p[2]], n, { sp: 2.4, up: 0.6, drag: 1.5, life: 0.8, s0: 0.35, s1: 1, a: 0.4, kind: 1, c: [0.42, 0.34, 0.26] }); }
  blood(p, d) { this.fx.burst(mad(p, d, -0.1), 6, { sp: 3.6, up: 0.6, g: 14, life: 0.4, s0: 0.09, s1: 0.02, a: 1, kind: 1, c: [0.35, 0.75, 0.06] }); }
  gib(p, n, acid) { this.fx.burst(p, n, { sp: 6, up: 0.9, g: 17, life: 0.75, s0: 0.2, s1: 0.04, a: 1, kind: 1, vr: 5, c: acid ? [0.4, 1.1, 0.08] : [0.32, 0.07, 0.03] }); }
  blast(p) {
    const q = [p[0], p[1] + 0.6, p[2]]; this.fx.add({ p: q, life: 0.16, s0: 1.8, s1: 3.6, c: [6, 3.8, 1.6], kind: 2 }); this.fx.burst(q, 26, { sp: 11, up: 0.6, g: 13, life: 0.65, s0: 0.11, s1: 0, c: [7, 3.2, 0.7] }); this.fx.burst(q, 18, { sp: 3.4, up: 0.8, drag: 2, life: 1.6, s0: 0.8, s1: 2.3, a: 0.6, kind: 1, c: [0.13, 0.11, 0.1] });
    this.marks.ring(p, 7, 0.45, [1, 0.75, 0.4]); this.marks.scorch(p, 3.6); this.lamps.push({ p: [q[0], q[1] + 0.8, q[2]], c: [60, 32, 12], r: 14, t: 0.18 }); this.kick(0.75, p); this.cry('explode', p, 1.1); for (const b of this.W.phys.bodies) { const d = dist(b.p, q); if (d < 6) b.push(b.p, mul(norm(add(sub(b.p, q), [0, 0.6, 0])), 8 * (1 - d / 6) / b.im)); }
  }
  /** เสียงตามระยะ: ไฟล์จริงผ่าน shot เสียงสังเคราะห์ผ่าน fx */
  cry(n, p, v = 1) { const S = this.S, c = this.cam, d = dist(p, c.p); if (FILE.has(n) || n.startsWith('boot')) { const x = d > 0.5 ? ((p[0] - c.p[0]) * -c.dir[2] + (p[2] - c.p[2]) * c.dir[0]) / d : 0; S?.shot?.(n, v / (1 + d * 0.05), x * 0.8, clamp(d / 75)); } else S?.fx?.(n, v / (1 + d * 0.06)); }
  end() { this.on = false; this.W.setPlay(false); this.reset(); this.zoom = false; this.hud?.off(); }
}
const FILE = new Set(['rifle', 'shotgun', 'sniper', 'explode', 'reload', 'empty', 'pickup', 'hurt', 'land']);
