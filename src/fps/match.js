// โหมดยิงบุคคลที่หนึ่ง: สองทีม รอบ เงิน ซื้อของ วาง/กู้ระเบิด บอท · ไม่แตะ WebGL จึงทดสอบใน node ได้
// การยิงและระเบิดอยู่ combat.js · ท่าทาง กล้อง และรายการวาดอยู่ show.js
import { Character } from '../engine/physics.js';
import { Animator } from '../engine/anim.js';
import { cleanChar, PRESETS } from '../game/cast.js';
import { sub, mul, mad, norm, dist, len, damp, clamp, wrapAngle } from '../engine/math.js';
import { GUNS, GEAR, TEAMS, RULE, NAMES, EYE, TALL, MAXCASH, dirOf } from './data.js';
import { Grid } from './grid.js';
import { think, mind } from './bot.js';
import { rigOf } from './view.js';
import { Tracers } from './shoot.js';
import { combat } from './combat.js';
import { show } from './show.js';

const RAD = Math.PI / 180, rnd = (a, b) => a + Math.random() * (b - a), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const solid = (c) => !c.ent?.def?.clip;
const START = () => [0, 0, 'pistol', 'knife'];

export class Match {
  constructor({ world, guns, fx, sound, hud = null, view = null, hole = null }) {
    Object.assign(this, { W: world, guns, fx, sound, hud, view, holeM: hole }); if (view) view.cue = (n) => this.sound.shot?.(n, 0.5);
    this.fps = true; this.cam = { p: [0, 5, 0], dir: [0, 0, -1], fov: 1.02 }; this.tracers = new Tracers();
    this.on = false; this.skill = 1; this.sens = 1; this.reset();
  }
  reset() {
    Object.assign(this, { list: [], shots: [], smokes: [], drops: [], holes: [], noise: [], lamps: [], sites: [], t: 0, phase: 'menu', shake: 0, paused: false, me: null, spec: null, was1: null });
    this.bomb = { st: 'none', p: [0, 0, 0], def: 0, need: 8 };
  }

