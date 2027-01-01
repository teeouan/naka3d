// ค่าความรู้สึกที่ทุกแนวเกมอ่านร่วมกัน (ไม่แตะ DOM เทสต์ใน node ได้)
export const FEEL = { shake: 1 };
/** ก้านจอย: ตัดช่วงกลางเป็นวงกลมแล้วไล่จากศูนย์ เดินเฉียงเบา ๆ จึงไม่ติดแกน */
export const dead = (x = 0, y = 0, d = 0.18) => { const l = Math.hypot(x, y); if (!(l > d)) return [0, 0]; const k = Math.min(1, (l - d) / (1 - d)) / l; return [x * k, y * k]; };
/** เตือนเลือดใกล้หมด: เข้าที่ 35% ออกที่ 39% ฟื้นทีละนิดจึงไม่กะพริบ */
export const alarm = (on, k) => k > 0 && (on ? k < 0.39 : k <= 0.35);
/** ตีผู้เล่นพร้อมกันได้กี่ตัว: [ประชิด, ยิงไกล, เว้นระหว่างตัว (วิ)] ตัวใหญ่ไม่ติดโควตา */
export const TURNS = [2, 1, 0.3];
/** จอสั่นแบบสะสมแรง: ระยะ = แรง² × คลื่นเรียบ แรงน้อยแทบไม่รู้สึก แรงมากสะเทือนชัด · คืน [ขวา, ขึ้น, ลึก, เอียง(เรเดียน)] */
export const jitter = (t, shake) => { const q = Math.min(1, Math.max(0, shake) / 0.3), k = q * q * FEEL.shake, w = (s) => Math.sin(t * 41 + s * 2.1) * 0.62 + Math.sin(t * 67.3 + s * 5.7) * 0.38; return k ? [w(1) * 0.085 * k, w(2) * 0.085 * k, w(3) * 0.05 * k, w(4) * 0.022 * k] : [0, 0, 0, 0]; };
/** หยุดภาพตอนฟันโดน (วิ): ตามดาเมจ หนักกว่าหยุดนานกว่า ฟันตายหยุดนานสุด ไม่เกิน 0.16 */
export const hitStop = (dmg, heavy, kill) => Math.min(0.16, (heavy ? 0.095 : 0.05) + Math.min(3, Math.max(0, dmg - 1)) * 0.008 + (kill ? 0.035 : 0));
/** ยุบ/ยืดตัวแบบสปริง: o = {k, v} k บวก = ยืดสูง ลบ = ยุบ คืน [กว้าง, สูง] ปริมาตรเท่าเดิม */
export const squash = (o, dt) => { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { o.v += (-420 * o.k - 26 * o.v) * h; o.k += o.v * h; } if (Math.abs(o.k) < 1e-3 && Math.abs(o.v) < 0.02) o.k = o.v = 0; const y = 1 + Math.min(0.22, Math.max(-0.28, o.k)); return [1 / Math.sqrt(y), y]; };
