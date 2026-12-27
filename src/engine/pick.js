// แตะเลือกของชิ้นเล็ก: ยิงเส้นชนผิวจริง ถ้าปลายนิ้วพลาดค่อยขยายวงหาชิ้นใกล้สุดที่มองเห็นอยู่
import { BVH } from './physics.js'; import { mInv, mPoint, norm, sub, qRot, qConj } from './math.js';
const bvh = (m) => (m.bvh ||= new BVH(m.geo.pos, m.geo.idx));
/** เส้นจากกล้องผ่านจุดบนจอ (พิกัด -1..1) */
export function rayAt(cam, x, y, inv = mInv(cam.vp)) { const f = (z) => { const v = [0, 1, 2, 3].map((i) => inv[i] * x + inv[4 + i] * y + inv[8 + i] * z + inv[12 + i]); return [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; }, a = f(-1); return { o: a, d: norm(sub(f(1), a)) }; }
/** things = [{ id, model, p, q, s, c, r, block }] · block = บังได้แต่เลือกไม่ได้ */
export function cast(things, { o, d }, max = 1e3) {
  let best = null; for (const t of things) { const m = sub(t.c, o), k = m[0] * d[0] + m[1] * d[1] + m[2] * d[2]; if (k < -t.r || k - t.r > max || m[0] * m[0] + m[1] * m[1] + m[2] * m[2] - k * k > t.r * t.r) continue; const iq = qConj(t.q), s = t.s || 1, h = bvh(t.model).ray(qRot(iq, sub(o, t.p)), qRot(iq, d), [s, s, s], max); if (h) { max = h.t; best = { t: h.t, hit: t }; } } return best;
}
/** px,py = จุดแตะ (พิกเซล css) w,h = ขนาดจอ rad = รัศมีเผื่อนิ้ว · คืนของที่เลือกได้ หรือ null */
export function pick(things, cam, px, py, w, h, rad = 22) {
  const inv = mInv(cam.vp), at = (x, y) => cast(things, rayAt(cam, x / w * 2 - 1, 1 - y / h * 2, inv))?.hit, c = at(px, py); if (c && !c.block) return c;
  for (const r of [rad * 0.35, rad * 0.65, rad]) { const n = new Map(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, t = at(px + Math.cos(a) * r, py + Math.sin(a) * r); if (t && !t.block) n.set(t, (n.get(t) || 0) + 1); } if (n.size) return [...n].sort((a, b) => b[1] - a[1])[0][0]; } return null;
}