  // ---------- เตรียมสนาม ----------
  begin() {
    const W = this.W; this.reset(); W.setPlay(true); this.on = true;
    this.mode = W.rules?.mode || 'tdm'; this.rule = { ...RULE[this.mode], team: 5, ...W.rules };
    const pads = [[], []];
    for (const e of W.ents) {
      const k = e.def.fps;
      if (e.role === 'start' || e.def.zone || ((e.role === 'enemy' || e.role === 'npc') && e.anim)) e.hidden = true;
      if (k === 'blue' || k === 'red') pads[+(k === 'red')].push(e);
      if (k === 'site') this.sites.push({ e, n: 'ABCDEF'[this.sites.length] || '?' });
    }
    const lift = (e) => [e.p[0], e.p[1] + 0.05, e.p[2]], st = W.ents.find((e) => e.role === 'start');
    let seeds = pads.flat().map(lift);
    if (!seeds.length) seeds = [st ? lift(st) : [0, W.terrain.height(0, 0) + 0.05, 0]];
    this.grid = new Grid(W.phys, seeds);
    if (!this.grid.n) throw new Error('จุดเกิดอยู่ในกำแพงหรือลอยอยู่ ย้ายจุดเกิดลงพื้นก่อน');
    this.home = [0, 1].map((s) => { const e = pads[s][0], p = e ? lift(e) : this.grid.any(); return { p, yaw: e ? e.rot[1] * RAD + Math.PI : 0, spots: this.spots(p, 5) }; });
    this.sites = this.sites.filter((s) => { const n = this.grid.near(s.e.p, 8); if (n >= 0) s.c = this.grid.p(n); return n >= 0; });
    for (const s of this.sites) { s.holds = this.posts(s, 1); s.guard = this.posts(s, 0); }
    if (this.mode === 'bomb' && !this.sites.length) this.setMode('tdm');
    const c = this.home[0]; this.cam.p = [c.p[0], c.p[1] + 9, c.p[2]]; this.cam.dir = norm([-Math.sin(c.yaw), -0.35, -Math.cos(c.yaw)]);
    this.hud?.lobby(this);
  }
  /** เปลี่ยนโหมดก่อนเริ่ม (หน้าเลือกฝ่าย) */
  setMode(m) { if (m === 'bomb' && !this.sites.length) return; this.mode = m; this.rule = { ...RULE[m], team: 5, ...this.W.rules, mode: m }; }
  /** จุดยืนรอบจุดเกิด ห่างกันพอไม่ซ้อน */
  spots(p, n) {
    const g = this.grid, s = g.near(p, 8), o = []; if (s < 0) return [p];
    const q = [s], seen = new Set(q);
    for (let h = 0; h < q.length && o.length < n && h < 4000; h++) {
      const a = g.p(q[h]); if (g.w[q[h]] < 0.3 && o.every((b) => flat(a, b) > 1.5)) o.push(a);
      for (let d = 0; d < 4; d++) { const m = g.nb[q[h] * 8 + d]; if (m >= 0 && !seen.has(m)) { seen.add(m); q.push(m); } }
    }
    while (o.length < n) o.push([...(o[0] || p)]);
    return o;
  }
  /** จุดคุมจุดวาง: มีที่กำบัง และเห็นทางที่ฝ่าย from เดินเข้ามา */
  posts(s, from) {
    const g = this.grid, way = [], eye = (p) => [p[0], p[1] + 1.5, p[2]], c = [], o = [];
    for (const seed of [0, 1.7, 4.1]) {
      const w = g.path(this.home[from].p, s.c, seed) || [];
      for (let i = 1; i < w.length; i++) { const n = Math.ceil(flat(w[i], w[i - 1]) / 3); for (let k = 0; k < n; k++) way.push(w[i - 1].map((v, x) => v + (w[i][x] - v) * k / n)); }
    }
    for (let n = 0; n < g.n; n++) { const p = g.p(n), d = flat(p, s.c); if (d >= 2.5 && d <= 15 && Math.abs(p[1] - s.c[1]) < 3 && g.w[n] >= 0.3 && g.w[n] <= 1.3) c.push([p, d + g.r() * 8]); }
    c.sort((a, b) => a[1] - b[1]);
    for (const [p] of c.slice(0, 260)) {
      if (o.length >= 8) break;
      if (o.some((q) => flat(q.p, p) < 3) || !this.sees(eye(p), eye(s.c))) continue;
      let f = null, bd = 7; for (const w of way) { const d = flat(w, p); if (d > bd && d < 42 && this.sees(eye(p), eye(w))) { bd = d; f = w; } }
      if (f) o.push({ p, f });
    }
    if (!o.length) o.push({ p: s.c, f: way[Math.max(0, way.length - 5)] || this.home[from].p });
    return o;
  }

