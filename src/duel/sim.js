// ดวลแรงโน้มถ่วง: เวลา ยก กด ขว้างหิน · ภูผา ตั้งรับเก็บแรงแล้วคืนเป็นคลื่น · กติกาล้วน ไม่แตะจอ ทดสอบใน node ได้
import { sub, mul, len, clamp, rng, wrapAngle, dampAngle } from '../engine/math.js';
import { Character } from '../engine/physics.js';
import { Masses, Charge } from '../engine/gravity.js';
const H = 1 / 60; export const RAD = 23;
/** ท่า: [เวลาทั้งท่า, เวลาออกฤทธิ์, พลังที่ใช้, คูลดาวน์] */
export const KIT = {
  vela: { name: 'เวลา', role: 'คุมแรงโน้มถ่วง', hp: 112, run: 5, tip: 'ยกหินมาวนรอบตัว แล้วขว้างหรือบีบรวมเป็นอุกกาบาต', acts: { atk: [0.42, 0.14, 0, 0.42], s1: [0.7, 0.3, 18, 1.2], s2: [0.8, 0.34, 26, 3.5], s3: [1.5, 1.02, 60, 8] }, label: { atk: 'ขว้างหิน', guard: 'โล่แรงผลัก', s1: 'ยกหิน', s2: 'กดทับ', s3: 'อุกกาบาต' } },
  phupha: { name: 'ภูผา', role: 'รับแรงแล้วคืน', hp: 110, run: 5.2, tip: 'ตั้งรับตอนโดนโจมตีเพื่อเก็บแรง แล้วกดคืนแรง', acts: { atk: [0.42, 0.16, 0, 0], s1: [0.8, 0.34, 0, 1], s2: [0.5, 0.05, 20, 2.2], s3: [1.0, 0.58, 35, 5] }, label: { atk: 'ชก', guard: 'รับแรง', s1: 'คืนแรง', s2: 'พุ่งชน', s3: 'ทุบพื้น' } },
};
export const other = (k) => (k === 'vela' ? 'phupha' : 'vela');
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), face = (y) => [Math.sin(y), 0, Math.cos(y)];
export class Duel {
  /** walls = [{ a: [มุมต่ำ], b: [มุมสูง], hp }] · on(เหตุการณ์, ข้อมูล) · dent(x, z, r, ลึก) */
  constructor({ phys, height, walls = [], on, dent, seed = 1 }) {
    Object.assign(this, { phys, height, on: on || (() => { }), dent: dent || (() => { }), r: rng(seed), t: 0, acc: 0, over: null, waves: [], press: [] });
    this.walls = walls.map((w) => ({ ...w, max: w.hp })); this.M = new Masses(height, { seed, max: 70, onhit: (q, t, s) => this.stone(q, t, s), onland: (q, s) => this.on('land', { p: q.p, s: q.s * s }) });
    this.f = ['vela', 'phupha'].map((k, i) => { const z = i ? -7 : 7; return { k, K: KIT[k], hp: KIT[k].hp, en: 60, ch: new Character(phys, [0, height(0, z) + 0.02, z], { r: 0.36, h: 1.7 }), yaw: i ? 0 : Math.PI, st: 'move', t: 0, act: null, combo: 0, cd: {}, kx: 0, kz: 0, inv: 0, guard: false, sp: 0, C: new Charge(100), held: 0, ai: { next: 0, x: 0, y: 0, hold: 0 } }; });
    for (let i = 0; i < 20; i++) { const a = this.r() * 6.283, d = 5 + this.r() * 14, s = 0.32 + this.r() * 0.4, x = Math.sin(a) * d, z = Math.cos(a) * d; this.M.add({ p: [x, height(x, z) + s, z], s }); }
  }
  get(k) { return this.f.find((q) => q.k === k); } foe(f) { return this.f[f === this.f[0] ? 1 : 0]; }
  mid(f) { const p = f.ch.p; return [p[0], p[1] + 1, p[2]]; }
  ready(f, k) { const a = f.K.acts[k]; return f.st === 'move' && !this.over && f.en >= a[2] && !(f.cd[k] > 0) && (f.k !== 'phupha' || k !== 's1' || f.C.k > 0.1); }
  update(dt, inp) { this.acc = Math.min(this.acc + dt, 0.1); let first = true; while (this.acc >= H - 1e-9) { this.acc -= H; this.step(inp, first); first = false; } if (!first) for (const k in inp) if (inp[k]) inp[k].hit = {}; }
  step(inp, first) {
    this.t += H; for (const f of this.f) this.fighter(f, this.over ? {} : inp[f.k] || {}, first);
    // ไม่ให้สองคนซ้อนกัน
    const [a, b] = this.f, d = flat(a.ch.p, b.ch.p); if (d < 0.8 && Math.abs(a.ch.p[1] - b.ch.p[1]) < 1.5) { const u = d > 0.01 ? [(a.ch.p[0] - b.ch.p[0]) / d, (a.ch.p[2] - b.ch.p[2]) / d] : [1, 0], k = (0.8 - d) / 2; a.ch.p[0] += u[0] * k; a.ch.p[2] += u[1] * k; b.ch.p[0] -= u[0] * k; b.ch.p[2] -= u[1] * k; }
    for (const q of this.press) { q.t += H; if (!q.on && q.t >= 0.55) { q.on = true; const p = [q.p[0], this.height(q.p[0], q.p[2]), q.p[2]]; q.p = p; this.M.field({ p, r: q.r, a: [0, -45, 0], t: 1.1, by: 'vela' }); this.dent(p[0], p[2], q.r, 0.55); this.on('crater', { p, r: q.r, by: 'vela' }); this.tear(p, q.r, 3); } if (q.on && q.t >= q.next) { q.next = q.t + 0.2; const f = this.get('phupha'); if (flat(f.ch.p, q.p) < q.r) { this.hurt(f, 3.2, { pin: true, p: this.mid(f) }); f.ch.v[1] = Math.min(f.ch.v[1], -14); } } } this.press = this.press.filter((q) => q.t < 1.65);
    for (const w of this.waves) this.wave(w); this.waves = this.waves.filter((w) => w.x < w.L);
    this.M.update(H, this.f.map((f) => ({ id: f.k, p: this.mid(f), r: 0.62 })));
    for (const q of this.M.l) if (q.hot > 0) { const w = this.walls.find((x) => x.hp > 0 && [0, 1, 2].every((i) => q.p[i] > x.a[i] - q.s * 0.4 && q.p[i] < x.b[i] + q.s * 0.4)); if (w) { const s = len(q.v); q.hot = 0; q.v = mul(q.v, -0.15); this.smash(w, q.s * s * 1.6, q.p); } }
    if (!this.over) { const l = this.f.find((f) => f.hp <= 0); if (l) { l.hp = 0; l.st = 'ko'; l.t = 0; l.guard = false; l.act = null; { const o = this.foe(l), v = sub(l.ch.p, o.ch.p), n = Math.hypot(v[0], v[2]) || 1; l.kx = v[0] / n * 8; l.kz = v[2] / n * 8; l.ch.v[1] = Math.max(l.ch.v[1], 6.5); } this.over = this.foe(l).k; this.M.drop('vela'); this.on('ko', { win: this.over, p: this.mid(l) }); } }
  }
  /** ฉีกหินขึ้นจากพื้น */
  tear(p, r, n) { for (let i = 0; i < n; i++) { const a = this.r() * 6.283, d = r * (0.3 + this.r() * 0.6), x = p[0] + Math.sin(a) * d, z = p[2] + Math.cos(a) * d, s = 0.34 + this.r() * 0.36; this.M.add({ p: [x, this.height(x, z) + s * 0.5, z], v: [0, 4 + this.r() * 3, 0], s }); } }
  smash(w, n, p) { if (w.hp <= 0) return; w.hp -= n; if (w.hp > 0) { this.on('chip', { p: [...p], w }); return; } const c = [0, 1, 2].map((i) => (w.a[i] + w.b[i]) / 2); for (let i = 0; i < 6; i++) this.M.add({ p: [0, 1, 2].map((k) => w.a[k] + (w.b[k] - w.a[k]) * (0.2 + 0.6 * this.r())), v: [(this.r() - 0.5) * 7, 2 + this.r() * 4, (this.r() - 0.5) * 7], s: 0.45 + this.r() * 0.45 }); this.on('wall', { w, p: c }); }
  /** แรงเข้าตัว · คืนค่าที่โดนจริง */
  hurt(f, n, { kb = 0, up = 0, dir = [0, 0, 0], heavy = false, pin = false, p } = {}) {
    if (f.inv > 0 || f.st === 'ko' || this.over) return 0; const g = f.guard, full = n;
    if (g && f.k === 'phupha') { n = f.C.take(n * 1.7, true) / 1.7; if (f.C.broke > 0) this.stun(f, 1.2, 'break'); else this.on('absorb', { f, n: full, p, heavy }); } else if (g) { f.en -= full * 1.1; n *= 0.22; if (f.en <= 0) { f.en = 0; this.stun(f, 1, 'break'); } else this.on('block', { f, n: full, p, heavy }); }
    f.hp -= n; const held = g && f.st === 'guard', k = held ? 0.25 : 1; f.kx += dir[0] * kb * k; f.kz += dir[2] * kb * k; if (up && !held) f.ch.v[1] = Math.max(f.ch.v[1], up);
    if (!held) { if (heavy && f.st !== 'break') { this.stun(f, 0.9, 'fly'); f.inv = 0; } else if (!pin && f.st !== 'fly' && f.st !== 'break') this.stun(f, 0.3, 'hit'); else if (pin && f.st === 'move') this.stun(f, 0.22, 'pin'); this.on('hit', { f, n, p: p || this.mid(f), heavy, pin }); }
    return n;
  }
  stun(f, t, st) { if (f.act && f.k === 'vela' && f.act.k === 's3') this.M.squeeze('vela', 1.9); f.st = st; f.t = t; f.act = null; f.guard = false; }
  stone(q, t, s) { const f = this.get(t.id), d = sub(t.p, this.mid(this.foe(f))), l = Math.hypot(d[0], d[2]) || 1, big = q.big; this.hurt(f, q.s * s * (big ? 0.2 : 0.36), { kb: big ? 5 : 3, up: big ? 5 : 0, dir: [d[0] / l, 0, d[2] / l], heavy: big, p: q.p }); this.on('stone', { q, f, big }); }
  /** คลื่นคืนแรง วิ่งฉีกพื้นไปข้างหน้า */
  wave(w) { const x0 = w.x; w.x += 27 * H; const p = [w.p[0] + w.d[0] * w.x, 0, w.p[2] + w.d[2] * w.x]; p[1] = this.height(p[0], p[2]); if (Math.floor(w.x / 1.6) > Math.floor(x0 / 1.6)) { this.dent(p[0], p[2], w.w * 0.8, 0.16 + 0.3 * w.k); this.on('rip', { p, w: w.w, d: w.d, k: w.k }); this.M.blast(p, w.w + 0.8, 5 + 5 * w.k); }
    for (const q of this.walls) if (q.hp > 0 && p[0] > q.a[0] - w.w * 0.6 && p[0] < q.b[0] + w.w * 0.6 && p[2] > q.a[2] - w.w * 0.6 && p[2] < q.b[2] + w.w * 0.6) this.smash(q, w.dmg * 3, [p[0], p[1] + 1, p[2]]);
    const f = this.foe(w.by); if (!w.done && flat(f.ch.p, p) < w.w + 0.4 && f.ch.p[1] - p[1] < 1.4 + w.k) { w.done = true; this.hurt(f, w.dmg, { kb: 7 + 9 * w.k, up: 3 + 4 * w.k, dir: w.d, heavy: true, p: this.mid(f) }); this.on('return', { f, k: w.k, p: this.mid(f) }); } }
  start(f, k) { const a = f.K.acts[k]; f.en -= a[2]; f.st = 'act'; f.guard = false; f.act = { k, t: 0, dur: a[0], hit: a[1], fired: false, n: 0 }; f.cd[k] = a[3] + a[0]; if (k === 'atk' && f.k === 'phupha') { f.combo = this.t - (f.last || -9) < 0.75 ? (f.combo + 1) % 3 : 0; f.act.n = f.combo; } if (f.k === 'vela' && k === 's3') { const need = 9 - this.M.held('vela').length; if (need > 0) { this.tear(f.ch.p, 4, Math.min(need, 5)); this.grab(f, 14, 1.1); } for (const q of this.M.held('vela')) q.up = 1; this.M.squeeze('vela', 0.7); } if (f.k === 'phupha' && k === 's3') f.ch.v[1] = 9.5; this.on('cast', { f, k }); }
  grab(f, n, R) { return this.M.grab('vela', this.mid(f), 11, n, () => { const p = f.ch.p, s3 = f.act?.k === 's3'; return [p[0], p[1] + (s3 ? 3.9 : 1.5), p[2]]; }, R); }
  aim(f, sp) { const o = this.foe(f), p = this.mid(o), t = flat(f.ch.p, p) / sp; return [p[0] + (o.vx || 0) * t * 0.7, p[1], p[2] + (o.vz || 0) * t * 0.7]; }
  fire(f) {
    const o = this.foe(f), k = f.act.k, d = flat(f.ch.p, o.ch.p), F = face(f.yaw), near = (R, c) => { const v = sub(o.ch.p, f.ch.p), l = Math.hypot(v[0], v[2]) || 1; return l < R && Math.abs(v[1]) < 1.8 && (v[0] * F[0] + v[2] * F[2]) / l > c; };
    if (f.k === 'vela') {
      if (k === 'atk') { const s = this.M.hurl('vela', this.aim(f, 25), 25, 1); if (s.length) this.on('hurl', { f, n: 1 }); else { this.on('push', { f }); if (near(4.4, 0.4)) this.hurt(o, 4, { kb: 11, dir: F }); for (const q of this.M.l) if (!q.by && flat(q.p, f.ch.p) < 4) { q.v = [q.v[0] + F[0] * 9, 3, q.v[2] + F[2] * 9]; q.rest = false; } } }
      else if (k === 's1') { const free = this.M.l.filter((q) => !q.by && !q.hot && len(sub(q.p, this.mid(f))) < 11).length; if (free < 5) this.tear(f.ch.p, 3.4, 5 - free); const g = this.grab(f, Math.max(0, 8 - this.M.held('vela').length), 1.9); this.on('lift', { f, n: g.length }); }
      else if (k === 's2') { const p = [...o.ch.p]; p[1] = this.height(p[0], p[2]); this.press.push({ p, r: 3.1, t: 0, next: 0.55, on: false }); this.on('mark', { p, r: 3.1, t: 0.55 }); }
      else { const s = this.M.hurl('vela', this.aim(f, 30), 30); for (const q of s) q.big = true; this.on('meteor', { f, n: s.length }); }
      return;
    }
    if (k === 'atk') { f.last = this.t + f.act.dur - f.act.hit; this.on('swing', { f }); if (near(2.4, 0.3)) { const e = f.act.n === 2; this.hurt(o, [5, 6, 9][f.act.n], { kb: e ? 9 : 2.5, up: e ? 3.5 : 0, dir: F, heavy: e, p: this.mid(o) }); } const w = this.walls.find((q) => q.hp > 0 && this.touch(f, q, 1.3)); if (w) this.smash(w, 14, [f.ch.p[0] + F[0], f.ch.p[1] + 1.2, f.ch.p[2] + F[2]]); }
    else if (k === 's1') { const c = f.C.k; f.C.release(); this.waves.push({ by: f, p: [...f.ch.p], d: F, x: 0.6, L: 8 + 16 * c, w: 1.2 + 1.3 * c, k: c, dmg: 6 + 29 * c, done: false }); this.on('burst', { f, k: c }); }
    else if (k === 's3') { const p = [f.ch.p[0], this.height(f.ch.p[0], f.ch.p[2]), f.ch.p[2]]; f.ch.v[1] = -20; this.dent(p[0], p[2], 3.6, 0.5); this.M.blast(p, 6.5, 10); this.tear(p, 3, 3); this.on('crater', { p, r: 3.6, by: 'phupha' }); if (d < 5.2 && o.ch.p[1] - p[1] < 1.6) { const v = sub(o.ch.p, f.ch.p), l = Math.hypot(v[0], v[2]) || 1; this.hurt(o, 15, { kb: 8, up: 6, dir: [v[0] / l, 0, v[2] / l], heavy: true, p: this.mid(o) }); } for (const w of this.walls) if (w.hp > 0 && this.touch(f, w, 3)) this.smash(w, 40, p); }
  }
  touch(f, w, m) { const p = f.ch.p; return p[0] > w.a[0] - m && p[0] < w.b[0] + m && p[2] > w.a[2] - m && p[2] < w.b[2] + m && p[1] < w.b[1]; }
  fighter(f, I, first) {
    const o = this.foe(f), P = f.ch.p, hit = first ? I.hit || {} : {}; for (const k in f.cd) f.cd[k] = Math.max(0, f.cd[k] - H); f.inv = Math.max(0, f.inv - H); f.C.tick(H); f.t = Math.max(0, f.t - H); if (f.st !== 'guard') f.en = Math.min(100, f.en + 10 * H); else if (f.k === 'vela') { f.en -= 7 * H; if (f.en <= 0) { f.en = 0; this.stun(f, 0.9, 'break'); } }
    if (/^(hit|pin|break)$/.test(f.st) && f.t <= 0) f.st = 'move'; if (f.st === 'fly' && f.t <= 0 && f.ch.ground) { f.st = 'move'; f.inv = 0.7; }
    const want = wrapAngle(Math.atan2(o.ch.p[0] - P[0], o.ch.p[2] - P[2])); let mx = I.x || 0, mz = I.z || 0; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    if (f.st === 'move' || f.st === 'guard') { for (const k of ['s3', 's2', 's1', 'atk']) if ((hit[k] || (k === 'atk' && I.atk)) && f.st !== 'act') { if (f.st === 'guard' && k !== 's1') continue; const g = f.st; f.st = 'move'; if (this.ready(f, k)) { f.yaw = want; this.start(f, k); } else { f.st = g; if (hit[k]) this.on('no', { f, k }); } } }
    if (f.st === 'move' && I.guard && f.en > 5) f.st = 'guard'; else if (f.st === 'guard' && !I.guard) f.st = 'move'; f.guard = f.st === 'guard';
    let vx = 0, vz = 0; if (f.st === 'move' || f.st === 'guard') { const s = f.K.run * (f.guard ? 0.32 : 1); vx = mx * s; vz = mz * s; const lock = f.guard || ml < 0.1 || flat(P, o.ch.p) < 3; f.yaw = dampAngle(f.yaw, lock ? want : Math.atan2(mx, mz), 14, H); if (hit.jump && f.ch.ground && !f.guard) { f.ch.v[1] = f.k === 'vela' ? 9.5 : 7.8; this.on('jump', { f }); } }
    if (f.act) { const a = f.act; a.t += H; if (a.t < a.hit) f.yaw = dampAngle(f.yaw, want, 8, H); const F = face(f.yaw); if (f.k === 'phupha') { if (a.k === 's2') { const s = 19 * clamp((a.dur - a.t) / 0.2); vx = F[0] * s; vz = F[2] * s; if (!a.hitf && flat(P, o.ch.p) < 1.5 && Math.abs(P[1] - o.ch.p[1]) < 1.6) { a.hitf = true; this.hurt(o, 11, { kb: 10, up: 3, dir: F, heavy: true, p: this.mid(o) }); } const w = this.walls.find((q) => q.hp > 0 && this.touch(f, q, 0.75)); if (w) this.smash(w, 60, this.mid(f)); } else if (a.k === 'atk' && a.t < a.hit + 0.08 && flat(P, o.ch.p) > 1.25) { vx = F[0] * 5; vz = F[2] * 5; } else if (a.k === 's3' && a.t < a.hit) { const s = Math.min(6, flat(P, o.ch.p) * 1.6); vx = F[0] * s; vz = F[2] * s; } }
      if (!a.fired && a.t >= a.hit) { a.fired = true; this.fire(f); } if (f.act && a.t >= a.dur) { f.act = null; f.st = 'move'; if (f.k === 'vela') this.M.squeeze('vela', 1.9); } }
    f.vx = vx + f.kx; f.vz = vz + f.kz; f.sp = Math.hypot(vx, vz); const drag = Math.exp(-(f.ch.ground ? 5 : 1.6) * H); f.kx *= drag; f.kz *= drag; const g = this.M.pull(P, f.k); f.ch.v[1] += g[1] * H; if (f.k === 'vela' && !f.ch.ground && f.ch.v[1] < 0 && I.jump) f.ch.v[1] += 17 * H; // เวลากดค้าง = ลอยช้า
    f.ch.move(H, [f.vx, 0, f.vz]); const r = Math.hypot(f.ch.p[0], f.ch.p[2]); if (r > RAD) { f.ch.p[0] *= RAD / r; f.ch.p[2] *= RAD / r; } f.held = f.k === 'vela' ? this.M.held('vela').length : 0;
  }
  /** บอท: คืนคำสั่งแบบเดียวกับผู้เล่น · lv 0–1 = ความไว */
  bot(f, lv = 0.6) {
    const A = f.ai, o = this.foe(f), P = f.ch.p, d = flat(P, o.ch.p), I = { x: A.x, z: A.z || 0, guard: A.hold > this.t, jump: A.float > this.t, hit: {} }; if (this.t < A.next) return I; A.next = this.t + 0.16 + (1 - lv) * 0.22 + this.r() * 0.1; const u = [(o.ch.p[0] - P[0]) / (d || 1), (o.ch.p[2] - P[2]) / (d || 1)], go = (k, s) => { A.x = u[0] * k - u[1] * s; A.z = u[1] * k + u[0] * s; const r = Math.hypot(P[0], P[2]); if (r > RAD - 5) { A.x -= P[0] / r * 0.9; A.z -= P[2] / r * 0.9; } }, use = (k) => { if (this.ready(f, k)) { I.hit[k] = 1; I.guard = false; A.hold = 0; return true; } return false; }, R = this.r;
    if (this.t > (A.turn || 0)) { A.turn = this.t + 1.2 + R() * 1.6; A.side = R() < 0.5 ? -1 : 1; }
    if (f.k === 'vela') {
      go(d < 7 ? -1 : d > 13 ? 0.8 : 0, A.side * 0.7); const wave = this.waves.some((w) => !w.done && w.x < d + 2), punch = o.act && d < 3.4; if ((wave || punch) && R() < 0.35 + lv * 0.4) { if (wave && f.ch.ground && R() < 0.5) { I.hit.jump = 1; A.float = this.t + 0.6; } else A.hold = this.t + 0.45; return { ...I, guard: A.hold > this.t }; }
      if (f.held >= 5 && f.en > 72 && use('s3')) return I; if (f.held < 2 && use('s1')) return I; if (d < 4 && use('atk')) return I; if (!(o.guard && R() < lv) && f.en > 45 && R() < 0.4 && use('s2')) return I; if (f.held && !(o.guard && R() < lv * 0.8) && R() < 0.75) use('atk'); return I;
    }
    go(d > 2 ? 1 : 0, d > 5 ? A.side * 0.45 : 0); const hot = this.M.l.some((q) => q.hot > 0 && flat(q.p, P) < 9), under = this.press.some((q) => flat(q.p, P) < q.r), charge = o.act?.k === 's3'; if ((hot || under || charge) && f.C.broke <= 0 && R() < 0.3 + lv * 0.45) A.hold = this.t + 0.5;
    if (f.C.k > 0.35 + 0.3 * R() && d < 8 + 14 * f.C.k && use('s1')) return I; if (A.hold > this.t) return { ...I, guard: true }; if (d < 2.3) { if (R() < 0.75) use('atk'); return I; } if (d < 5 && R() < 0.45 && use('s3')) return I; if (d > 4 && d < 11 && R() < 0.5) use('s2'); return I;
  }
}
