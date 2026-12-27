// พรรณไม้เมืองร้อน อบจาก TreeGen (MIT, SamG-Coder) ด้วย tools/flora.mjs · ต้นหนึ่งมีสามระยะในโมเดลเดียว
import { parseGLB, buildModels, boundsOf } from '../engine/gltf.js';
const TINT = 2.25, small = { col: 'none', role: 'deco' };
/** ชื่อในคลัง: [ป้าย, ขนาด, รัศมีลำต้นที่ชนได้, ค่าเสริม] */
export const FLORA = {
  coconut: ['มะพร้าว', 0.8, 0.22], banana: ['กล้วย', 0.8, 0.2], banyan: ['ไทร', 0.85, 0.6], bodhi: ['โพธิ์', 0.55, 0.5], mango: ['มะม่วง', 0.6, 0.35], poinciana: ['หางนกยูง', 0.8, 0.3], palash: ['ทองกวาว', 0.75, 0.28], canepalm: ['หมากเหลือง', 0.75, 0.3], mangrove: ['โกงกาง', 0.8, 0.3],
  hibiscus: ['ชบา', 0.7, 0, small], sugarcane: ['อ้อย', 0.9, 0, small], monstera: ['มอนสเตอรา', 0.6, 0, small], taro: ['เผือกยักษ์', 0.6, 0, small], lotus: ['บัวหลวง', 1, 0, small], strelitzia: ['ปักษาสวรรค์', 1, 0, small],
};
/** ฉากนี้ใช้พรรณไม้ชุดนี้ไหม ไฟล์ 4 MB จึงโหลดเฉพาะเมื่อใช้ */
export const needsFlora = (o) => !!o?.ents?.some((e) => Object.hasOwn(FLORA, e.k));
/** รวมสามระยะเป็นโมเดลเดียว: ใช้จุดชุดเดียวกัน ต่างแค่ช่วงดัชนีที่วาด */
export function mergeLods(ms) {
  let nv = 0, ni = 0; for (const { geo: g } of ms) { nv += g.pos.length / 3; ni += g.idx.length; }
  const G = { pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), jo: null, we: null, col: new Float32Array(nv * 4), idx: new Uint32Array(ni), parts: [] }, by = new Map(); let v = 0, i = 0, hull = null;
  ms.forEach(({ geo: g }, k) => {
    G.pos.set(g.pos, v * 3); G.nrm.set(g.nrm, v * 3); G.uv.set(g.uv, v * 2); G.col.set(g.col, v * 4); for (let q = 0; q < g.idx.length; q++) G.idx[i + q] = g.idx[q] + v;
    for (const p of g.parts) { if (!by.has(p.mat)) by.set(p.mat, { mat: p.mat, start: i + p.start, count: p.count, lods: ms.map(() => [0, 0]) }); by.get(p.mat).lods[k] = [i + p.start, p.count]; }
    if (k === ms.length - 1) hull = G.idx.slice(i, i + g.idx.length); v += g.pos.length / 3; i += g.idx.length;
  });
  G.parts = [...by.values()]; return { ...ms[0], geo: G, bounds: boundsOf(ms[0].geo.pos), lods: true, leaf: 2, hull: { pos: G.pos, idx: hull } };
}
export async function loadFlora(W, buf, up) {
  const ms = buildModels(parseGLB(buf), { kit: true, kitScale: (n) => FLORA[n.split('.')[0]]?.[1] ?? 1 }), seen = new Set();
  for (const [k, [label, , trunk, o]] of Object.entries(FLORA)) {
    const l = [0, 1, 2].map((i) => ms.get(k + '.' + i)); if (l.some((m) => !m)) throw new Error('คลังพรรณไม้ขาด ' + k); const m = mergeLods(l);
    for (const { mat } of m.geo.parts) if (!seen.has(mat)) { seen.add(mat); mat.base = [TINT, TINT, TINT, 1]; if (mat.cut) mat.cut = 0.36; }
    m.sway = 0.0005; W.def(k, { label, group: 'nature', col: 'trunk', trunk, sway: m.sway, ...o, model: await up(m) });
  }
}
