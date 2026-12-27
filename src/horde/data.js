// ตัวเลขของโหมดยิงฝูง
export const GUN = {
  rifle: { n: 'ไรเฟิล', dt: 0.1, mag: 30, res: 240, rl: 1.7, dmg: 16, sp: 0.011, kick: 0.004, auto: 1, mv: 1 },
  shotgun: { n: 'ลูกซอง', dt: 0.78, mag: 7, res: 49, rl: 2.1, dmg: 14, pel: 9, sp: 0.055, kick: 0.028, push: 1.6, far: 34, mv: 1 },
  sniper: { n: 'สไนเปอร์', dt: 1.15, mag: 5, res: 30, rl: 2.5, dmg: 170, sp: 0.001, kick: 0.035, thru: 3, mv: 0.92 },
};
export const ORDER = ['rifle', 'shotgun', 'sniper'];
export const SKILL = { nade: { n: 'ระเบิด', k: 'Q', cd: 7 }, dash: { n: 'พุ่งหลบ', k: 'E', cd: 3.5 }, wave: { n: 'คลื่นกระแทก', k: 'G', cd: 13 } };
export const LEVEL = [{ n: 'ง่าย', hp: 0.8, dmg: 0.55 }, { n: 'กลาง', hp: 1, dmg: 0.85 }, { n: 'ยาก', hp: 1.3, dmg: 1.3 }];
export const KIND = {
  mite: { n: 'แมงซอย', hp: 48, sp: 5.4, r: 0.55, h: 0.8, dmg: 8, reach: 0.9, score: 10, gait: 16 },
  fly: { n: 'แมงบิน', hp: 38, sp: 8, r: 0.6, h: 0.8, dmg: 11, reach: 1.4, score: 25, gait: 17 },
  spit: { n: 'แมงพ่นกรด', hp: 130, sp: 3.4, r: 0.85, h: 1.5, dmg: 14, reach: 0, score: 40, gait: 8 },
  brute: { n: 'ยักษ์แดง', hp: 520, sp: 2.7, r: 0.85, h: 2.7, dmg: 24, reach: 1.7, score: 100, slam: 4.2, mon: 'imp' },
  boss: { n: 'จอมอสูร', hp: 2600, sp: 2.5, r: 1.35, h: 4.3, dmg: 34, reach: 2.6, score: 600, slam: 6.2, mon: 'oni' },
};
export const MAXLIVE = 34;
/** จำนวนแต่ละชนิดในระลอก i (เริ่มที่ 1) จาก n ระลอก · ระลอกสุดท้ายมีบอส */
export function waveOf(i, n) {
  const last = i === n, k = i + Math.max(0, 5 - n) * 0.5;
  return { mite: Math.round(last ? 10 : 5 + k * 2.8), fly: Math.round(Math.max(0, k * 1.4 - 1)), spit: Math.round(Math.max(0, k * 0.9 - 0.8)), brute: Math.round(Math.max(0, k * 0.65 - 0.9)), boss: last ? 1 : 0 };
}
