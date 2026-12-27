// ตัวช่วยเขียนท่ารายสกิล: หนึ่งท่า = คีย์ไม่กี่ท่า เริ่มและจบที่ท่ายืนของอาวุธนั้น · หันหน้า +z อยู่กับที่ ไม่หมุนตัวครบรอบ
// ช่องคีย์เหมือน src/engine/pose.js · ไม่เขียน L/R = เท้าเดิม · LA/RA = เท้าลอยเทียบสะโพก
/** stance = ท่ายืน · hit/end = เวลาโดนและจบ (วินาทีตอนร่าง ตัวอบจะยืดหดให้ตรงกับเกม) */
export const form = (stance, hit, end, keys, o = {}) => {
  const fill = (k) => ({ ...k, ...(k.L === undefined && !k.LA ? { L: 0 } : {}), ...(k.R === undefined && !k.RA ? { R: 0 } : {}) }), [a, ...r] = keys, l = [{ ...stance, ...a, t: 0 }, ...r.map(fill)];
  if (!o.loop) l.push({ ...stance, t: end }); return { keys: l, hit, end, ...o };
};
/** ชุดคู่โล่: ยิ่งโน้มตัวมือโล่ยิ่งต้องยื่นไปหน้า ไม่งั้นโล่ไปอยู่หลังหัว · skip = ท่าที่ตั้งใจชูโล่ */
export const guard = (F, skip = []) => Object.fromEntries(Object.entries(F).map(([n, d]) => {
  if (skip.includes(n)) return [n, d]; let sb = 0, lh = null;
  return [n, { ...d, keys: d.keys.map((k) => { sb = k.sb ?? sb; lh = k.lh ?? lh; if (!lh) return k; const z = Math.max(lh[2], 0.14 + Math.max(0, sb) * 0.008), y = Math.min(lh[1], 0.36 - Math.max(0, sb) * 0.003); return { ...k, lh: [Math.min(lh[0], 0.42), y, z] }; }) }];
}));