  // ---------- เริ่มเกมและรอบ ----------
  start({ side = 0, skill = 1, name = 'คุณ', watch = false } = {}) {
    Object.assign(this, { skill, flip: side, score: [0, 0], streak: [0, 0], round: 0, list: [], left: this.rule.time || 0 });
    for (let q = 0; q < 2; q++) for (let i = 0; i < this.rule.team; i++) {
      const bot = watch || q > 0 || i > 0;
      this.list.push({ id: this.list.length, squad: q, bot, name: bot ? NAMES[q ^ side][i] : name, k: 0, d: 0, as: 0, cash: this.rule.cash, inv: START(), am: {}, nades: {}, armor: 0, helm: false, kit: false, seed: Math.random() * 9, ch: new Character(this.W.phys, [0, 0, 0], { r: 0.34, h: TALL[0], step: 0.5 }), tint: [1, 1, 1, 0], r: 1.6, eye: EYE[0], alive: false });
    }
    this.me = watch ? null : this.list[0]; this.dress(); this.next(); this.hud?.begin(this);
  }
  dress() {
    for (const a of this.list) {
      a.side = a.squad ^ this.flip; const m = this.W.cast.model(cleanChar(PRESETS[TEAMS[a.side].hero][2]), () => true);
      if (a.model !== m) { a.model = m; a.anim = new Animator(m); a.rig = rigOf(m); }
    }
  }
  live(side) { return this.list.filter((a) => a.alive && (side === undefined || a.side === side)); }
  cur(a) { return a.slot === 4 ? a.nid : a.slot === 5 ? 'c4' : a.inv[a.slot] || 'knife'; }
  fill(a) { for (const s of [1, 2]) { const id = a.inv[s]; if (id) a.am[id] = [GUNS[id].mag, GUNS[id].res]; } }
  best(a) { return a.inv[1] ? 1 : a.inv[2] ? 2 : 3; }
  spawn(a, p, yaw) {
    Object.assign(a, { alive: true, hp: 100, yaw, pitch: 0, rp: 0, ry: 0, vx: 0, vz: 0, sp: 0, spS: 0, use: 0, rel: 0, next: this.t + 0.4, shotT: -9, si: 0, crouch: false, zoom: 0, slow: 0, step: 0, ai: a.bot ? mind() : null, dieT: 0, nid: 'nade', hurtBy: new Map(), eye: EYE[0], hy: 0, hidden: false, slot: this.best(a) });
    Object.assign(a.ch, { h: TALL[0], p: [p[0], p[1] + 0.03, p[2]], v: [0, 0, 0], ground: true });
    a.anim.up = null; a.anim.play('Idle', { force: true, fade: 0.01 }); this.pose(a, 0.016);
  }
  next() {
    const R = this.rule, bomb = this.mode === 'bomb'; this.round++;
    if (bomb && this.round === R.half + 1) {
      this.flip ^= 1; this.streak = [0, 0]; this.dress();
      for (const a of this.list) Object.assign(a, { cash: R.cash, inv: START(), nades: {}, armor: 0, helm: false, kit: false });
      this.hud?.banner('สลับฝั่ง', `ตอนนี้คุณอยู่ฝ่าย${TEAMS[this.me?.side ?? 0].n}`);
    }
    Object.assign(this, { shots: [], smokes: [], drops: [], holes: [], noise: [], phase: 'freeze', clock: R.freeze, spec: null });
    this.bomb = { st: 'none', p: [0, 0, 0], def: 0, need: 8 };
    const at = [0, 0];
    for (const a of this.list) {
      const h = this.home[a.side]; a.bomb = false; a.inv[2] ||= 'pistol';
      this.spawn(a, h.spots[at[a.side]++ % h.spots.length], h.yaw); if (a.bot) this.shop(a); this.fill(a); a.slot = this.best(a);
    }
    if (bomb) {
      const l = this.live(1); l[Math.floor(Math.random() * l.length)].bomb = true; this.bomb.st = 'carry';
      this.plan = { site: Math.floor(Math.random() * this.sites.length), split: Math.random() < 0.6, rush: Math.random() < 0.35 };
    }
    this.hud?.round(this);
  }

