// กติกาและการเคลื่อนไหวของเกมเทนนิส: เสิร์ฟ โต้ เข้า/ออก แต้ม ชาร์จ ไม้ตาย คู่แข่ง AI · ไม่แตะ WebGL ให้บอทเล่นใน node ได้
// ฝั่ง 0 อยู่ z บวก (เรา) ฝั่ง 1 อยู่ z ลบ · หน้า = เข้าหาตาข่าย
import { rng, clamp } from '../engine/math.js';
import { COURT as C, SURF, SHOT, POWER, HEROES, SKILL, REACH, LEAD, HAND, TOSS } from './data.js';
import { Score } from './score.js';
import { ball, step, trace, solve, DT } from './ball.js';
const hyp = Math.hypot, sg = (s) => (s ? -1 : 1);
export class Tennis {
  /** ai = ระดับของแต่ละฝั่ง (null = คนเล่น) */
  constructor({ heroes = ['volt', 'doom'], ai = [null, 1], games = 4, surf = 'hard', seed = 1, first = 0, assist = true } = {}) {
    this.r = rng(seed); this.S = SURF[surf]; this.sc = new Score(games, first); this.t = 0; this.acc = 0; this.ev = []; this.assist = assist; this.b = ball(); this.path = []; this.stat = [0, 1].map(() => ({ ace: 0, win: 0, err: 0, df: 0, top: 0 })); this.long = 0; this.rally = 0;
    this.P = heroes.map((k, i) => { const h = HEROES[k], a = ai[i] === null || ai[i] === undefined ? null : SKILL[ai[i]]; return { side: i, k, h, ai: a, x: 0, z: 0, vx: 0, vz: 0, spd: (3.7 + h.spd * 0.28) * (a ? a.sp : 1), ch: null, sw: null, en: 0, push: 0, aim: [0, 0], ctl: null }; }); this.ready();
  }
  emit(...e) { this.ev.push(e); }
  gauss() { let s = 0; for (let i = 0; i < 4; i++) s += this.r(); return (s - 2) * 1.1; }
  // ---------- เริ่มแต้ม ----------
  ready(second = false) {
    const s = this.sc.server, h = this.sc.half, P = this.P; this.sv = s; this.half = h; this.second = second; this.phase = 'serve'; this.wait = 0; this.last = -1; this.path = []; this.rally = 0; for (const p of P) { p.ch = p.sw = null; p.rush = false; p.vx = p.vz = 0; p.push = 0; p.think = null; }
    const a = P[s], b = P[1 - s], x = sg(s) * (h ? -1 : 1); a.x = x * 1.1; a.z = sg(s) * (C.L + 0.35); if (!second) { b.x = -x * 3.1; b.z = -sg(s) * (C.L + 0.9); } this.b = ball(); this.b.dead = true; this.hold(); a.srv = { at: 0.9 + this.r() * 0.7 };
  }
  hold() { const a = this.P[this.sv]; this.b.p = [a.x - sg(this.sv) * 0.35, 1.05, a.z - sg(this.sv) * 0.35]; }
  toss() { this.phase = 'toss'; this.tt = 0; this.emit('toss', this.sv); }
  /** กรอบเสิร์ฟ: [x0, x1] */
  box() { const x = sg(this.sv) * (this.half ? 1 : -1); return x > 0 ? [0, C.W] : [-C.W, 0]; }
  strike(p, kind) {
    const e = this.tt - TOSS.best, q = clamp(1 - Math.max(0, Math.abs(e) - TOSS.ace) / TOSS.ok), ace = Math.abs(e) <= TOSS.ace; p.sw = { t0: this.t, at: this.t + 0.13, end: this.t + 0.6, k: 'serve', st: 'oh', q, ace, kind, late: Math.sign(e) }; this.phase = 'srvhit';
  }
  serve(p) {
    const { q, ace, kind, late } = p.sw, [x0, x1] = this.box(), m = (x0 + x1) / 2, S = SHOT.serve, sl = kind === 'slice', pw = (this.second ? 0.3 : p.ai ? 0.25 + p.ai.pw * 0.47 : 0.72) * q + (ace && !(p.ai && this.second) ? (p.ai ? 0.28 * p.ai.pw : 0.28) : 0) - (sl ? 0.22 : 0), from = [p.x + sg(p.side) * 0.12, 2.72, p.z - sg(p.side) * 0.35], er = (0.16 + (1 - q) * (this.second ? 0.45 : 1.25)) * (p.ai ? p.ai.er : 1) * (1.2 - p.h.ctl * 0.06);
    const x = clamp(m + p.aim[0] * 1.72, x0 + 0.2, x1 - 0.2) + this.gauss() * er * 0.7, z = -sg(p.side) * (C.SV - 0.75 - (this.second ? 0.5 : 0)) + -sg(p.side) * (this.gauss() * er * 0.7 + (1 - q) * (late > 0 ? -0.5 : 0.7)); this.fly(p, from, x, z, 'serve', { v: (S.v[0] + S.v[1] * Math.max(0, pw) + p.h.pow * 0.7) * (p.ai ? 0.66 + p.ai.pw * 0.34 : 1) * (this.second ? 0.86 : 1), c: sl ? sg(p.side) * -5 * (this.half ? -1 : 1) : 0, clear: 0.1 + (1 - q) * -0.1 }); this.phase = 'rally'; this.srv = true; this.emit('hit', p.side, 'serve', this.kmh, ace ? 1 : 0);
  }
  /** ปล่อยลูกจาก from ไปลง (x,z) */
  fly(p, from, x, z, k, o) { const S = SHOT[k], b = (this.b = ball()); b.p = [...from]; b.g = S.g; b.c = o.c || 0; b.up = S.up; b.run = S.run; b.kick = o.kick || 1; b.heavy = o.heavy || 0; const s = solve(from, x, z, { v: o.v, T: o.T, g: S.g, c: b.c, clear: o.clear ?? 0.18 }); b.v = s.v; if (o.dip) b.v[1] -= o.dip; b.fx = o.fx || ''; b.k = k; this.last = p.side; this.kmh = Math.round(hyp(...b.v) * 3.6); this.land = [x, z]; this.path = trace(b, this.S, this.t); this.srv = false; this.stat[p.side].top = Math.max(this.stat[p.side].top, this.kmh); for (const q of this.P) { q.ch = null; q.think = null; } }
  // ---------- หาจุดตี ----------
  can(p, e) { return e[3] * sg(p.side) > 0.15 && e[4] < 2 && (!this.srv || e[4] > 0) && e[2] < 2.75; }
  /** จุดรับที่ดีที่สุด: [เวลา, จุดยืน x, z, ความสูงลูก] */
  plan(p) {
    const s = sg(p.side); let b = null, bs = 1e9; for (let i = 0; i < this.path.length; i += 2) { const e = this.path[i], dt = e[0] - this.t; if (dt < 0.05 || !this.can(p, e)) continue; const y = e[2], fx = e[1] - s * HAND, bx = e[1] + s * HAND, x = Math.abs(fx - p.x) < Math.abs(bx - p.x) + 0.7 ? fx : bx, z = e[3] + s * 0.3, need = hyp(x - p.x, z - p.z) / p.spd, hi = y > 1.95 ? Math.abs(y - 2.35) * 1.4 + (this.b.k === 'lob' ? -0.9 : 0.25) : Math.abs(y - 1.0) * 1.1, sc = hi + Math.max(0, need - dt) * 9 + (e[4] ? 0 : 1.1) + dt * 0.3 + (Math.abs(z) < 1.2 ? 2 : 0); if (sc < bs) { bs = sc; b = [e[0], x, z, y]; } } return b;
  }
  /** ลูกจะผ่านใกล้ตัวที่สุดเมื่อไร */
  meet(p) { let b = null, bd = 1e9; const s = sg(p.side); for (const e of this.path) { if (e[0] < this.t - 0.001) continue; if (e[0] > this.t + 0.7) break; if (!this.can(p, e)) continue; const lat = Math.abs(e[1] - p.x), d = hyp(Math.max(0, lat - HAND), (e[3] + s * 0.3 - p.z) * 1.0) + Math.abs(e[2] - 1.1) * 0.08; if (d < bd) { bd = d; b = e; } } return b && [b, bd]; }
  // ---------- ตีโต้ ----------
  press(p, kind) {
    if (this.phase === 'serve' && this.sv === p.side && this.wait > 0.35) { this.toss(); return; } if (this.phase === 'toss' && this.sv === p.side) { if (this.tt > 0.3) this.strike(p, kind); return; }
    if (this.phase !== 'rally' || this.last === p.side || p.sw) return; if (kind === 'super' && p.en < 1) return; if (p.ch) { p.ch.k = kind; return; } p.ch = { t: this.t, k: kind }; this.emit('charge', p.side, kind);
  }
  swing(p, e, d) { const y = e[2], rt = (e[1] - p.x) * sg(p.side), k = p.ch.k, oh = y > 1.95; p.sw = { t0: this.t, at: Math.max(e[0], this.t + 0.03), end: Math.max(e[0], this.t + 0.03) + 0.42, k, st: oh ? 'oh' : rt >= 0 ? 'fh' : 'bh', d, hit: [e[1], e[2], e[3]], ch: this.t - p.ch.t, mv: hyp(p.vx, p.vz) }; }
  contact(p) {
    const w = p.sw, b = this.b, s = sg(p.side), f = -s, A = p.ai, far = clamp((w.d - 0.35) / (REACH - 0.35)), run = clamp((w.mv - 1.2) / 4), hot = clamp((hyp(...b.v) - 15) / 16), rush = clamp(1 - w.ch / 0.18), heavy = b.heavy && this.last !== p.side ? 0.4 : 0, q = clamp(1 - far * 0.55 - rush * 0.35 - heavy - run * 0.32 - hot * 0.22), charge = clamp((w.ch + LEAD) / 0.85), smash = w.st === 'oh' && w.k !== 'lob' && w.k !== 'drop' && w.k !== 'super'; let k = smash ? 'smash' : w.k; const S = SHOT[k], sup = k === 'super' && POWER[p.h.sp], perfect = !!sup || (q > 0.8 && charge > 0.72), pw = charge * (0.45 + 0.55 * q);
    const [ax, ay] = p.aim, er = (0.32 + (1 - q) * 1.9 + pw * 0.3 + Math.max(0, this.rally - 8) * 0.05) * (1.28 - p.h.ctl * 0.09) * (A ? A.er : 0.9) * (sup ? 0.5 : 1), g = () => this.gauss() * er * 0.6; let x = ax * 3.6, z = f * (k === 'drop' ? 2.7 : k === 'lob' ? 10 : k === 'smash' ? 7.4 + ay * 1.6 : 8.5 + (ay > 0 ? ay * 1.9 : ay * 2.6)); if (!ax) x = this.gauss() * 0.8; x += g() * 1.3; z += f * g() * 2;
    if (perfect) p.en = Math.min(1, p.en + 0.05); if (sup) p.en = 0; else p.en = Math.min(1, p.en + 0.085 + pw * 0.05); const dip = this.r() < (0.006 + (1 - q) * 0.05 + Math.max(0, this.rally - 8) * 0.002) * (A ? A.er : 0.9) ? 1.2 + this.r() * 1.4 : 0, crv = sup?.curve ? (x >= 0 ? -1 : 1) * sup.curve : 0; if (crv) x = clamp(x, -3.5, 3.5);
    if (this.path.length && b.bn === 0 && this.last !== p.side) this.emit('volley', p.side); this.rally++; this.long = Math.max(this.long, this.rally);
    this.fly(p, [...b.p], x, z, k, { v: S.v ? S.v[0] + S.v[1] * pw + p.h.pow * 0.55 + (sup?.v || 0) - (1 - q) * 3 : 0, T: S.T, c: crv, dip, kick: sup?.kick, heavy: sup?.heavy, fx: sup ? p.h.sp : perfect ? 'hot' : '', clear: k === 'drop' ? 0.28 : 0.16 + (k === 'top' ? 0.12 : 0) }); if (heavy) { p.push = 0.35; } this.emit('hit', p.side, k, this.kmh, sup ? 2 : perfect ? 1 : 0, w.st); if (sup) this.emit('super', p.side, p.h.sp);
  }
  // ---------- จบแต้ม ----------
  /** ลูกตาย: ฝั่ง s ได้แต้ม */
  award(s, why) { if (this.phase === 'over' || this.phase === 'end') return; const o = 1 - s, st = this.stat; if (why === 'df') st[o].df++; else if (why === 'ace') st[s].ace++; else if (why === 'win') st[s].win++; else st[o].err++; this.P[s].en = Math.min(1, this.P[s].en + 0.08); this.P[o].en = Math.min(1, this.P[o].en + 0.12); const r = this.sc.win(s); this.phase = r === 'match' ? 'end' : 'over'; this.wait = 0; this.won = s; this.result = r; for (const p of this.P) p.ch = null; this.emit('point', s, why, r); }
  fault() { if (this.second) return this.award(1 - this.sv, 'df'); this.phase = 'fault'; this.wait = 0; this.emit('fault', this.sv); }
  landed() {
    const b = this.b, [x, , z] = b.p, s = this.last, mine = z * sg(s) > 0; if (b.bn === 1) {
      const M = 0.06, bx = this.box(), good = this.srv ? !mine && Math.abs(z) <= C.SV + M && x >= bx[0] - M && x <= bx[1] + M : !mine && Math.abs(z) <= C.L + M && Math.abs(x) <= C.W + M; this.emit('bounce', x, z, good ? 1 : 0); if (this.phase !== 'rally') return; if (good) { this.in = true; return; } if (this.srv) this.fault(); else this.award(1 - s, mine || this.net ? 'net' : 'out');
    } else { this.emit('bounce', x, z, 2); if (this.phase === 'rally') this.award(s, this.srv ? 'ace' : 'win'); }
  }
  // ---------- สมองคู่แข่ง ----------
  mind(p) {
    const A = p.ai, r = this.r, o = this.P[1 - p.side], c = { x: 0, y: 0, press: null }; if (this.phase === 'serve' && this.sv === p.side) { if (this.wait > p.srv.at) { p.aim = [(r() < 0.5 ? -1 : 1) * A.am * (0.4 + r() * 0.6), 0]; p.srv.hit = TOSS.best + this.gauss() * 0.075 * A.er; c.press = 'top'; } return c; } if (this.phase === 'toss' && this.sv === p.side) { if (this.tt >= p.srv.hit) c.press = r() < 0.3 ? 'slice' : 'top'; return c; }
    if (this.phase !== 'rally' || this.last === p.side || this.last < 0) return c; if (!p.think) { const re = A.re * (0.7 + r() * 0.6) * (this.srv ? 0.55 : 1); p.think = { go: this.t + re, wind: 0.2 + r() * 0.35 + A.pw * 0.3 }; } const T = p.think; if (this.t < T.go) return c; const pl = this.plan(p); if (!pl) return c; T.pl = pl;
    if (!p.ch && !p.sw && pl[0] - this.t < T.wind + LEAD) {
      const deep = Math.abs(o.z) > 11, net = Math.abs(o.z) < 6, v = r(), far = hyp(pl[1] - p.x, pl[2] - p.z) / p.spd > pl[0] - this.t; let k = p.en >= 1 && r() < A.sup ? 'super' : net && v < 0.5 ? 'lob' : deep && !this.srv && Math.abs(pl[2]) < 13 && v < 0.1 * (0.4 + A.am) ? 'drop' : far && v < 0.5 ? 'slice' : v > 0.86 ? 'slice' : 'top'; const open = o.x > 0 ? -1 : 1, wise = r() < 0.35 + A.am * 0.45; p.aim = [clamp((wise ? open : r() < 0.5 ? -1 : 1) * A.am * (0.35 + r() * 0.75), -1.04, 1.04), r() < 0.7 ? A.am * r() : -r() * 0.6]; c.press = k; p.rush = k !== 'lob' && k !== 'drop' && Math.abs(pl[2]) < 10.6 && r() < 0.25 + A.am * 0.45;
    } return c;
  }
  // ---------- เดิน ----------
  /** อยากไปที่ (x,z) ด้วยสัดส่วนความเร็ว k */
  to(p, x, z, k, dt) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), v = Math.min(p.spd * k, d / 0.09); this.drive(p, d > 0.02 ? dx / d * v : 0, d > 0.02 ? dz / d * v : 0, dt); }
  drive(p, vx, vz, dt) { const k = 1 - Math.exp(-(p.h.spd * 0.8 + 8) * dt), s = sg(p.side); p.vx += (vx - p.vx) * k; p.vz += (vz - p.vz) * k; if (p.push > 0) { p.push -= dt; p.vz = s * 5.5; } p.x = clamp(p.x + p.vx * dt, -8.6, 8.6); p.z = s * clamp((p.z + p.vz * dt) * s, 0.7, 17.4); }
  walk(p, c, dt) {
    const s = sg(p.side), hu = !p.ai, mv = hu && (c.x || c.y), inc = this.phase === 'rally' && this.last === 1 - p.side; if (this.phase === 'serve' && this.sv === p.side) { if (mv) { const x = sg(this.sv) * (this.half ? -1 : 1); p.x = x * clamp(p.x * x + c.x * x * dt * 3, 0.35, 3.6); } p.vx = p.vz = 0; this.hold(); return; } if (this.phase === 'toss' || this.phase === 'srvhit') { if (this.sv === p.side) { p.vx = p.vz = 0; return; } }
    if (p.sw) { const w = p.sw; if (w.k !== 'serve' && this.t < w.at) this.to(p, w.hit[0] - (w.st === 'bh' ? -1 : 1) * s * (w.st === 'oh' ? 0.2 : HAND), w.hit[2] + s * 0.3, 0.55, dt); else this.drive(p, 0, 0, dt); return; }
    if (inc && (p.ch || !hu || (this.assist && !mv))) { const pl = !hu ? p.think?.pl : this.plan(p); if (pl) { this.to(p, pl[1], pl[2], !hu ? 1 : p.ch ? 0.95 : 0.8, dt); return; } if (!hu || p.ch) { this.drive(p, 0, 0, dt); return; } }
    if (mv) { const l = Math.max(1, hyp(c.x, c.y)); this.drive(p, c.x / l * p.spd * s, -c.y / l * p.spd * s, dt); return; }
    // กลับไปยืนรอกลางสนาม
    if ((!hu || this.assist) && this.phase === 'rally') { const net = this.last === p.side && (p.rush || Math.abs(p.z) < 5.5); this.to(p, clamp((this.land?.[0] || 0) * 0.18, -0.8, 0.8), s * (net ? 3.4 : C.L + 0.5), hu ? 0.6 : 0.75, dt); } else this.drive(p, 0, 0, dt);
  }
  /** เดินเวลา c = คำสั่งของคนเล่น {x ขวา, y หน้า, press} */
  update(dt, c = null) { this.acc += Math.min(dt, 0.12); let q = c?.press; while (this.acc >= DT) { this.acc -= DT; this.tick(DT, c && { x: c.x, y: c.y, press: q }); q = null; } if (q && c) this.keep = q; else if (this.keep && c && !c.press) { const k = this.keep; this.keep = null; this.press(this.P[0], k); } }
  tick(dt, hc) {
    this.t += dt; this.wait += dt; const b = this.b;
    for (const p of this.P) { const c = p.ai ? this.mind(p) : hc || { x: 0, y: 0, press: null }; if (!p.ai) { p.aim = [clamp(c.x, -1, 1), clamp(c.y, -1, 1)]; } if (c.press) this.press(p, c.press); this.walk(p, c, dt); }
    if (this.phase === 'toss') { this.tt += dt; const a = this.P[this.sv]; b.p = [a.x + sg(this.sv) * 0.12, TOSS.y + TOSS.v * this.tt - 4.9 * this.tt ** 2, a.z - sg(this.sv) * 0.35]; if (b.p[1] < 1.3 && this.tt > 0.5) { this.phase = 'serve'; this.wait = 0; this.hold(); a.srv = { at: 0.6 }; this.emit('retoss', this.sv); } } else if (this.phase === 'srvhit') { this.tt += dt; const a = this.P[this.sv]; b.p[1] = TOSS.y + TOSS.v * this.tt - 4.9 * this.tt ** 2; if (this.t >= a.sw.at) this.serve(a); }
    else if (this.phase !== 'serve') { const e = step(b, this.S, dt); if (e === 'net') { this.net = true; b.k = 'net'; this.path = trace(b, this.S, this.t); this.emit('net', b.p[0]); } else if (e === 'bounce') this.landed(); if (this.phase === 'rally' && (hyp(b.p[0], b.p[2]) > 40 || b.p[1] < -1)) this.srv ? this.fault() : this.award(this.in ? this.last : 1 - this.last, this.in ? 'win' : 'out'); }
    if (this.phase === 'rally') for (const p of this.P) {
      if (p.sw) { if (!p.sw.done && p.sw.k !== 'serve' && this.t >= p.sw.at) { p.sw.done = 1; if (this.last !== p.side) { this.contact(p); this.in = false; this.net = false; } } } else if (p.ch && this.last === 1 - p.side) { const m = this.meet(p); if (m && m[1] < REACH && m[0][0] - this.t <= LEAD) this.swing(p, m[0], m[1]); }
    } for (const p of this.P) if (p.sw && this.t > p.sw.end) p.sw = null;
    if (this.phase === 'fault' && this.wait > 1.3) { this.net = this.in = false; this.ready(true); } else if (this.phase === 'over' && this.wait > (this.result === 'game' ? 3 : 2.1)) { this.net = this.in = false; this.ready(); this.emit('next'); }
  }
}
