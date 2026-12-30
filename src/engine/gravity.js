// ก้อนหินในสนามแรงโน้มถ่วง: ยกลอย โคจร บีบรวม ขว้าง กดลงพื้น · และถังเก็บแรงที่รับมาแล้วปล่อยคืน
// ไม่แตะ WebGL ทดสอบใน node ได้ · ก้าวเวลาคงที่ ผลจึงเท่ากันทุกเฟรมเรต
import { add, sub, mul, mad, len, norm, clamp, qAxis, qMul, qNorm, rng } from './math.js';
const H = 1 / 60, TAU = Math.PI * 2;
export class Masses {
  /** height(x, z) = ความสูงพื้น · onhit(ก้อน, เป้า, ความเร็ว) · onland(ก้อน, ความเร็ว) */
  constructor(height, { g = 18, max = 80, seed = 1, onhit, onland } = {}) { Object.assign(this, { height, g, max, onhit, onland, l: [], f: [], acc: 0, r: rng(seed), id: 0 }); }
  clear() { this.l.length = 0; this.f.length = 0; this.acc = 0; }
  add(o) { if (this.l.length >= this.max) { const i = this.l.findIndex((q) => !q.by); this.l.splice(Math.max(0, i), 1); } const r = this.r, q = { id: this.id++, i: this.id % 6, p: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], q: [0, 0, 0, 1], s: 0.4, by: null, hot: 0, rest: false, a: r() * TAU, b: r() * 2 - 1, ...o }; q.p = [...q.p]; q.v = [...q.v]; this.l.push(q); return q; }
  /** สนามแรง: a = ความเร่งที่เพิ่มในทรงกระบอก [x, y, z] · pull = ดึงเข้ากลาง (ลบ = ผลัก) */
  field(o) { const q = { p: [0, 0, 0], r: 4, a: [0, 0, 0], pull: 0, t: 1, ...o }; this.f.push(q); for (const m of this.l) if (this.reach(q, m.p) > 0) m.rest = false; return q; }
  /** ความแรงของสนามที่จุดนี้ 0–1 ขอบนุ่ม */
  reach(f, p) { const d = Math.hypot(p[0] - f.p[0], p[2] - f.p[2]); return clamp((f.r - d) / (f.r * 0.25)); }
  /** แรงรวมจากทุกสนามที่จุด p ใช้กับตัวละครได้ด้วย */
  pull(p, skip) { let o = [0, 0, 0]; for (const f of this.f) { if (skip && f.by === skip) continue; const k = this.reach(f, p); if (!k) continue; o = mad(o, f.a, k); if (f.pull) { const d = sub(f.p, p), l = len(d); if (l > 0.05) o = mad(o, d, f.pull * k / l); } } return o; }
  /** จับก้อนที่ใกล้ที่สุด n ก้อนให้ลอยตาม at() · R = รัศมีวงโคจร */
  grab(by, from, reach, n, at, R = 2) { const o = this.l.filter((q) => !q.by && !q.hot && len(sub(q.p, from)) < reach).sort((a, b) => len(sub(a.p, from)) - len(sub(b.p, from))).slice(0, n); o.forEach((q, i) => { q.by = by; q.at = at; q.R = R; q.a = i / o.length * TAU; q.b = o.length > 1 ? (i % 3 - 1) * 0.5 : 0; q.rest = false; }); return o; }
  held(by) { return this.l.filter((q) => q.by === by); }
  /** เปลี่ยนรัศมีวงโคจร เล็กลง = บีบรวมเป็นก้อน */
  squeeze(by, R) { for (const q of this.held(by)) q.R = R; }
  drop(by) { for (const q of this.held(by)) { q.by = null; q.at = null; } }
  /** ขว้าง n ก้อนไปที่เป้า เผื่อระยะตกให้ · hot = เวลาที่ยังทำอันตรายได้ */
  hurl(by, to, sp = 24, n = 1e3) { const o = this.held(by).slice(0, n); for (const q of o) { const d = sub(to, q.p), t = len(d) / sp; q.by = null; q.at = null; q.v = add(mul(d, 1 / Math.max(t, 1e-3)), [0, this.g * t / 2, 0]); q.hot = t + 0.35; q.own = by; } return o; }
  /** แรงกระแทกผลักก้อนรอบจุด */
  blast(p, r, sp) { for (const q of this.l) { if (q.by) continue; const d = sub(q.p, p), l = len(d); if (l > r) continue; const k = 1 - l / r, u = l > 0.05 ? mul(d, 1 / l) : [0, 1, 0]; q.v = add(q.v, [u[0] * sp * k, sp * k * 0.75, u[2] * sp * k]); q.w = [0, 0, 0].map(() => (this.r() - 0.5) * 9 * k); q.rest = false; } }
  /** targets = [{ p: กลางตัว, r, id }] */
  update(dt, targets = []) { this.acc = Math.min(this.acc + dt, 0.1); while (this.acc >= H - 1e-9) { this.acc -= H; this.step(targets); } }
  step(targets) {
    for (const f of this.f) f.t -= H; this.f = this.f.filter((f) => f.t > 0);
    for (const q of this.l) {
      if (q.by) {
        q.a += H * 1.5; const c = q.at(), R = q.R, to = [c[0] + Math.cos(q.a) * R, c[1] + q.b * R, c[2] + Math.sin(q.a) * R], k = 7; // สปริงหน่วงพอดี ไม่แกว่งเลย
        q.v = q.v.map((v, i) => v + ((to[i] - q.p[i]) * k * k - 2 * k * v) * H); q.w = [0.6 * q.b, 0.9, 0.4];
      } else { if (q.rest) continue; const a = this.pull(q.p); q.v = [q.v[0] + a[0] * H, q.v[1] + (a[1] - this.g) * H, q.v[2] + a[2] * H]; }
      const was = q.p; q.p = mad(q.p, q.v, H); const wl = len(q.w); if (wl > 0.01) q.q = qNorm(qMul(qAxis(mul(q.w, 1 / wl), wl * H), q.q));
      if (q.hot > 0) { for (const t of targets) { if (t.id === q.own) continue; const d = sub(q.p, was), L = len(d) || 1, u = clamp(((t.p[0] - was[0]) * d[0] + (t.p[1] - was[1]) * d[1] + (t.p[2] - was[2]) * d[2]) / L / L), n = mad(was, d, u); if (len(sub(n, t.p)) < t.r + q.s * 0.5) { const sp = len(q.v); q.hot = 0; q.p = n; q.v = mul(q.v, -0.18); q.v[1] += 2; this.onhit?.(q, t, sp); break; } } q.hot = Math.max(0, q.hot - H); }
      const y = this.height(q.p[0], q.p[2]) + q.s * 0.42; if (q.p[1] < y) { const vy = q.v[1]; q.p[1] = y; if (q.by) { q.v[1] = Math.max(0, vy); continue; } if (vy < -4) this.onland?.(q, -vy); q.hot = 0; q.v = [q.v[0] * 0.6, vy < -1.2 ? -vy * 0.22 : 0, q.v[2] * 0.6]; q.w = mul(q.w, 0.5); if (len(q.v) < 0.3) { q.rest = true; q.v = [0, 0, 0]; q.w = [0, 0, 0]; } }
    }
  }
}
/** ถังเก็บแรง: ตั้งรับแล้วแรงที่โดนกลายเป็นพลัง ปล่อยคืนได้ครั้งเดียวหมดถัง เกินความจุ = แตก */
export class Charge {
  constructor(max = 100, keep = 0.85) { this.max = max; this.keep = keep; this.e = 0; this.broke = 0; }
  /** แรง f เข้ามา · on = กำลังตั้งรับ → แรงที่ทะลุถึงตัว */
  take(f, on) { if (!on || this.broke > 0) return f; const room = (this.max - this.e) / this.keep, a = Math.min(f, room); this.e = Math.min(this.max, this.e + a * this.keep); const over = f - a; if (over > this.max * 0.35) { this.broke = 2; this.e *= 0.5; } return f - a + a * (1 - this.keep) * 0.5; }
  release() { const e = this.e; this.e = 0; return e; }
  get k() { return this.e / this.max; }
  tick(dt) { this.broke = Math.max(0, this.broke - dt); this.e = Math.max(0, this.e - dt * 1.5); }
}