  // ---------- ซื้อของ ----------
  canBuy(a) { return !!a?.alive && (this.mode === 'tdm' || ((this.phase === 'freeze' || (this.phase === 'live' && this.rule.round - this.clock < 15)) && flat(a.ch.p, this.home[a.side].p) < 14)); }
  price(id) { return (GUNS[id] || GEAR[id]).price; }
  /** เหตุผลที่ซื้อไม่ได้ ('' = ซื้อได้) */
  why(a, id) {
    const w = GUNS[id] || GEAR[id];
    if (!this.canBuy(a)) return 'หมดเวลาซื้อ';
    if (w.team !== undefined && w.team !== a.side) return `ขายเฉพาะ${TEAMS[w.team].n}`;
    if (id === 'kit' && this.mode === 'tdm') return 'ใช้ในโหมดวางระเบิด';
    if ((w.slot < 3 && a.inv[w.slot] === id) || (w.slot === 4 && a.nades[id]) || (id === 'kit' && a.kit) || (id === 'helm' && a.helm && a.armor >= 100)) return 'มีแล้ว';
    if (id === 'vest' && a.armor >= 100) return 'เกราะเต็ม';
    return a.cash < w.price ? 'เงินไม่พอ' : '';
  }
  buy(a, id) {
    if (this.why(a, id)) return false;
    const w = GUNS[id] || GEAR[id]; a.cash -= w.price;
    if (id === 'vest') a.armor = 100;
    else if (id === 'helm') { a.armor = 100; a.helm = true; }
    else if (id === 'kit') a.kit = true;
    else if (w.slot === 4) a.nades[id] = 1;
    else { if (w.slot === 1 && a.inv[1]) this.drop(a, a.inv[1]); a.inv[w.slot] = id; a.am[id] = [w.mag, w.res]; Object.assign(a, { slot: w.slot, rel: 0, zoom: 0, next: this.t + 0.5 }); }
    if (a === this.me) this.sound.shot?.('pickup', 0.5);
    return true;
  }
  /** บอทซื้อของตามเงินที่มี */
  shop(a) {
    const B = (id) => this.buy(a, id), r = Math.random(), main = a.side ? 'ak' : 'rifle';
    if (!a.inv[1]) {
      if (a.cash >= 5600 && r < 0.16) B('sniper'); else if (a.cash >= this.price(main) + 650) B(main);
      else if (a.cash >= 2300) B(r < 0.6 ? 'smg' : 'shotgun'); else if (this.round > 1 && a.cash >= 1950 && r < 0.4) B('smg');
    }
    if (a.armor < 60) B(a.cash >= 1000 ? 'helm' : 'vest');
    if (!a.side && a.cash > 900 && Math.random() < 0.6) B('kit');
    if (a.cash > 700 && Math.random() < 0.6) B('nade');
    if (a.cash > 700 && Math.random() < 0.45) B('can');
    if (a.inv[2] === 'pistol' && !a.inv[1] && a.cash >= 700 && Math.random() < 0.3) B('revolver');
  }

  // ---------- ลูป ----------
  update(dt, inp) {
    if (!this.on || this.paused) return;
    if (this.phase === 'menu') this.W.tick(dt);
    else { const n = Math.max(1, Math.min(6, Math.round(dt * 60))); for (let i = 0; i < n; i++) this.tick(dt / n, inp, i === 0); }
    for (const a of this.list) this.pose(a, dt);
    this.camera(dt); this.tracers.update(dt, this.cam.p); this.smoke(dt);
  }
  tick(dt, inp, first) {
    this.t += dt; this.W.tick(dt); if (this.W.phys.bodies.length) this.W.phys.step(dt);
    for (const a of this.list) {
      if (!a.alive) { a.dieT += dt; continue; }
      const o = a === this.me ? this.human(a, inp, first) : think(this, a, dt);
      this.work(a, o, dt); if (!a.alive) continue;
      this.move(a, o, dt); const k = this.t - a.shotT > 0.12 ? 9 : 1.2; a.ry = damp(a.ry, 0, k, dt); a.rp = damp(a.rp, 0, k, dt);
      if (a.rel && a.relIn && this.t >= a.relIn) this.reloaded(a); if (a.rel && this.t >= a.rel) a.rel = 0;
      if (a.bot) a.zoom = this.cur(a) === 'sniper' ? 1 : 0;
    }
    this.fly(dt); this.pick(); this.bombs(dt); this.judge(dt);
    for (const l of this.lamps) l.t -= dt; this.lamps = this.lamps.filter((l) => l.t > 0);
    while (this.noise.length && this.t - this.noise[0].t > 2) this.noise.shift();
  }
  /** แปลงปุ่มของผู้เล่นเป็นคำสั่งเดิน */
  human(a, inp, first) {
    const h = first ? inp.hit : {}, w = GUNS[this.cur(a)];
    if (h.slot) this.swap(a, h.slot); if (h.wheel) this.cycle(a, h.wheel); if (h.last && a.was) this.swap(a, a.was);
    if (h.jump) a.jb = this.t + 0.12; if (h.reload) this.reload(a); if (h.drop) this.toss1(a); if (h.use) this.grab(a);
    if (h.aim && w.zoom && !a.rel) a.zoom = (a.zoom + 1) % (w.zoom.length + 1);
    if ((h.attack || inp.atk) && !a.use) this.trigger(a, !!h.attack);
    return { f: inp.y, s: inp.x, yaw: a.yaw, jump: this.t < (a.jb || 0), crouch: !!inp.crouch, walk: !!inp.sprint, use: !!inp.use || (a.slot === 5 && !!inp.atk) };
  }
  swap(a, s) {
    if (s === 4) { const l = ['nade', 'can'].filter((k) => a.nades[k]); if (!l.length) return; a.nid = a.slot === 4 ? l[(l.indexOf(a.nid) + 1) % l.length] : l[0]; }
    else if (s === a.slot || (s === 5 ? !a.bomb : !a.inv[s])) return;
    if (a.slot !== s) a.was = a.slot;
    Object.assign(a, { slot: s, rel: 0, zoom: 0, si: 0, next: this.t + (s === 3 ? 0.3 : 0.45) });
    if (a === this.me) this.sound.shot?.('pickup', 0.25);
  }
  cycle(a, d) { const l = [1, 2, 3, 4, 5].filter((s) => (s === 4 ? a.nades.nade || a.nades.can : s === 5 ? a.bomb : a.inv[s])); this.swap(a, l[(l.indexOf(a.slot) + d + l.length) % l.length]); }

