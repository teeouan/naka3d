// ตัวช่วยเขียนท่ารายสกิล: หนึ่งท่า = คีย์ไม่กี่ท่า เริ่มและจบที่ท่ายืนของอาวุธนั้น · หันหน้า +z อยู่กับที่ ไม่หมุนตัวครบรอบ
// ช่องคีย์เหมือน src/engine/pose.js · ไม่เขียน L/R = เท้าเดิม · LA/RA = เท้าลอยเทียบสะโพก
/** stance = ท่ายืน · hit/end = เวลาโดนและจบ (วินาทีตอนร่าง ตัวอบจะยืดหดให้ตรงกับเกม) */
export const form = (stance, hit, end, keys, o = {}) => {
  const fill = (k) => ({ ...k, ...(k.L === undefined && !k.LA ? { L: 0 } : {}), ...(k.R === undefined && !k.RA ? { R: 0 } : {}) }), [a, ...r] = keys, l = [{ ...stance, ...a, t: 0 }, ...r.map(fill)];
  if (!o.loop) l.push({ ...stance, t: end }); return { keys: l, hit, end, ...o };
};
