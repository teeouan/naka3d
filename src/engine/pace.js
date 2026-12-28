// ปรับความละเอียดของภาพตามแรงเครื่อง: นิ่งนานพอก็ลองเพิ่มทีละขั้น ถ้าช้าลงถอยกลับและจำเพดานไว้ · ไม่แตะ WebGL
export class Pace {
  /** max = สเกลสูงสุดที่ลองได้ (1 = ไม่เกินค่าของระดับคุณภาพ) */
  constructor({ max = 1, min = 0.7, step = 0.15, wait = 3 } = {}) { this.max = this.cap = max; this.min = min; this.step = step; this.wait = wait; this.calm = 0; this.slow = 0; this.base = null; this.skip = 0; }
  /** หนึ่งช่วงวัด: m = เวลาเฟรมกลาง p95 = เฟรมช้า (ms) · คืนสเกลใหม่ หรือ null = คงเดิม */
  feed(m, p95, scale) {
    if (this.skip > 0) { this.skip--; return null; } // ช่วงแรกหลังเปลี่ยนขนาดมีเฟรมสะดุดจากการจองภาพใหม่
    const go = (s) => { this.calm = this.slow = 0; this.skip = 1; return +s.toFixed(3); };
    if (this.base) { const b = this.base; this.base = null; if (m > b.m * 1.2 || p95 > Math.max(b.p * 1.5, b.m * 1.7)) { this.cap = b.s; return go(b.s); } }
    if (m > 24 || (scale > 1 && m > 19)) { this.calm = 0; if (++this.slow < 2 || scale <= this.min) return null; const s = Math.max(this.min, scale - this.step); this.cap = Math.min(this.cap, Math.max(1, s)); return go(s); }
    this.slow = 0; if (m > 17.5 || p95 > m * 1.45) { this.calm = 0; return null; } if (++this.calm < this.wait || scale >= this.cap - 0.01) return null;
    this.base = { m, p: p95, s: scale }; return go(Math.min(this.cap, scale + this.step));
  }
}