  // ---------- ของตก ----------
  drop(a, id) {
    const p = mad([a.ch.p[0], a.ch.p[1] + 0.9, a.ch.p[2]], dirOf(a.yaw, 0), a.alive ? 0.7 : 0.1), g = this.W.phys.ray(p, [0, -1, 0], 6), q = g ? g.p : a.ch.p;
    this.drops.push({ id, am: a.am[id] || [GUNS[id].mag, 0], p: [q[0], q[1] + 0.03, q[2]], yaw: Math.random() * 6.28, by: a, t: this.t });
    if (this.drops.length > 24) this.drops.shift(); if (a.inv[1] === id) a.inv[1] = 0;
  }
  toss1(a) {
    if (a.slot === 5 && a.bomb) { this.loose(a, true); a.slot = this.best(a); }
    else if (a.slot === 1 && a.inv[1]) { this.drop(a, a.inv[1]); Object.assign(a, { slot: this.best(a), rel: 0, zoom: 0, next: this.t + 0.4 }); }
  }
  /** ระเบิดหลุดมือ: ต้องตกในที่เดินไปเก็บได้ */
  loose(a, fwd) {
    const b = this.bomb, p = fwd ? mad(a.ch.p, dirOf(a.yaw, 0), 1.2) : a.ch.p, n = this.grid.near(p, 5); a.bomb = false;
    Object.assign(b, { st: 'drop', p: n >= 0 ? this.grid.p(n) : [...a.ch.p], t0: this.t, by: a }); this.hud?.note(this, 1, 'ระเบิดตกแล้ว');
  }
  pick() {
    const b = this.bomb;
    for (const a of this.list) {
      if (!a.alive) continue; const p = a.ch.p;
      if (!a.inv[1]) { const d = this.drops.find((x) => !(x.by === a && this.t - x.t < 1.2) && dist(x.p, p) < 1); if (d) this.take(a, d); }
      if (b.st === 'drop' && a.side === 1 && dist(b.p, p) < 1.1 && !(b.by === a && this.t - b.t0 < 1.5)) { a.bomb = true; b.st = 'carry'; this.snd('pickup', a, 0.6); this.hud?.note(this, 1, `${a === this.me ? 'คุณ' : a.name}ถือระเบิด`); }
    }
  }
  take(a, d) { this.drops.splice(this.drops.indexOf(d), 1); if (a.inv[1]) this.drop(a, a.inv[1]); a.inv[1] = d.id; a.am[d.id] = d.am; Object.assign(a, { slot: 1, rel: 0, zoom: 0, next: this.t + 0.4 }); this.snd('pickup', a, 0.6); }
  /** ปืนที่พื้นใกล้มือ */
  near1(a) { let b = null, bd = 1.7; for (const d of this.drops) { const l = dist(d.p, a.ch.p); if (l < bd && d.id !== a.inv[1]) { bd = l; b = d; } } return b; }
  grab(a) { const d = !this.useable(a) && this.near1(a); if (d) this.take(a, d); }

