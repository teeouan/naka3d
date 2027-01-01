// ลมกระโชก: แนวลมวิ่งผ่านฉาก ต้นไม้แต่ละต้นเอนแล้วดีดกลับแบบสปริงของตัวเอง หยุดค้างเป็นทรงได้ ไม่แตะ WebGL
// คลื่นลม (noise, pulse) และการหน่วงของสปริงดัดแปลงจาก WindTree · MIT License · Copyright (c) 2026 WindTree contributors · https://github.com/Michalogene/windtree
// ส่วนที่ต่างจากต้นทาง: คิดทีละต้นแทนทีละกิ่ง ลมเดินทางข้ามทั้งฉาก และแรงระเบิดผลักต้นไม้ได้
import { clamp } from './math.js';

const { sin, cos, exp, floor, hypot, imul } = Math, SPEED = 23, LEAD = 26, LIFE = 9;
/** คลื่นเรียบไม่ซ้ำรอบ ค่า -1 ถึง 1 ไม่ใช้ Math.random ผลจึงเหมือนเดิมทุกครั้งที่เวลาเท่ากัน */
export const noise = (t) => { const i = floor(t); let f = t - i; f = f * f * (3 - 2 * f); let a = imul(i, 0x71e29377), b = imul(i + 1, 0x71e29377); a = imul(a ^ (a >>> 13), 0x66acbf17); b = imul(b ^ (b >>> 13), 0x66acbf17); return (a + (b - a) * f) / 2147483648; };
/** รูปร่างลมกระโชกหนึ่งลูก: ลูกใหญ่ตามด้วยลูกเล็ก */
export const pulse = (t) => (t < -1.6 || t > 4.1 ? 0 : exp(-((t - 0.97) ** 2) / 0.39) + 0.53 * exp(-((t - 2.11) ** 2) / 0.13));
/** แรงลม (ม./วิ) → ยอดไม้เอนเป็นสัดส่วนของความสูง อิ่มตัวเมื่อแรงมาก ต้นไม้จึงไม่พับ */
export const lean = (v) => { const q = Math.max(0, v) * 0.085; return 0.34 * q * q / (1 + q * q); };

export class Gale {
  constructor() { this.t = 0; this.dir = 0.56; this.shots = []; this.u = [0, 0, 0]; }
  reset() { this.t = 0; this.shots = []; this.u = [0, 0, 0]; }
  /** ส่งลมหนึ่งลูก · deg = ทิศที่ลมพัดไป (0 = +z, 90 = +x) · at = จุดที่อยากให้เห็นชัด */
  gust(power = 14, deg = null, at = [0, 0, 0]) { const a = deg == null ? this.dir : Math.PI / 2 - deg * Math.PI / 180, dx = cos(a), dz = sin(a); this.shots.push({ t: this.t, n: clamp(power, 0, 28), dx, dz, o: at[0] * dx + at[2] * dz - LEAD }); if (this.shots.length > 4) this.shots.shift(); }
  /** แรงระเบิดหรือแรงกระแทก ผลักต้นไม้รอบ ๆ ออกจากจุด */
  puff(ents, p, r, k = 1) { for (const e of ents) { const b = e.bd; if (!b || e.bend) continue; const x = e.cp[0] - p[0], z = e.cp[2] - p[2], d = hypot(x, z); if (d > r) continue; const f = (1 - d / r) ** 2 * k * 3.2, l = d || 1; b.vx += x / l * f; b.vz += z / l * f; b.r = Math.min(1.6, b.r + f * 0.4); } }
  /** ความเร็วลมที่จุดหนึ่ง คืน [x, z] */
  at(x, z, base, t = this.t) {
    const dx = cos(this.dir), dz = sin(this.dir), al = x * dx + z * dz, br = clamp(1 + 0.26 * noise((t - al * 0.043) * 0.56) + 0.19 * noise((t - al * 0.043) * 1.67) + 0.13 * noise(t * 3.8 + z), 0.25, 1.52); let u = dx * base * br, v = dz * base * br;
    for (const s of this.shots) { const a = x * s.dx + z * s.dz - s.o, sd = x * s.dz - z * s.dx, g = s.n * pulse(t - s.t - a / SPEED + 0.16 * noise(sd * 0.09 + s.t)); u += s.dx * g; v += s.dz * g; } return [u, v];
  }
  step(ents, dt, wind = 1) {
    if (!(dt > 0)) return; dt = Math.min(dt, 0.1); const t = (this.t += dt), base = 4.5 * wind; if (this.shots.length) this.shots = this.shots.filter((s) => t - s.t < LIFE);
    for (const e of ents) {
      if (!e.model.sway) continue; const B = (e.bd ||= { x: 0, z: 0, vx: 0, vz: 0, r: 0 }), H = Math.max(0.6, e.model.bounds.max[1] * Math.abs(e.s[1])), P = (e.pulse ||= new Float32Array(8)); P[7] = 1;
      if (e.bend) { P[0] = e.bend[0] / H; P[1] = e.bend[1] / H; P[2] = -1; B.x = e.bend[0]; B.z = e.bend[1]; B.vx = B.vz = 0; continue; }
      const [u, v] = this.at(e.cp[0], e.cp[2], base), s = hypot(u, v) || 1e-6, sf = 0.22 * noise(t * 0.7 + e.id * 7.3), q = lean(s), fx = (u - v * sf) / s * q, fz = (v + u * sf) / s * q, w = clamp(7.4 / Math.sqrt(H), 1.7, 6.5), c = 0.42 + q, n = Math.ceil(dt * 90), h = dt / n;
      for (let i = 0; i < n; i++) { B.vx += h * w * ((fx - B.x) * w - 2 * c * 0.5 * B.vx); B.vz += h * w * ((fz - B.z) * w - 2 * c * 0.5 * B.vz); B.x += h * B.vx; B.z += h * B.vz; }
      const l = hypot(B.x, B.z); if (l > 0.42) { B.x *= 0.42 / l; B.z *= 0.42 / l; } B.r += (clamp((s - 5) / 11) - B.r) * (1 - exp(-dt * 3)); P[0] = B.x / H; P[1] = B.z / H; P[2] = B.r;
    }
    const s = this.shots.at(-1); this.u = s ? [s.dx * s.n, s.dz * s.n, s.o + (t - s.t - 0.97) * SPEED] : [0, 0, 0];
  }
}
/** ค่าทรงที่ค้างไว้ในไฟล์ฉาก: เอนไปทาง x, z เป็นสัดส่วนของความสูง */
export const cleanBend = (b) => { if (!Array.isArray(b) || b.length !== 2 || !b.every((v) => Number.isFinite(+v))) return null; const l = hypot(+b[0], +b[1]), k = l > 0.42 ? 0.42 / l : 1; return [+b[0] * k, +b[1] * k].map((v) => Math.round(v * 1000) / 1000); };
