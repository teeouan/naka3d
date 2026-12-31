// ศึกพันนาย: กองทัพเดินเป็นกอง ล้อม ยิงธนู แตกทัพ · พลังสี่แบบของนาคี · กติกาล้วน ไม่แตะจอ ทดสอบใน node ได้
// แนวคิดพลัง (ยกทั้งแถวแบบไม่พร้อมกัน อาวุธพุ่งตรงไม่ไล่ตาม ท่าบินก่อนปีก ร่างยักษ์ทำตามช้ากว่า) ได้จากคลิป BLOOD KING ของ Harukjan · โค้ดและงานภาพทำขึ้นเอง
import { clamp, rng, wrapAngle } from '../engine/math.js';
const H = 1 / 60, G = 22; export const RAD = 92, CELL = 2, GN = 100;
export const ST = { MARCH: 0, FIGHT: 1, LIFT: 2, FALL: 3, DODGE: 4, DEAD: 5, ROUT: 6, GONE: 7, STUN: 8 };
export const HP = 120, EN = 100, SPEARS = 240, LIFT = 60;
/** พลัง: ใช้พลังเท่าไร พักกี่วินาที */
export const POW = {
  lift: { name: 'ยกทัพ', en: 12, drain: 11, cd: 1.6 }, spear: { name: 'หอกน้ำ', en: 14, drain: 9, cd: 1.4 }, wing: { name: 'ปีก', en: 8, drain: 2.2, cd: 0.8 }, giant: { name: 'ร่างยักษ์', en: 65, drain: 0, cd: 16 },
};
export class Legion {
  constructor({ height, n = 1000, seed = 1, on, start = [0, 0] }) {
    Object.assign(this, { height, on: on || (() => { }), r: rng(seed), n, t: 0, acc: 0, over: null, kills: 0, left: n, spears: [], arrows: [], tok: 0 }); const F = () => new Float32Array(n);
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'tm', 'dl', 'ph', 'hp', 'sx', 'sz', 'tl', 'top', 'sp']) this[k] = F(); this.st = new Uint8Array(n); this.kind = new Uint8Array(n); this.unit = new Uint16Array(n); this.hit = new Uint8Array(n); this.cnt = new Uint8Array(n).fill(1); this.head = new Int32Array(GN * GN); this.next = new Int32Array(n);
    this.P = { p: [start[0], height(start[0], start[1]), start[1]], v: [0, 0, 0], yaw: Math.PI, aim: Math.PI, hp: HP, en: EN, cd: {}, fly: 0, wing: 0, ground: true, act: null, combo: 0, last: -9, inv: 0, hurt: 0, giant: 0, sp: 0 };
    this.U = []; const W = 8, D = 5, per = W * D, N = Math.ceil(n / per); let i = 0;
    for (let u = 0; u < N; u++) {
      // กองเรียงเป็นวงโค้งด้านหน้า แถวหลังเป็นพลธนู
      const row = Math.floor(u / 9), col = u % 9, inRow = Math.min(9, N - row * 9), a = Math.PI + (col - (inRow - 1) / 2) * 0.24, d = 34 + row * 11, x = start[0] + Math.sin(a) * d, z = start[1] + Math.cos(a) * d, kind = row % 3 === 2 ? 2 : (u * 7) % 5 === 0 ? 1 : 0;
      const U = { x, z, yaw: a + Math.PI, n: 0, all: 0, wait: (row * 3 + (col * 2) % 3) * 13 + this.r() * 3, kind, go: false, rout: false, vol: 3 + this.r() * 4 }; this.U.push(U);
      for (let k = 0; k < per && i < n; k++, i++) { this.unit[i] = u; this.kind[i] = kind; this.sx[i] = (k % W - (W - 1) / 2) * 1.15 + (this.r() - 0.5) * 0.16; this.sz[i] = (Math.floor(k / W) - (D - 1) / 2) * 1.3 + (this.r() - 0.5) * 0.16; const [px, pz] = this.slot(U, i); this.x[i] = px; this.z[i] = pz; this.y[i] = height(px, pz); this.yaw[i] = U.yaw; this.hp[i] = kind === 1 ? 5 : 2; this.ph[i] = this.r(); this.sp[i] = 0; U.n++; U.all++; }
    }
    this.grid();
  }
  slot(U, i) { const s = Math.sin(U.yaw), c = Math.cos(U.yaw), a = this.sx[i], b = -this.sz[i]; return [U.x + c * a + s * b, U.z - s * a + c * b]; }
  cell(x, z) { return clamp(Math.floor(x / CELL) + GN / 2, 0, GN - 1) + clamp(Math.floor(z / CELL) + GN / 2, 0, GN - 1) * GN; }
  grid() { this.head.fill(-1); for (let i = 0; i < this.n; i++) if (this.st[i] < 5 || this.st[i] === 6 || this.st[i] === 8) { const c = this.cell(this.x[i], this.z[i]); this.next[i] = this.head[c]; this.head[c] = i; } }
  /** ทุกคนที่ยังสู้ได้ในวง r */
  near(x, z, r, f) { const a = clamp(Math.floor((x - r) / CELL) + GN / 2, 0, GN - 1), b = clamp(Math.floor((x + r) / CELL) + GN / 2, 0, GN - 1), c = clamp(Math.floor((z - r) / CELL) + GN / 2, 0, GN - 1), d = clamp(Math.floor((z + r) / CELL) + GN / 2, 0, GN - 1); for (let k = c; k <= d; k++) for (let q = a; q <= b; q++) for (let i = this.head[q + k * GN]; i >= 0; i = this.next[i]) { const dx = this.x[i] - x, dz = this.z[i] - z; if (dx * dx + dz * dz <= r * r && this.st[i] !== ST.DEAD && this.st[i] !== ST.GONE) f(i, dx, dz); } }
  alive(i) { const s = this.st[i]; return s !== ST.DEAD && s !== ST.GONE; }
  update(dt, inp = {}) { this.acc = Math.min(this.acc + dt, 0.1); let first = true; while (this.acc >= H - 1e-9) { this.acc -= H; this.step(inp, first); first = false; } return !first; }
  step(inp, first) {
    this.t += H; this.player(this.over ? {} : inp, first); this.units(); this.men(); this.grid(); this.shots(); if (this.over) return;
    if (this.P.hp <= 0) { this.P.hp = 0; this.drop(); this.over = 'lose'; this.on('lose', {}); } else if (this.left <= 0) { this.drop(); this.over = 'win'; this.on('win', {}); }
  }
  // ---------- ความเสียหาย ----------
  /** โดนแรง · v = ความเร็วที่กระเด็น */
  wound(i, n, vx = 0, vy = 0, vz = 0) {
    if (!this.alive(i)) return false; this.hp[i] -= n; this.hit[i] = 1; const dead = this.hp[i] <= 0, was = this.st[i];
    if (vy > 0.5) { this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz; this.st[i] = ST.FALL; this.tm[i] = 0; this.tl[i] = this.tl[i] || (this.ph[i] - 0.5) * 2; } else if (dead) this.die(i); else if (was === ST.MARCH || was === ST.FIGHT) { this.st[i] = ST.STUN; this.tm[i] = 0.45; } return dead;
  }
  /** หักออกจากยอดที่เหลือ คนละครั้งเดียว */
  off(i) { if (this.cnt[i]) { this.cnt[i] = 0; this.left--; } }
  die(i) { if (!this.alive(i)) return; this.st[i] = ST.DEAD; this.tm[i] = 0; const U = this.U[this.unit[i]]; U.n--; this.kills++; this.off(i); this.P.en = Math.min(EN, this.P.en + 0.12); if (!U.rout && U.n > 0 && U.n < U.all * 0.3) this.rout(U); }
  /** เหลือไม่ถึงสามในสิบ: ทิ้งอาวุธหนี นับว่ากองนี้แพ้แล้ว */
  rout(U) { const u = this.U.indexOf(U); U.rout = true; for (let i = 0; i < this.n; i++) if (this.unit[i] === u && this.alive(i)) { if (this.st[i] === ST.LIFT || this.st[i] === ST.FALL) this.hp[i] = 0; /* ลอยอยู่: ตกถึงพื้นแล้วค่อยนับ */ else { this.off(i); this.st[i] = ST.ROUT; } } this.on('rout', { p: [U.x, 0, U.z] }); }
  blast(x, z, r, n, up = 6, push = 6) { let k = 0; this.near(x, z, r, (i, dx, dz) => { const l = Math.hypot(dx, dz) || 1, f = 1 - l / r * 0.6; if (this.y[i] - this.height(this.x[i], this.z[i]) > 3) return; k++; this.wound(i, n, dx / l * push * f, up * f * (0.8 + 0.4 * this.ph[i]), dz / l * push * f); }); return k; }
  harm(n, x, z) { const P = this.P; if (P.inv > 0 || this.over) return; P.hp -= P.giant > 0 ? n * 0.4 : n; P.hurt = 0.3; this.on('hurt', { n, x, z }); }
  // ---------- ผู้เล่น ----------
  can(k) { const P = this.P; return !this.over && !P.act && !(P.cd[k] > 0) && P.en >= POW[k].en; }
  /** จุดที่เล็งบนพื้นข้างหน้า d เมตร */
  spot(d) { const P = this.P, x = P.p[0] + Math.sin(P.aim) * d, z = P.p[2] + Math.cos(P.aim) * d; return [x, this.height(x, z), z]; }
  drop() { for (let i = 0; i < this.n; i++) if (this.st[i] === ST.LIFT) { this.st[i] = ST.FALL; this.vy[i] = -2; } this.P.act = null; }
  begin(k, o) { const P = this.P; P.en -= POW[k].en; P.act = { k, t: 0, ...o }; this.on(k, P.act); }
  player(I, first) {
    const P = this.P, hit = first ? I.hit || {} : {}, a = P.act; for (const k in P.cd) P.cd[k] = Math.max(0, P.cd[k] - H); P.inv = Math.max(0, P.inv - H); P.hurt = Math.max(0, P.hurt - H); P.giant = Math.max(0, P.giant - H); if (I.aim != null) P.aim = I.aim; if (!a || a.k === 'atk') P.en = Math.min(EN, P.en + (P.fly ? 1.5 : 6) * H); if (P.wasG && !P.giant) this.on('unmake', {}); P.wasG = P.giant > 0;
    if (P.wing > 0 && !P.fly) P.wing = Math.max(0, P.wing - H * 3); if (P.fly) { P.fly += H; P.wing = clamp((P.fly - 0.42) / 0.45); P.en -= POW.wing.drain * H; if (P.en <= 0) { P.en = 0; this.land(); } }
    if (hit.wing && !this.over) { if (P.fly) this.land(); else if (this.can('wing')) { P.en -= POW.wing.en; P.fly = H; P.ground = false; P.v[1] = 2; P.cd.wing = POW.wing.cd; this.on('takeoff', {}); } else this.on('no', { k: 'wing' }); }
    if (hit.giant) { if (this.can('giant') && !P.giant) { P.en -= POW.giant.en; P.giant = 14; P.cd.giant = POW.giant.cd; P.act = { k: 'call', t: 0 }; this.on('giant', {}); } else this.on('no', { k: 'giant' }); }
    if (hit.lift) { if (this.can('lift')) this.begin('lift', { got: 0, next: 0 }); else if (!a) this.on('no', { k: 'lift' }); }
    if (hit.spear) { if (this.can('spear')) this.begin('spear', { got: 0 }); else if (!a) this.on('no', { k: 'spear' }); }
    if ((hit.atk || I.atk) && !P.act && !this.over) { P.combo = this.t - P.last < 0.9 ? (P.combo + 1) % 3 : 0; P.act = { k: 'atk', t: 0, n: P.combo, dur: P.giant ? 0.72 : 0.46 }; P.yaw = P.aim; }
    if (P.act) this.act(P.act, I);
    // เดินและบิน
    let x = I.x || 0, z = I.z || 0; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } const slow = P.act ? (P.act.k === 'atk' ? 0.35 : P.act.k === 'call' ? 0 : 0.45) : 1, run = P.fly > 0.42 ? 15 : P.fly ? 2 : I.sprint ? 8.4 : 6.2, k = 1 - Math.exp(-(P.fly ? 3.2 : 12) * H); P.v[0] += (x * run * slow - P.v[0]) * k; P.v[2] += (z * run * slow - P.v[2]) * k; P.sp = Math.hypot(P.v[0], P.v[2]);
    const g = this.height(P.p[0], P.p[2]); if (P.fly) { const want = g + (P.fly < 0.42 ? 0.5 : 9 + (I.up ? 6 : 0) - (I.down ? 5.5 : 0)); P.v[1] += (clamp((want - P.p[1]) * 2.4, -12, 12) - P.v[1]) * (1 - Math.exp(-4 * H)); } else { P.v[1] -= G * H; if (hit.jump && P.ground && !P.act) { P.v[1] = 8.4; P.ground = false; this.on('jump', {}); } }
    for (let i = 0; i < 3; i++) P.p[i] += P.v[i] * H; const R = Math.hypot(P.p[0], P.p[2]); if (R > RAD - 6) { P.p[0] *= (RAD - 6) / R; P.p[2] *= (RAD - 6) / R; } const h = this.height(P.p[0], P.p[2]); if (!P.fly && P.p[1] <= h) { if (!P.ground && P.dive) { P.dive = false; const n = this.blast(P.p[0], P.p[2], 6.5, 3, 8, 8); this.on('slam', { p: [P.p[0], h, P.p[2]], r: 6.5, n }); } P.p[1] = h; P.v[1] = 0; P.ground = true; } else if (!P.fly) P.ground = false;
    const w = P.act ? P.aim : l > 0.1 ? Math.atan2(x, z) : P.yaw, dy = wrapAngle(w - P.yaw); P.turn = dy; P.yaw += dy * (1 - Math.exp(-(P.fly ? 6 : 14) * H));
  }
  land() { const P = this.P; P.fly = 0; P.cd.wing = POW.wing.cd; P.v[1] = Math.min(P.v[1], -16); P.dive = P.p[1] - this.height(P.p[0], P.p[2]) > 3; this.on('land', {}); }
  act(a, I) {
    const P = this.P; a.t += H;
    if (a.k === 'atk') {
      const at = a.dur * 0.42; if (!a.fired && a.t >= at) { a.fired = true; P.last = this.t; const F = [Math.sin(P.aim), Math.cos(P.aim)]; if (P.giant) { a.big = a.t + 0.3; } const R = 4.1, y0 = P.p[1]; let n = 0; this.near(P.p[0], P.p[2], R, (i, dx, dz) => { const l = Math.hypot(dx, dz) || 1; if ((dx * F[0] + dz * F[1]) / l < (a.n === 2 ? -0.3 : 0.15) || Math.abs(this.y[i] - y0) > 2.4) return; n++; this.wound(i, a.n === 2 ? 3 : 2, dx / l * 6, a.n === 2 ? 6 : 3.4, dz / l * 6); }); this.on('swing', { n, k: a.n }); if (P.fly) { const p = this.spot(9), m = this.blast(p[0], p[2], 2.6, 2, 5, 4); this.on('splash', { p, r: 2.6, n: m }); } }
      if (a.big && a.t >= a.big) { a.big = 0; const p = this.spot(15 + a.n * 3), n = this.blast(p[0], p[2], 7, 4, 10, 9); this.on('stomp', { p, r: 7, n }); } if (a.t >= a.dur && !a.big) { P.last = this.t; P.act = null; }
    } else if (a.k === 'call') { if (a.t > 1.1) P.act = null; }
    else if (a.k === 'lift') {
      // จับทีละระลอกรอบจุดเล็ง แต่ละคนหน่วงไม่เท่ากัน
      P.en -= POW.lift.drain * H; if (a.t >= a.next && a.got < LIFT) { a.next = a.t + 0.12; const p = this.spot(13), R = Math.min(12, 4 + a.t * 7); this.near(p[0], p[2], R, (i) => { if (a.got >= LIFT || this.st[i] === ST.LIFT || this.st[i] === ST.FALL) return; a.got++; this.st[i] = ST.LIFT; this.tm[i] = 0; this.dl[i] = this.r() * 0.55; this.top[i] = 2.6 + this.r() * 3.6; this.tl[i] = (this.r() < 0.5 ? -1 : 1) * (0.25 + this.r() * 0.7); }); }
      if ((!I.lift && a.t > 0.5) || P.en <= 0 || a.t > 5) { let n = 0; for (let i = 0; i < this.n; i++) if (this.st[i] === ST.LIFT) { n++; this.st[i] = ST.FALL; this.hp[i] -= 4; this.vx[i] = (this.r() - 0.5) * 3; this.vz[i] = (this.r() - 0.5) * 3; this.vy[i] = -15 - this.r() * 8; this.tm[i] = 0; } P.en = Math.max(0, P.en); P.cd.lift = POW.lift.cd; P.act = { k: 'call', t: 0.75 }; this.on('crush', { n, p: this.spot(13) }); }
    } else if (a.k === 'spear') {
      P.en -= POW.spear.drain * H; a.got = Math.min(SPEARS, a.got + SPEARS / 1.7 * H); if ((!I.spear && a.t > 0.3) || P.en <= 0 || a.t > 4) { P.en = Math.max(0, P.en); this.volley(Math.floor(a.got)); P.cd.spear = POW.spear.cd; P.act = { k: 'call', t: 0.7 }; }
    }
  }
  /** ตำแหน่งหอกเล่มที่ i ตอนลอยรอ เรียงเป็นพัดเหนือหลัง */
  rack(i) { const P = this.P, row = i % 6, q = Math.floor(i / 6) / (SPEARS / 6 - 1) - 0.5, a = q * 2.9, R = 2.3 + row * 0.62, s = Math.sin(P.aim), c = Math.cos(P.aim), x = Math.sin(a) * R * 1.35, y = P.p[1] + 1.1 + Math.cos(a) * R, b = -0.9 - row * 0.32; return [P.p[0] + c * x + s * b, y, P.p[2] - s * x + c * b]; }
  volley(n) {
    const P = this.P, y0 = this.height(P.p[0], P.p[2]); for (let i = 0; i < n; i++) { const p = this.rack(i), q = Math.floor(i / 6) / (SPEARS / 6 - 1) - 0.5, a = P.aim + q * 1.05 + (this.r() - 0.5) * 0.07, d = 9 + (i % 6) * 5.2 + this.r() * 6, x = P.p[0] + Math.sin(a) * d, z = P.p[2] + Math.cos(a) * d, y = this.height(x, z) + 0.3, v = [x - p[0], y - p[1], z - p[2]], l = Math.hypot(...v); this.spears.push({ p, d: v.map((k) => k / l), t: -(i % 6) * 0.07 - this.r() * 0.1, L: l, go: 0, life: 0, on: false }); }
    // คนที่เห็นหอกจากไกล ๆ บางคนกระโดดหลบทัน · หอกไม่เลี้ยวตาม
    this.near(P.p[0], P.p[2], 42, (i, dx, dz) => { const l = Math.hypot(dx, dz); if (l > 13 && (dx * Math.sin(P.aim) + dz * Math.cos(P.aim)) / l > 0.7 && (this.st[i] === ST.MARCH || this.st[i] === ST.FIGHT) && this.r() < 0.3) { this.st[i] = ST.DODGE; this.tm[i] = 0; this.dl[i] = 0.1 + this.r() * 0.25; const s = this.r() < 0.5 ? -1 : 1; this.vx[i] = dz / l * 5.5 * s; this.vz[i] = -dx / l * 5.5 * s; } }); this.on('volley', { n, y: y0 });
  }
  shots() {
    for (const s of this.spears) { s.t += H; if (s.t < 0) { continue; } if (s.on) { s.life += H; continue; } const v = 62 * H; s.go += v; for (let i = 0; i < 3; i++) s.p[i] += s.d[i] * v; const y = this.height(s.p[0], s.p[2]); if (s.p[1] < y + 2.3) this.near(s.p[0], s.p[2], 0.85, (i) => { if (this.st[i] === ST.DODGE && this.tm[i] > this.dl[i]) return; if (Math.abs(this.y[i] + 0.9 - s.p[1]) < 1.5) this.wound(i, 2, s.d[0] * 5, 3.2, s.d[2] * 5); }); if (s.p[1] <= y + 0.1 || s.go > s.L + 3) { s.on = true; s.life = 0; s.p[1] = Math.max(s.p[1], y); this.on('stuck', s); } }
    if (this.spears.length) this.spears = this.spears.filter((s) => s.life < 1.6);
    const P = this.P; for (const a of this.arrows) { a.t += H; a.v[1] -= 9 * H; for (let i = 0; i < 3; i++) a.p[i] += a.v[i] * H; const dx = a.p[0] - P.p[0], dy = a.p[1] - P.p[1] - 0.9, dz = a.p[2] - P.p[2]; if (dx * dx + dz * dz < 0.5 && Math.abs(dy) < 1.1) { a.t = 9; this.harm(2, a.p[0] - a.v[0], a.p[2] - a.v[2]); } else if (a.p[1] < this.height(a.p[0], a.p[2])) a.t = 9; } if (this.arrows.length) this.arrows = this.arrows.filter((a) => a.t < 4);
  }
  // ---------- กองทัพ ----------
  units() {
    const P = this.P.p; let act = 0; for (const U of this.U) if (U.wait <= 0 && !U.rout) act += U.n; const rush = act < 50 ? 4 : 1;
    for (const U of this.U) {
      if (!U.n || U.rout) continue; if (U.wait > 0) { U.wait -= H * rush; continue; } const dx = P[0] - U.x, dz = P[2] - U.z, d = Math.hypot(dx, dz) || 1, stop = U.kind === 2 ? 26 : 5; U.yaw += wrapAngle(Math.atan2(dx, dz) - U.yaw) * (1 - Math.exp(-1.4 * H)); U.go = d > stop; if (U.go) { const v = (U.kind === 2 ? 2 : 2.5) * H; U.x += Math.sin(U.yaw) * v; U.z += Math.cos(U.yaw) * v; }
      if (U.kind === 2 && d < 44 && (U.vol -= H) <= 0 && !this.over) { U.vol = 5.5 + this.r() * 3; U.aim = 0.7; this.on('draw', { p: [U.x, 0, U.z] }); } if (U.aim > 0 && (U.aim -= H) <= 0) this.loose(U);
    }
  }
  /** ห่าธนู: ยิงไปที่ที่ผู้เล่นยืนอยู่ตอนปล่อย ขยับแล้วหลบได้ */
  loose(U) { const u = this.U.indexOf(U), P = this.P.p; let n = 0; for (let i = 0; i < this.n && n < 14; i++) if (this.unit[i] === u && this.st[i] === ST.MARCH) { n++; const x = P[0] + (this.r() - 0.5) * 5, z = P[2] + (this.r() - 0.5) * 5, dx = x - this.x[i], dz = z - this.z[i], d = Math.hypot(dx, dz), t = d / 30; this.arrows.push({ p: [this.x[i], this.y[i] + 1.4, this.z[i]], v: [dx / t, (P[1] + 0.8 - this.y[i] - 1.4) / t + 4.5 * t, dz / t], t: 0 }); } if (n) this.on('loose', { n, p: [U.x, 0, U.z] }); }
  men() {
    const { x, y, z, vx, vy, vz, st, tm, sp, yaw } = this, P = this.P, air = P.p[1] - this.height(P.p[0], P.p[2]) > 2.6, odd = Math.round(this.t * 60) & 1; let tok = 0;
    for (let i = 0; i < this.n; i++) {
      const s = st[i]; if (s === ST.GONE) continue; tm[i] += H; if (s === ST.DEAD) { if (tm[i] > 5.2) st[i] = ST.GONE; continue; } const g = this.height(x[i], z[i]);
      if (s === ST.LIFT) { const k = clamp((tm[i] - this.dl[i]) / 0.9), e = k * k * (3 - 2 * k), w = g + this.top[i] * e + Math.sin(this.t * 2.2 + this.ph[i] * 9) * 0.18 * e; y[i] += (w - y[i]) * 0.2; continue; }
      if (s === ST.FALL) { vy[i] -= G * H; x[i] += vx[i] * H; y[i] += vy[i] * H; z[i] += vz[i] * H; const h = this.height(x[i], z[i]); if (y[i] <= h) { y[i] = h; const hard = vy[i] < -13; if (hard) { this.on('thud', { p: [x[i], h, z[i]] }); this.near(x[i], z[i], 1.1, (k) => { if (k !== i && st[k] < 2) this.wound(k, 1, 0, 3, 0); }); } if (this.hp[i] <= 0 || vy[i] < -19) this.die(i); else { st[i] = this.U[this.unit[i]].rout ? ST.ROUT : ST.STUN; tm[i] = -0.6; } this.tl[i] = 0; } continue; }
      let tx = 0, tz = 0, v = 0, look = null; const U = this.U[this.unit[i]], dx = P.p[0] - x[i], dz = P.p[2] - z[i], d = Math.hypot(dx, dz) || 1;
      if (s === ST.STUN) { if (tm[i] > 0.45) { st[i] = ST.MARCH; tm[i] = 0; } }
      else if (s === ST.DODGE) { if (tm[i] > this.dl[i]) { x[i] += vx[i] * H; z[i] += vz[i] * H; } if (tm[i] > this.dl[i] + 0.4) { st[i] = ST.MARCH; tm[i] = 0; } y[i] = this.height(x[i], z[i]); continue; }
      else if (s === ST.ROUT) { tx = -dx / d; tz = -dz / d; v = 5.4; if (Math.hypot(x[i], z[i]) > RAD) { st[i] = ST.GONE; U.n--; continue; } }
      else if (U.kind !== 2 && d < 10 && U.wait <= 0) {
        // ล้อม: แปดคนเข้าประชิด ที่เหลือยืนเป็นวงรอจังหวะ
        st[i] = ST.FIGHT; const mine = tok < 9 && !air; if (mine) tok++; const R = mine ? 1.95 : air ? 5 : 3.6 + this.ph[i] * 3.4; look = Math.atan2(dx, dz); const e = d - R; if (Math.abs(e) > 0.3) { tx = dx / d * Math.sign(e); tz = dz / d * Math.sign(e); v = e > 0 ? 4 : 1.6; } else { tx = dz / d; tz = -dx / d; v = this.ph[i] > 0.5 ? 0.5 : -0.5; }
        if (mine && d < 2.8) { if (this.dl[i] > 0 && this.dl[i] < 90) { this.dl[i] -= H; if (this.dl[i] <= 0) { this.dl[i] = 100 + 1.1 + this.r() * 1.4; if (d < 2.9) this.harm(U.kind === 1 ? 4.5 : 2.8, x[i], z[i]); } } else if ((this.dl[i] -= H) <= 100) { this.dl[i] = 0.42; this.on('stab', { i }); } }
      } else { if (s === ST.FIGHT) st[i] = ST.MARCH; const [a, b] = this.slot(U, i), ex = a - x[i], ez = b - z[i], e = Math.hypot(ex, ez); if (e > 0.12) { tx = ex / e; tz = ez / e; v = Math.min(e > 3 ? 4.6 : 2.7, e * 3); } look = U.yaw; if (e > 1.6) look = Math.atan2(tx, tz); }
      const k = 0.14; vx[i] += (tx * v - vx[i]) * k; vz[i] += (tz * v - vz[i]) * k;
      if ((i & 1) === odd) { const a = clamp(Math.floor(x[i] / CELL) + GN / 2, 0, GN - 1), b = clamp(Math.floor(z[i] / CELL) + GN / 2, 0, GN - 1); for (let q = Math.max(0, b - 1); q <= Math.min(GN - 1, b + 1); q++) for (let w = Math.max(0, a - 1); w <= Math.min(GN - 1, a + 1); w++) for (let o = this.head[w + q * GN]; o >= 0; o = this.next[o]) { if (o === i) continue; const ax = x[i] - x[o], az = z[i] - z[o], l = ax * ax + az * az; if (l < 0.72 && l > 1e-6) { const m = Math.sqrt(l), f = (0.85 - m) * 0.32 / m; x[i] += ax * f; z[i] += az * f; } } if (d < 1.35 && !air) { x[i] -= dx / d * (1.35 - d) * 0.5; z[i] -= dz / d * (1.35 - d) * 0.5; } }
      x[i] += vx[i] * H; z[i] += vz[i] * H; y[i] = this.height(x[i], z[i]); sp[i] = Math.hypot(vx[i], vz[i]); const w = look ?? (sp[i] > 0.4 ? Math.atan2(vx[i], vz[i]) : yaw[i]); yaw[i] += wrapAngle(w - yaw[i]) * 0.14;
    }
  }
  /** บอทเล่นเอง: ใช้กับเทสต์และโหมดดู */
  bot() {
    const P = this.P; let bx = 0, bz = 0, m = 0, best = 1e9, nx = 0, nz = 1, close = 0; for (let i = 0; i < this.n; i++) { if (!this.alive(i) || this.st[i] === ST.ROUT) continue; const dx = this.x[i] - P.p[0], dz = this.z[i] - P.p[2], d = Math.hypot(dx, dz); if (d < 5) close++; if (d < best) { best = d; nx = dx; nz = dz; } if (d < 26) { bx += dx; bz += dz; m++; } }
    const l = Math.hypot(bx, bz), aim = m > 12 && l > 1 ? Math.atan2(bx, bz) : Math.atan2(nx, nz), o = { x: 0, z: 0, aim, hit: {} }, a = P.act; if (a?.k === 'lift') { o.lift = a.t < 1.3; return o; } if (a?.k === 'spear') { o.spear = a.t < 1.7; return o; }
    if (best > (m > 12 ? 11 : 3.4)) { o.x = Math.sin(aim); o.z = Math.cos(aim); o.sprint = true; } else if (close > 14) { o.x = -Math.sin(aim); o.z = -Math.cos(aim); }
    if (!a) { if (P.en > 75 && m > 60 && this.can('giant') && !P.giant) o.hit.giant = 1; else if (m > 25 && this.can('lift') && P.en > 34) { o.hit.lift = 1; o.lift = true; } else if (m > 18 && this.can('spear') && P.en > 34) { o.hit.spear = 1; o.spear = true; } else if (best < 4.2 || (P.giant && m > 8)) o.atk = true; } return o;
  }
}
