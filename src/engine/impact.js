// จังหวะปะทะแบบภาพหมึก: หยุดเวลาสั้น ๆ แล้วเปลี่ยนทั้งจอเป็นเส้นหมึกแผ่จากจุดชน · และคลื่นบิดอากาศ
// ไม่แตะ WebGL: คืนค่าให้ตัวเรนเดอร์ทาง scene.ink และ scene.waves
import { clamp } from './math.js';
/** [นาน (วิ), แบบ, ความหนาแน่นต้น, ปลาย] แบบ 1 = พื้นขาวเส้นดำ 2 = พื้นดำเส้นขาว */
export const CUTS = { light: [[0.1, 1, 0.8, 0.45]], heavy: [[0.06, 2, 1, 1], [0.3, 1, 1, 0.35]], final: [[0.1, 2, 1, 1], [0.5, 1, 1, 0.25]] };
/** เว้นระหว่างภาพหมึก กันจอกะพริบถี่ (ไม่เกินสองครั้งต่อวินาทีแม้ชนรัว) */
export const GAP = 0.9;
export class Impact {
  constructor() { this.soft = false; this.clear(); }
  clear() { this.cut = null; this.t = 0; this.cool = 0; this.waves = []; this.p = [0, 0, 0]; this.seed = 1; }
  /** kind = light heavy final · p = จุดชนในโลก · late = รอให้ท่ารับแรงขึ้นก่อน · soft (ลดการเคลื่อนไหว) = ไม่ตัดเป็นภาพหมึก */
  hit(kind, p, late = 0) { if (this.soft || this.cool > 0) return false; this.cut = CUTS[kind]; this.t = -late; this.p = [...p]; this.seed = (this.seed * 73 + 17) % 997; this.cool = GAP + this.cut.reduce((a, c) => a + c[0], 0); return true; }
  /** คลื่นบิดอากาศ r = รัศมีสุดท้าย (เมตร) */
  wave(p, r = 6, t = 0.6, k = 1) { this.waves.push({ p: [...p], r, t: 0, l: t, k: this.soft ? k * 0.35 : k }); if (this.waves.length > 3) this.waves.shift(); }
  /** เดินด้วยเวลาจริง → ตัวคูณเวลาของเกม (0 = หยุดระหว่างภาพหมึก) */
  update(dt) { this.cool = Math.max(0, this.cool - dt); const s = this.cut && this.t >= 0 ? 0 : 1; if (this.cut) { this.t += dt; if (this.t >= 0 && !this.now()) this.cut = null; } if (s) for (const w of this.waves) w.t += dt; this.waves = this.waves.filter((w) => w.t < w.l); return s; }
  now() { let t = this.t; if (t < 0) return null; for (const [d, m, a, b] of this.cut || []) { if (t < d) return [m, a + (b - a) * clamp(t / d)]; t -= d; } return null; }
  /** ค่าให้ตัวเรนเดอร์ */
  ink() { const n = this.now(); return n && { mode: n[0], k: n[1], p: this.p, seed: this.seed }; }
  rings() { return this.waves.map((w) => { const f = w.t / w.l; return { p: w.p, r: w.r * (1 - (1 - f) ** 2), k: w.k * (1 - f) }; }); }
}
