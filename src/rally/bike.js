// ฟิสิกส์มอเตอร์ไซค์วิบาก คนขับจำลอง และการจับเวลา · ไม่แตะจอ เทสต์ใน node ได้
import { clamp, lerp, damp, wrapAngle } from '../engine/math.js';
import { DS, HALF } from './track.js';
export const VMAX = 33, GEARS = [0, 6, 10.5, 15.5, 21, 27], LEVEL = [{ n: 'ง่าย', d: 'รถช่วยประคองทาง เบรกหน้าในโค้งไม่ล้ม', help: 0.55, wash: 1e9, pace: 15 }, { n: 'กลาง', d: 'ช่วยประคองนิดหน่อย กำเบรกหน้าแรงในโค้งแล้วล้มได้', help: 0.2, wash: 0.75, pace: 18 }, { n: 'ยาก', d: 'ไม่มีตัวช่วย เบรกหน้าในโค้งต้องแผ่ว', help: 0, wash: 0.4, pace: 21 }];
const G = 9.8, GRIP = 10.5, FALL = 1.7;
/** w = { height(x,z), wet(x,z), hit(p, r) → {d, n} | null } */
export class Bike {
  constructor(T, w, lv = 1) { Object.assign(this, { T, w, lv, ev: [], falls: 0, top: 0 }); this.place(T.i0); }
  ground(x, z, i = this.i, lat = this.lat) { return this.T.onBridge(i, lat) ? Math.max(this.T.by, this.w.height(x, z)) : this.w.height(x, z); }
  place(i) { const T = this.T, p = T.spot(i); Object.assign(this, { i, s: i * DS, lat: 0, p, yaw: T.yaw[i], vel: [0, 0], v: 0, slip: 0, st: 0, lean: 0, pitch: 0, vy: 0, air: 0, dip: 0, dv: 0, down: 0, risk: 0, off: 0, gear: 1, rpm: 0.2, wet: 0, road: true, w1: 0, side: 1 }); p[1] = this.ground(p[0], p[2]); return this; }
  fall(why) { if (this.down > 0) return; this.down = FALL; this.falls++; this.side = Math.sign(this.lean) || 1; this.ev.push(['fall', why]); }
  /** u = { x: เลี้ยว -1…1, gas, f: เบรกหน้า, r: เบรกหลัง } */
  step(dt, u) {
    const T = this.T, p = this.p, L = LEVEL[this.lv]; this.dv += (-this.dip * 190 - this.dv * 15) * dt; this.dip = clamp(this.dip + this.dv * dt, -0.14, 0.14);
    if (this.down > 0) { this.down -= dt; const k = Math.exp(-2.6 * dt); this.vel[0] *= k; this.vel[1] *= k; this.v *= k; p[0] += this.vel[0] * dt * 0.5; p[2] += this.vel[1] * dt * 0.5; p[1] = Math.max(p[1] - 6 * dt, this.ground(p[0], p[2])); this.rpm = damp(this.rpm, 0.1, 3, dt); if (this.down <= 0) this.place(clamp(this.i, T.i0, T.i1 - 2)); return; }
    const q = T.near(p[0], p[2], this.i); this.i = q.i; this.s = q.s; this.lat = q.lat; const far = Math.abs(q.lat), road = (this.road = far < HALF + 0.6), fly = this.air > 0.06; this.wet = fly ? 0 : this.w.wet(p[0], p[2]); const grip = road ? 0.88 - 0.24 * this.wet : 0.6;
    const x = clamp(u.x + L.help * this.guide() * (1 - Math.abs(u.x) * 0.6), -1, 1), rate = lerp(7, 3.4, clamp(this.v / VMAX)) * dt; this.st += clamp(x - this.st, -rate, rate);
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); let v = -this.vel[0] * sn - this.vel[1] * cs, l = this.vel[0] * cs - this.vel[1] * sn; const slope = (this.ground(p[0] - sn, p[2] - cs) - this.ground(p[0] + sn, p[2] + cs)) / 2; this.slope = slope;
    const skid = u.r > 0.3 && v > 5 && !fly; let w = this.st * Math.min(v / 2.4, GRIP * grip / Math.max(v, 4), 2) * (skid ? 1.5 : 1) * (fly ? 0.25 : 1); this.w1 = w;
    if (!fly) { v += (u.gas * 9.2 * (1 - (v / VMAX) ** 2) * (0.55 + 0.45 * grip) - G * slope * 0.75) * dt; const drag = (road ? 0.45 : 1.5 + v * 0.12) + v * v * 0.0011 + this.wet * v * 0.09 + u.f * 8.6 * grip + u.r * 4.4 * grip + (u.gas < 0.05 ? 1.1 : 0); v = v > 0 ? Math.max(0, v - drag * dt) : Math.min(0, v + drag * dt); l *= Math.exp(-(skid ? 1.5 : 6.5) * grip * dt); }
    this.vel = [-sn * v + cs * l, -cs * v - sn * l]; this.yaw = wrapAngle(this.yaw - w * dt); this.v = v; this.slip = l; this.top = Math.max(this.top, v); p[0] += this.vel[0] * dt; p[2] += this.vel[1] * dt;
    this.lean = damp(this.lean, Math.atan(clamp(w * v / G, -1.35, 1.35)), 8, dt);
    // พื้นและการลอย
    const g = this.ground(p[0], p[2]), climb = v * slope; if (this.air > 0 || g < p[1] + this.vy * dt - G * 1.25 * dt * dt - 0.035) { this.vy -= G * 1.25 * dt; p[1] += this.vy * dt; this.air += dt; if (p[1] <= g) { const hit = climb - this.vy; p[1] = g; if (this.air > 0.12) { this.dv -= clamp(hit * 0.32, 0, 2.6); this.ev.push(['land', hit, this.air]); if (hit > 11.5 && this.lv) this.fall('ลงพื้นแรงเกิน'); } this.air = 0; this.vy = climb; } } else { this.vy = climb; this.dv += (g - p[1] - climb * dt) * 6; p[1] = g; this.air = 0; }
    this.pitch = damp(this.pitch, fly ? clamp(this.vy * 0.035, -0.35, 0.3) : Math.atan(slope), fly ? 3 : 9, dt);
    // กำเบรกหน้าแรงตอนเอียง ล้อหน้าพับ
    this.risk = Math.max(0, this.risk + (u.f > 0.65 && Math.abs(this.lean) > 0.42 && v > 7 && !fly ? dt * (1.3 - grip) * 2.2 : -dt * 1.5)); if (this.risk > L.wash) this.fall('ล้อหน้าพับ เบรกหน้าแรงไปตอนเอียง');
    const c = this.w.hit([p[0], p[1] + 0.75, p[2]], 0.42); if (c) { const [nx, , nz] = c.n, m = Math.hypot(nx, nz); if (m > 0.4) { const a = nx / m, b = nz / m, into = -(this.vel[0] * a + this.vel[1] * b); p[0] += a * c.d; p[2] += b * c.d; if (into > 6.5) { this.vel = [this.vel[0] + a * into * 1.25, this.vel[1] + b * into * 1.25]; this.fall('ชน'); } else if (into > 0) { this.vel = [this.vel[0] + a * into * 1.1, this.vel[1] + b * into * 1.1]; if (into > 1.5) this.ev.push(['bump', into]); } } }
    if (p[1] < -0.35) this.fall('ตกน้ำ'); this.off = far > 13 ? this.off + dt : 0; if (this.off > 3 || far > 34) { this.ev.push(['back']); this.place(clamp(this.i, T.i0, T.i1 - 2)); return; }
    // เกียร์อัตโนมัติ
    let gr = this.gear; if (gr < 6 && v > GEARS[gr] * 1.06) gr++; else if (gr > 1 && v < GEARS[gr - 1] * 0.86) gr--; if (gr !== this.gear) { this.ev.push(['gear', gr > this.gear]); this.gear = gr; } const a = GEARS[gr - 1] * 0.8, b = gr < 6 ? GEARS[gr] * 1.08 : VMAX; this.rpm = damp(this.rpm, clamp(0.24 + 0.7 * (v - a) / (b - a) + (fly || skid ? 0.12 : 0) * u.gas, 0.16, 1), 14, dt);
  }
  /** ทิศเลี้ยวที่พากลับกลางทาง */
  guide(look = 6 + this.v * 0.55, off = 0) { const T = this.T, j = clamp(Math.round((this.s + look) / DS), 0, T.n - 1), a = T.spot(j, off), e = wrapAngle(Math.atan2(-(a[0] - this.p[0]), -(a[2] - this.p[2])) - this.yaw); return clamp(-e * 2 * this.v / Math.max(3, look) / Math.max(0.25, Math.min(this.v / 2.4, GRIP * 0.8 / Math.max(this.v, 4), 2)), -1, 1); }
}
/** คนขับจำลอง: มองโค้งข้างหน้า เบรกก่อน แล้วค่อยเปิดคันเร่ง · skill 0–1 */
export function ride(B, skill = 0.8) {
  const T = B.T, v = B.v, lim = lerp(0.42, 0.8, skill) * GRIP; let want = VMAX * lerp(0.6, 1, skill); for (let j = 0; j < 45; j++) { const i = B.i + j; if (i >= T.n) break; const c = Math.sqrt(lim / Math.max(1e-3, Math.abs(T.k[i]))); want = Math.min(want, Math.sqrt(c * c + 2 * lerp(2.2, 4.6, skill) * Math.max(0, j * DS - v * 0.25))); }
  const d = want - v, bent = Math.abs(B.lean) > 0.34; return { x: B.guide(), gas: d > 0 ? clamp(d * 0.6, 0.12, 1) : 0, f: d < -0.8 ? clamp(-d * 0.22, 0, bent ? 0.45 : 1) : 0, r: d < -2.5 ? 0.25 : 0 };
}
/** การแข่งหนึ่งรอบ: นับถอยหลัง จับเวลา จุดเช็กสามจุด เส้นชัย */
export class Stage {
  constructor(B, best = null) { const T = B.T; Object.assign(this, { B, best, t: 0, wait: 3.2, done: false, splits: [], ev: [], gates: [1, 2, 3].map((k) => Math.round(lerp(T.i0, T.i1, k / 4))).concat(T.i1) }); this.target = (T.i1 - T.i0) * DS / LEVEL[B.lv].pace; }
  get part() { const T = this.B.T; return clamp((this.B.s / DS - T.i0) / (T.i1 - T.i0)); }
  step(dt, u) {
    this.ev.length = 0; const B = this.B; B.ev.length = 0; if (this.wait > 0) { const a = Math.ceil(this.wait); this.wait -= dt; if (this.wait <= 0) this.ev.push(['go']); else if (Math.ceil(this.wait) !== a) this.ev.push(['count', Math.ceil(this.wait)]); B.rpm = damp(B.rpm, 0.2 + 0.6 * u.gas, 8, dt); return; }
    if (this.done) u = { x: B.guide(), gas: 0, f: 0.5, r: 0 }; else this.t += dt; B.step(dt, u); while (!this.done && B.i >= this.gates[this.splits.length]) { const k = this.splits.length, d = this.best?.splits?.[k] ? this.t - this.best.splits[k] : null; this.splits.push(this.t); if (this.splits.length === 4) { this.done = true; this.ev.push(['finish', d]); } else this.ev.push(['split', k + 1, d]); }
  }
}