  // ---------- เคลื่อนที่ ----------
  move(a, o, dt) {
    const C = a.ch, w = GUNS[this.cur(a)], still = this.phase === 'freeze' || a.use > 0, low = o.crouch || a.use > 0;
    if (low && !a.crouch) { a.crouch = true; C.h = TALL[1]; }
    else if (!low && a.crouch && !this.W.phys.sphere([C.p[0], C.p[1] + TALL[0] - 0.32, C.p[2]], 0.28)) { a.crouch = false; C.h = TALL[0]; }
    a.eye = damp(a.eye, EYE[+a.crouch], 13, dt);
    let x = -o.f * Math.sin(o.yaw) + o.s * Math.cos(o.yaw), z = -o.f * Math.cos(o.yaw) - o.s * Math.sin(o.yaw); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
    const v = still ? 0 : w.mv * (a.crouch ? 0.4 : o.walk ? 0.52 : 1) * (a.zoom ? 0.55 : 1) * (this.t < a.slow ? 0.6 : 1) * (a.bot ? 0.95 : 1), k = C.ground ? (l > 0.05 ? 11 : 14) : 2.2;
    a.vx = damp(a.vx, x * v, k, dt); a.vz = damp(a.vz, z * v, k, dt);
    if (!still) for (const q of this.list) {
      if (q === a || !q.alive || Math.abs(C.p[1] - q.ch.p[1]) > 1.6) continue;
      const dx = C.p[0] - q.ch.p[0], dz = C.p[2] - q.ch.p[2], d = Math.hypot(dx, dz); if (d < 0.72 && d > 1e-3) { const f = (0.72 - d) * 72 / d * dt; a.vx += dx * f; a.vz += dz * f; }
    }
    if (o.jump && (C.ground || C.air < 0.1) && !still) { a.jb = 0; C.v[1] = 7.4; C.ground = false; C.air = 0.2; }
    const p = C.p, was = C.ground, vy = C.v[1]; C.move(dt, [a.vx, 0, a.vz]);
    const mx = C.p[0] - p[0], mz = C.p[2] - p[2]; a.sp = Math.min(9, Math.hypot(mx, mz) / dt); a.spS = damp(a.spS, a.sp, 12, dt); if (a.sp > 0.4) a.mv = Math.atan2(-mx, -mz);
    if (C.ground && !was && vy < -4) { this.snd('land', a, clamp(-vy / 16)); if (a === this.me && this.view) this.view.land = 1; if (vy < -14) this.hurt(a, (-vy - 14) * 9, 'leg', null, 'fall'); if (!a.alive) return; }
    if (C.ground && a.sp > 3.4 && (a.step += a.sp * dt) > 2.1) { a.step = 0; this.snd('boot' + Math.floor(Math.random() * 3), a, a === this.me ? 0.22 : 0.5); }
    if (C.p[1] < -1.2) this.hurt(a, 999, 'body', null, 'fall');
  }

