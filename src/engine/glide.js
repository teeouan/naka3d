// การร่อน: แลกความสูงเป็นความเร็ว เชิดแล้วช้าลง ไม่มีเครื่องยนต์ · ไม่แตะ WebGL ใช้ใน node ได้
// หน่วยเมตร วินาที เรเดียน · yaw 0 = ไปทาง -Z บวก = เลี้ยวขวา · gam = มุมไต่ (ลบ = ลง)
import { clamp, lerp, damp, smooth, wrapAngle } from './math.js';
const G = 9.8;
export class Glider {
  /** speed = ความเร็วคงตัวเมื่อปล่อยมือ, sink = มุมร่อนลงตอนนั้น */
  constructor(o = {}) { this.o = { speed: 48, sink: 0.22, min: 24, max: 92, turn: 1.02, bank: 1.05, dive: -0.8, ...o }; this.drag = G * Math.sin(this.o.sink) / this.o.speed ** 2; this.reset(); }
  reset(p = [0, 100, 0], yaw = 0, v = this.o.speed) { this.p = [...p]; this.yaw = yaw; this.v = v; this.gam = -this.o.sink; this.roll = 0; this.tuck = 0; this.boost = 0; return this; }
  get fwd() { const c = Math.cos(this.gam); return [Math.sin(this.yaw) * c, Math.sin(this.gam), -Math.cos(this.yaw) * c]; }
  /** i = {x: ซ้ายขวา, y: เชิดบวก กดหัวลบ, dive: หุบปีกดิ่ง} · boost = เวลาที่เหลือของแรงส่ง */
  step(dt, i = {}) {
    const o = this.o, x = clamp(i.x || 0, -1, 1), y = clamp(i.y || 0, -1, 1); this.tuck = damp(this.tuck, i.dive ? 1 : 0, 6, dt); this.roll = damp(this.roll, x * (o.bank - 0.2 * this.tuck), 5.5, dt); this.yaw = wrapAngle(this.yaw + this.roll * (o.turn - 0.3 * this.tuck) * dt);
    // ช้าเกินไปเชิดไม่ขึ้น หัวจะตกเอง
    const up = lerp(-0.45, 0.26, smooth(o.min + 3, o.speed * 0.88, this.v)), g = y >= 0 ? lerp(Math.min(-o.sink, up), up, y) : lerp(-o.sink, -0.7, -y); this.gam = damp(this.gam, lerp(g, o.dive, this.tuck), 3.4, dt);
    this.boost = Math.max(0, this.boost - dt); this.v = clamp(this.v + (-G * Math.sin(this.gam) - this.drag * this.v ** 2 * (1 - 0.25 * this.tuck) + (this.boost > 0 ? 7 : 0) + 4 * this.tuck) * dt, o.min, o.max); const f = this.fwd; for (let k = 0; k < 3; k++) this.p[k] += f[k] * this.v * dt; return this;
  }
}
/** บังคับเข้าหาจุด T คืน {x, y} ใช้เป็นบอทหรือตัวช่วยประคอง */
export function steer(g, T) { const d = [T[0] - g.p[0], T[1] - g.p[1], T[2] - g.p[2]], yaw = Math.atan2(d[0], -d[2]), gam = Math.atan2(d[1], Math.hypot(d[0], d[2])); return { x: clamp(wrapAngle(yaw - g.yaw) * 4.2 - g.roll * 0.35, -1, 1), y: clamp((gam + g.o.sink) / 0.48 + (gam - g.gam) * 2.4, -1, 1) }; }
/** บินผ่านห่วงไหม was → p = ตำแหน่งก่อนและหลังก้าว ring = {p, n: ทิศผ่าน, r} · 1 = ลอด, -1 = ผ่านระนาบแต่ไม่ลอด, 0 = ยังไม่ถึง */
export function through(was, p, ring) { const s = (q) => (q[0] - ring.p[0]) * ring.n[0] + (q[1] - ring.p[1]) * ring.n[1] + (q[2] - ring.p[2]) * ring.n[2], a = s(was), b = s(p); if (a > 0 || b <= 0) return 0; const f = a / (a - b); return Math.hypot(...[0, 1, 2].map((k) => lerp(was[k], p[k], f) - ring.p[k])) < ring.r ? 1 : -1; }
