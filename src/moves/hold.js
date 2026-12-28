// ถืออาวุธระหว่างเดินและกระโดด: เลือกทิศอาวุธที่พ้นหัว ลำตัว ขา และพื้นตลอดคลิป แล้วให้แกว่งตามมือแค่บางส่วน · ไม่แตะ WebGL
import { add, sub, mul, mad, dot, len, norm, clamp, smooth, qMul, qConj, qRot, qAxis } from '../engine/math.js';
import { between, slerp, fromCan, cleanAct } from '../engine/rig.js';
const ID = [0, 0, 0, 1], TIPS = new WeakMap();
/** ปลายอาวุธมือขวาในพิกัดช่องถือ [ปลายไกล, ปลายอีกด้าน] วัดจากผิวจริง · null = ไม่มีอาวุธยาว */
export function weaponOf(R) {
  if (TIPS.has(R)) return TIPS.get(R); const i = R.j.slR, g = R.model.geo, pal = R.model.skin.pal, P = []; let o = null;
  if (i !== undefined && g?.jo) for (let v = 0; v < g.pos.length / 3; v++) for (let c = 0; c < 4; c++) if (g.we[v * 4 + c] > 0.9 && pal[g.jo[v * 4 + c]].j === i) { const M = pal[g.jo[v * 4 + c]].ibm, p = [g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]]; P.push([0, 1, 2].map((r) => (M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]) * R.S0[i][r])); }
  if (P.length) { const a = P.reduce((m, p) => (len(p) > len(m) ? p : m)), n = norm(a), b = P.reduce((m, p) => (dot(p, n) < dot(m, n) ? p : m)); if (len(a) > R.leg * 0.3) o = [a, mul(n, Math.min(0, dot(b, n)))]; }
  TIPS.set(R, o); return o;
}
/** ระยะจากจุด p ถึงเส้น a–b */
const gap = (p, a, b) => { const d = sub(b, a); return len(sub(p, mad(a, d, clamp(dot(sub(p, a), d) / (dot(d, d) || 1))))); };
const DIRS = Array.from({ length: 220 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 220, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
/** ร่างของท่าหนึ่งเฟรมในพิกัดกลาง หน่วยความยาวขา */
function frame(R, k) { const o = fromCan(R, k), at = (n) => mul(qRot(R.Ci, o.P[R.j[n]]), 1 / R.leg), hd = at('head'), nk = R.j.neck !== undefined ? at('neck') : hd, up = norm(sub(hd, at('hips'))); return { hand: at('slR'), fore: norm(sub(at('haR'), at('loR'))), head: mad(hd, up, 0.16), neck: nk, hips: at('hips'), legs: ['L', 'R'].flatMap((s) => [[at('th' + s), at('ca' + s)], [at('ca' + s), mul(qRot(R.Ci, o.P[R.foot[s].e]), 1 / R.leg)]]) }; }
/** คะแนนเสียของทิศ d (ยิ่งน้อยยิ่งดี) และระยะห่างน้อยสุดจากตัว */
function rate(R, F, d, far, back, flr) {
  let c = 0, room = 9; for (const f of F) for (let i = 0; i <= 7; i++) { const s = -back + (far + back) * i / 7; if (Math.abs(s) < 0.16) continue; const p = mad(f.hand, d, s), g = Math.min(gap(p, f.hips, f.neck) - 0.2, len(sub(p, f.head)) - 0.24, ...f.legs.map(([a, b]) => gap(p, a, b) - 0.11), p[1] - flr - 0.04); room = Math.min(room, g); if (g < 0.06) c += (0.06 - g) * 9; }
  for (const f of F) c += Math.max(0, Math.abs(dot(d, f.fore)) - 0.55) * 1.6; return [c / F.length, room];
}
function pick(R, K, b0, far, back) { const flr = -(R.model.lift || 0) / (R.model.scale || 1) / R.leg, F = K.map((k) => frame(R, k)), m = norm(K.reduce((s, k) => add(s, qRot(k.q.slR, b0)), [0, 0, 0])); let best = null; for (const d of DIRS) { const [c, room] = rate(R, F, d, far, back, flr), v = c + (1 - dot(d, m)) * 0.16 + Math.max(0, d[0]) * 0.12; if (!best || v < best[0]) best = [v, d, room]; } return best; }
const base = (R) => { const w = weaponOf(R); return w && { b0: norm(qRot(R.al.slR, qRot(R.Ci, qRot(R.G0[R.j.slR], w[0])))), far: len(w[0]) / R.leg, back: len(w[1]) / R.leg }; };
const aim = (k, b0, d, soft) => { const q = k.q.slR, v = qRot(q, b0), t = norm(add(mul(d, 1 - soft), mul(v, soft))); return { ...k, q: { ...k.q, slR: qMul(between(v, t), q) } }; };
/** ท่าเดิน: ทิศเดียวทั้งรอบ แกว่งตามมือเล็กน้อย */
export function holdWalk(R, act) { const b = base(R); if (!b) return act; const n = Math.max(1, Math.floor(act.keys.length / 16)), d = pick(R, act.keys.filter((_, i) => i % n === 0), b.b0, b.far, b.back)[1], o = cleanAct({ ...act, keys: act.keys.map((k) => aim(k, b.b0, d, 0.12)) }); o.speed = act.speed; return o; }
/** ท่ากระโดดสามช่วง: ท่าพร้อม → ทิศกลางอากาศ → ท่าพร้อม */
export function holdJump(R, { up, air, land }) {
  const b = base(R); if (!b) return { up, air, land }; const some = (K, m) => K.filter((_, i) => i % Math.max(1, Math.floor(K.length / m)) === 0), a = pick(R, some(air.keys, 6), b.b0, b.far, b.back)[1], r = pick(R, [up.keys[0], ...land.keys.slice(Math.floor(land.keys.length * 0.45)).filter((_, i) => i % 3 === 0)], b.b0, b.far, b.back)[1], turn = between(r, a), mid = (u) => qRot(slerp(ID, turn, u), r), go = (act, f, s) => { const T = act.keys.at(-1).t; return cleanAct({ ...act, keys: act.keys.map((k) => aim(k, b.b0, mid(f(k.t / T)), s)) }); };
  return { up: go(up, (t) => smooth(0, 0.85, t), 0.08), air: go(air, () => 1, 0.08), land: go(land, (t) => 1 - smooth(0.02, 0.5, t), 0.08) };
}
/** ระยะห่างน้อยสุดของอาวุธจากตัวและพื้นตลอดท่า (หน่วยความยาวขา) ใช้ในเทสต์ */
export function clearance(R, act) { const b = base(R); if (!b) return 9; const flr = -(R.model.lift || 0) / (R.model.scale || 1) / R.leg; return Math.min(...act.keys.map((k) => rate(R, [frame(R, k)], norm(qRot(k.q.slR, b.b0)), b.far, b.back, flr)[1])); }