  // ---------- วาง/กู้ระเบิด ----------
  siteAt(p) {
    return this.sites.findIndex(({ e }) => {
      const b = e.model.bounds, r = -e.rot[1] * RAD, c = Math.cos(r), s = Math.sin(r), x = p[0] - e.p[0], z = p[2] - e.p[2];
      return Math.abs(x * c + z * s) < (b.max[0] - b.min[0]) / 2 * e.s[0] && Math.abs(z * c - x * s) < (b.max[2] - b.min[2]) / 2 * e.s[2] && Math.abs(p[1] - e.p[1]) < Math.max(3, e.s[1]);
    });
  }
  useable(a) {
    if (!a?.alive || !a.ch.ground) return '';
    if (a.side === 1) return this.phase === 'live' && a.bomb && this.siteAt(a.ch.p) >= 0 ? 'plant' : '';
    return this.phase === 'planted' && this.bomb.st === 'on' && dist(this.bomb.p, a.ch.p) < 1.6 ? 'defuse' : '';
  }
  act(a) { return a.use > 0; }
  work(a, o, dt) {
    const k = o.use ? this.useable(a) : '', b = this.bomb, R = this.rule;
    if (!k) { if (a.use) { a.use = 0; if (a.side === 0) b.def = 0; if (a.slot === 5 && a.bot) a.slot = this.best(a); } return; }
    if (!a.use) {
      if (k === 'defuse' && this.live(0).some((x) => x !== a && x.use)) return;
      if (k === 'plant') a.slot = 5;
      a.zoom = a.rel = 0; this.snd('case', a, 0.5); a.anim.playUpper('Use', { speed: 0.6 });
    }
    a.use += dt;
    if (k === 'plant' && a.use >= R.plant) {
      Object.assign(b, { st: 'on', p: mad(a.ch.p, dirOf(a.yaw, 0), 0.35), site: this.siteAt(a.ch.p), t: R.fuse, def: 0, bt: 0, by: a });
      Object.assign(a, { use: 0, bomb: false, slot: this.best(a), next: this.t + 0.5, cash: Math.min(MAXCASH, a.cash + 300) }); this.phase = 'planted'; this.snd('case', a, 0.8);
      for (const x of this.list) if (x.ai) x.ai.goal = x.ai.path = null;
      this.hud?.banner(`วางระเบิดที่จุด ${this.sites[b.site].n}`, this.me?.side ? 'เฝ้าไว้จนระเบิดทำงาน' : 'รีบไปกู้ระเบิด', 3);
    } else if (k === 'defuse') {
      b.need = a.kit ? R.kit : R.defuse; b.def = a.use;
      if (b.def >= b.need) { a.use = 0; b.st = 'off'; a.cash = Math.min(MAXCASH, a.cash + 300); this.over(0, 'กู้ระเบิดสำเร็จ', 3500); }
    }
  }
  bombs(dt) {
    const b = this.bomb; if (b.st !== 'on') return;
    b.t -= dt; b.lit = (b.lit || 0) - dt;
    if ((b.bt -= dt) <= 0) { b.bt = 0.12 + clamp(b.t / this.rule.fuse) * 0.9; b.lit = 0.12; this.beep(b.p); this.lamps.push({ p: [b.p[0], b.p[1] + 0.3, b.p[2]], c: [9, 0.8, 0.4], r: 4, t: 0.09 }); }
    if (b.t <= 0) { b.st = 'gone'; const was = this.phase; if (was === 'planted') this.over(1, 'ระเบิดทำงาน', 3500); this.blast(b.p, 26, 500, b.by, 'c4'); }
  }

