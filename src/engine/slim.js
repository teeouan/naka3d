// ลดจำนวนสามเหลี่ยมของโมเดลด้วย meshoptimizer (MIT, Arseny Kapoulkine) · ไม่แตะ WebGL
// จุดที่เหลือเป็นจุดเดิมทั้งหมด พิกัดภาพ สี และน้ำหนักกระดูกจึงยังถูกต้องโดยไม่ต้องคำนวณใหม่
import { MeshoptSimplifier as M } from 'meshoptimizer/simplifier';
export const trisOf = (m) => m.geo.idx.length / 3;
/** ลด m.geo ให้เหลือราว target สามเหลี่ยม (ต้องเรียกก่อนส่งขึ้นการ์ดจอ) คืนจำนวนที่เหลือ */
export async function slim(m, target) { await M.ready; return slimNow(m, target); }
export const slimReady = M.ready;
/** จุดที่อยู่บนหัวของโมเดลที่มีกระดูก (1 = หัว) */
function headOf(m, nv) {
  const g = m.geo, J = m.skin?.joints; if (!J || !g.jo) return null; const on = m.skin.pal.map((p) => { for (let j = p.j; j >= 0; j = J[j].parent) if (/head/i.test(J[j].name)) return 1; return 0; }); if (!on.includes(1)) return null;
  const o = new Uint8Array(nv); for (let i = 0; i < nv; i++) { let w = 0; for (let c = 0; c < 4; c++) w += on[g.jo[i * 4 + c]] * g.we[i * 4 + c]; if (w > 0.5) o[i] = 1; } return o;
}
/** แยกหัวกับตัวเป็นสองก้อน ให้หัวได้งบครึ่งหนึ่ง เพราะลายหน้าเลื่อนนิดเดียวก็เห็น · จุดตรงรอยแบ่งถูกล็อกไว้ให้ต่อกันสนิท คืน [[ดัชนี, งบ]], ล็อก */
function split(src, want, g, head, nv) {
  const same = M.generatePositionRemap(g.pos, 3), on = new Uint8Array(nv), side = new Uint8Array(nv), A = [], B = []; for (let i = 0; i < nv; i++) if (head[i]) on[same[i]] = 1;
  for (let i = 0; i < src.length; i += 3) { const h = on[same[src[i]]] || on[same[src[i + 1]]] || on[same[src[i + 2]]]; for (let c = 0; c < 3; c++) { (h ? A : B).push(src[i + c]); side[same[src[i + c]]] |= h ? 1 : 2; } }
  if (!A.length || !B.length) return null; const lock = new Uint8Array(nv); for (let i = 0; i < nv; i++) lock[i] = side[same[i]] === 3 ? 1 : 0;
  const a = Math.min(A.length, Math.floor(want / 6) * 3), b = Math.min(B.length, want - a); return [[[Uint32Array.from(A), a], [Uint32Array.from(B), b]], lock];
}
/** เหมือน slim แต่ทำทันที ต้องรอ slimReady ก่อน · rough = ยอมให้ทรงหยาบเพื่อลงให้ถึงเป้า ใช้กับตัวที่อยู่ไกลเท่านั้น */
export function slimNow(m, target, rough = false) {
  const g = m.geo, total = g.idx.length / 3; if (!(target > 0) || total <= target) return total;
  const nv = g.pos.length / 3, K = 5, at = new Float32Array(nv * K); for (let i = 0; i < nv; i++) { at.set(g.nrm.subarray(i * 3, i * 3 + 3), i * K); at[i * K + 3] = g.uv[i * 2]; at[i * K + 4] = g.uv[i * 2 + 1]; }
  const head = g.parts.some((p) => p.mat?.map) ? headOf(m, nv) : null, out = [], parts = []; let n = 0; for (const p of g.parts) {
    // มีภาพลาย: ถ่วงพิกัดภาพให้หนัก ไม่งั้นลายเลื่อน เห็นชัดที่ใบหน้าเป็นปื้น · ไม่มีภาพ: เน้นทรงกับแสงเงา
    const [wn, wu, err] = p.mat?.map ? [0.1, 10, 1] : [0.5, 1, 0.05];
    const src = g.idx.slice(p.start, p.start + p.count), want = Math.max(12, Math.floor(p.count / 3 * target / total) * 3), cut = head && p.mat?.map && src.length > want ? split(src, want, g, head, nv) : null;
    const go = (l, k, lock) => { let r = l; if (l.length > k) for (const f of [['Prune'], ['Prune', 'Permissive']]) { [r] = M.simplifyWithAttributes(l, g.pos, 3, at, K, [wn, wn, wn, wu, wu], lock, k, f.length > 1 ? err : 0.05, f); /* เริ่มจากแบบรักษาขอบภาพ ถ้าลงไม่ถึงค่อยยอมรวมข้ามรอยต่อ */ if (r.length <= k * 1.15) break; } if (rough && r.length > k * 1.15) { const [q] = M.simplifySloppy(r, g.pos, 3, null, k, 1); if (q.length) r = q; } return r.length ? r : l; };
    let r; if (cut) { const l = cut[0].map(([x, k]) => go(x, k, cut[1])); r = new Uint32Array(l[0].length + l[1].length); r.set(l[0]); r.set(l[1], l[0].length); } else r = go(src, want, null);
    out.push(r); parts.push({ ...p, start: n, count: r.length }); n += r.length;
  }
  const idx = new Uint32Array(n); let o = 0; for (const r of out) { idx.set(r, o); o += r.length; }
  // ทิ้งจุดที่ไม่มีใครใช้
  const map = new Int32Array(nv).fill(-1); let k = 0; for (let i = 0; i < n; i++) { const v = idx[i]; if (map[v] < 0) map[v] = k++; idx[i] = map[v]; }
  const pack = (a, w) => { if (!a) return a; const b = new a.constructor(k * w); for (let v = 0; v < nv; v++) if (map[v] >= 0) for (let c = 0; c < w; c++) b[map[v] * w + c] = a[v * w + c]; return b; };
  m.geo = { ...g, pos: pack(g.pos, 3), nrm: pack(g.nrm, 3), uv: pack(g.uv, 2), jo: pack(g.jo, 4), we: pack(g.we, 4), col: pack(g.col, 4), idx, parts }; return n / 3;
}
