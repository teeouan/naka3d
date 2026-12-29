// ลดจำนวนสามเหลี่ยมของโมเดลด้วย meshoptimizer (MIT, Arseny Kapoulkine) · ไม่แตะ WebGL
// จุดที่เหลือเป็นจุดเดิมทั้งหมด พิกัดภาพ สี และน้ำหนักกระดูกจึงยังถูกต้องโดยไม่ต้องคำนวณใหม่
import { MeshoptSimplifier as M } from 'meshoptimizer/simplifier';
export const trisOf = (m) => m.geo.idx.length / 3;
/** ลด m.geo ให้เหลือราว target สามเหลี่ยม (ต้องเรียกก่อนส่งขึ้นการ์ดจอ) คืนจำนวนที่เหลือ */
export async function slim(m, target) { await M.ready; return slimNow(m, target); }
export const slimReady = M.ready;
/** เหมือน slim แต่ทำทันที ต้องรอ slimReady ก่อน */
export function slimNow(m, target) {
  const g = m.geo, total = g.idx.length / 3; if (!(target > 0) || total <= target) return total;
  const nv = g.pos.length / 3, K = 5, at = new Float32Array(nv * K); for (let i = 0; i < nv; i++) { at.set(g.nrm.subarray(i * 3, i * 3 + 3), i * K); at[i * K + 3] = g.uv[i * 2]; at[i * K + 4] = g.uv[i * 2 + 1]; }
  const out = [], parts = []; let n = 0; for (const p of g.parts) {
    const src = g.idx.slice(p.start, p.start + p.count), want = Math.max(12, Math.floor(p.count / 3 * target / total) * 3); let r = src;
    // เริ่มจากแบบรักษาขอบภาพ ถ้าลงไม่ถึงค่อยยอมรวมข้ามรอยต่อ
    if (src.length > want) for (const f of [['Prune'], ['Prune', 'Permissive']]) { [r] = M.simplifyWithAttributes(src, g.pos, 3, at, K, [0.5, 0.5, 0.5, 1, 1], null, want, 0.05, f); if (r.length <= want * 1.15) break; }
    if (!r.length) r = src; out.push(r); parts.push({ ...p, start: n, count: r.length }); n += r.length;
  }
  const idx = new Uint32Array(n); let o = 0; for (const r of out) { idx.set(r, o); o += r.length; }
  // ทิ้งจุดที่ไม่มีใครใช้
  const map = new Int32Array(nv).fill(-1); let k = 0; for (let i = 0; i < n; i++) { const v = idx[i]; if (map[v] < 0) map[v] = k++; idx[i] = map[v]; }
  const pack = (a, w) => { if (!a) return a; const b = new a.constructor(k * w); for (let v = 0; v < nv; v++) if (map[v] >= 0) for (let c = 0; c < w; c++) b[map[v] * w + c] = a[v * w + c]; return b; };
  m.geo = { ...g, pos: pack(g.pos, 3), nrm: pack(g.nrm, 3), uv: pack(g.uv, 2), jo: pack(g.jo, 4), we: pack(g.we, 4), col: pack(g.col, 4), idx, parts }; return n / 3;
}