  // ---------- แพ้ชนะ ----------
  judge(dt) {
    const R = this.rule, lead = () => (this.score[0] === this.score[1] ? -1 : +(this.score[1] > this.score[0]));
    if (this.phase === 'end') return;
    if (this.mode === 'tdm') {
      if (this.phase === 'freeze') { if ((this.clock -= dt) <= 0) { this.phase = 'live'; this.hud?.banner('เริ่ม', `ทีมแรกที่ปราบครบ ${R.limit} ชนะ`, 2); } return; }
      this.left -= dt; for (const a of this.list) if (!a.alive && a.dieT > R.respawn) this.back(a);
      const w = this.score.findIndex((s) => s >= R.limit); if (w >= 0 || this.left <= 0) this.finish(w >= 0 ? w : lead());
      return;
    }
    if (this.phase === 'freeze') { if ((this.clock -= dt) <= 0) { this.phase = 'live'; this.clock = R.round; } return; }
    if (this.phase === 'over') {
      if ((this.clock -= dt) > 0) return;
      const w = this.score.findIndex((s) => s >= R.win); if (w >= 0) this.finish(w); else if (this.round >= R.win * 2 - 1) this.finish(lead()); else this.next();
      return;
    }
    const n0 = this.live(0).length, n1 = this.live(1).length;
    if (this.phase === 'planted') { if (!n0) this.over(1, 'กำจัดหน่วยครบ', 3250); return; }
    this.clock -= dt; if (!n1) this.over(0, 'กำจัดแก๊งครบ', 3250); else if (!n0) this.over(1, 'กำจัดหน่วยครบ', 3250); else if (this.clock <= 0) this.over(0, 'หมดเวลา', 3250);
  }
  /** เกิดใหม่ในโหมดดวลทีม */
  back(a) { const [p, yaw] = this.far(a); this.spawn(a, p, yaw); a.cash = this.rule.cash; if (a.bot) { a.inv[1] = 0; this.shop(a); } a.armor = 100; this.fill(a); a.slot = this.best(a); if (a === this.me) this.hud?.alive(this); }
  over(side, why, prize) {
    if (this.phase === 'over' || this.phase === 'end') return;
    const planted = this.phase === 'planted', q = side ^ this.flip; this.phase = 'over'; this.clock = this.rule.over; this.score[q]++; this.streak[q] = 0; this.streak[1 - q]++;
    const loss = 1400 + 500 * Math.min(4, this.streak[1 - q] - 1);
    for (const a of this.list) { a.use = 0; a.cash = Math.min(MAXCASH, a.cash + (a.side === side ? prize : loss + (planted && a.side === 1 ? 800 : 0))); }
    this.hud?.over(this, side, why);
  }
  finish(q) { this.phase = 'end'; this.won = q; for (const a of this.list) a.use = 0; this.hud?.end(this, q); }
  /** จุดเกิดใหม่ที่ห่างศัตรูพอดี และหันไปทางโล่ง */
  far(a) {
    const E = this.live(1 - a.side); let b = this.home[a.side].p, bd = -1e9, y = 0, L = 0;
    for (let i = 0; i < 26; i++) {
      const p = this.grid.any(); let d = 60; for (const e of E) { const l = flat(e.ch.p, p); d = Math.min(d, l - (l < 40 && this.sees([p[0], p[1] + 1.5, p[2]], this.eye(e)) ? 30 : 0)); }
      d -= Math.abs(d - 28) * 0.4; if (d > bd) { bd = d; b = p; }
    }
    for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283, h = this.W.phys.ray([b[0], b[1] + 1.4, b[2]], dirOf(q, 0), 40), l = h ? h.t : 40; if (l > L) { L = l; y = q; } }
    return [b, wrapAngle(y)];
  }
  end() { this.on = false; this.W.setPlay(false); this.reset(); if (this.view) this.view.id = null; this.hud?.off(); }

  // ---------- ตัวช่วย ----------
  eye(a) { const p = a.ch.p; return [p[0], p[1] + a.eye, p[2]]; }
  sees(a, b) { const v = sub(b, a), l = len(v); return l < 0.05 || !this.W.phys.ray(a, mul(v, 1 / l), l, { filter: solid }); }
  near(p, r) { for (let i = 0; i < 8; i++) { const n = this.grid.near([p[0] + rnd(-r, r), p[1], p[2] + rnd(-r, r)], 2); if (n >= 0 && this.grid.w[n] < 1.3) return this.grid.p(n); } return [...p]; }
  /** ฝ่ายแก๊งเดินเบาเมื่อใกล้จุดวางและยังมีเวลา */
  quiet(a) { return this.phase === 'live' && a.side === 1 && this.clock > 40 && !this.plan?.rush && this.sites.some((s) => flat(s.c, a.ch.p) < 15); }
}
Object.assign(Match.prototype, combat, show);
