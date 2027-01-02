// รายชื่อเอฟเฟกต์ที่วางในฉากได้ · n ชื่อ · dur ความยาว (วิ) · run = ไหลต่อเนื่องจนกว่าจะสั่งหยุด (dur คือเวลาที่ใช้สลาย)
export const FXS = {
  burst: { n: 'ระเบิดพื้น', dur: 1.45 }, air: { n: 'ระเบิดกลางอากาศ', dur: 1.25 }, blast: { n: 'ระเบิดฝุ่น', dur: 1.6 },
  ball: { n: 'ลูกไฟ', dur: 1, run: true }, fire: { n: 'กองไฟใหญ่', dur: 1.9, run: true }, torch: { n: 'พ่นไฟ', dur: 0.7, run: true }, jet: { n: 'ไฟไอพ่น', dur: 0.5, run: true },
  slash: { n: 'รอยฟันแดง', dur: 0.62 }, cross: { n: 'ฟันไขว้ฟ้า', dur: 0.76 }, hit: { n: 'ประกายปะทะ', dur: 0.8 },
  zap: { n: 'สายฟ้าระเบิด', dur: 0.8 }, climb: { n: 'ไฟฟ้าไต่ขึ้น', dur: 0.4, run: true }, shock: { n: 'ไฟช็อตรอบตัว', dur: 0.3, run: true },
  puff: { n: 'ควันปุย', dur: 0.8 }, land: { n: 'ฝุ่นลงพื้น', dur: 0.78 }, hop: { n: 'ฝุ่นกระโดด', dur: 0.75 }, smoke: { n: 'ควันลอย', dur: 2.4, run: true },
  shield: { n: 'โล่รังผึ้ง', dur: 3 }, leaves: { n: 'ใบไม้ปลิว', dur: 2.6, run: true }, paper: { n: 'กระดาษปลิว', dur: 2.5 },
};
/** รอยฟันจากแผ่นภาพ web/assets/slash (อบด้วย slashfx) · cut_ = โค้งหน้าตัว spin_ = รอบตัว · sheet = ชื่อไฟล์ */
export const CUTS = { steel: 'เหล็ก', fire: 'ไฟ', ice: 'น้ำแข็ง', volt: 'สายฟ้า', ghost: 'วิญญาณ' };
const FILE = { steel: 'phys', fire: 'fire', ice: 'cold', volt: 'shock', ghost: 'bone' };
for (const k in CUTS) { FXS['cut_' + k] = { n: 'รอยฟัน' + CUTS[k], dur: 0.82, sheet: FILE[k], cut: k }; FXS['spin_' + k] = { n: 'หมุนฟัน' + CUTS[k], dur: 0.82, sheet: FILE[k] + '_o', cut: k, round: true }; }
export const FX_IDS = Object.keys(FXS);
const num = (v, d, a, b) => (v != null && Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d);
/** ค่าที่ปรับได้: หมุนสี ความสว่าง ความทึบ ความเร็ว เล่นแบบไหน (loop วน, once ครั้งเดียวตอนเริ่ม, call รอคำสั่ง) */
export const cleanFx = (o) => ({ hue: num(o?.hue, 0, -180, 180), bri: num(o?.bri, 0, -1, 1), a: num(o?.a, 1, 0.05, 1), rate: num(o?.rate, 1, 0.1, 4), m: ['loop', 'once', 'call'].includes(o?.m) ? o.m : 'loop' });
