// คลังของโหมดยิง: ผิววัสดุปูตามพิกัดโลก ของท่าเรือ ชิ้นหน้าตึก จุดเกิด จุดวาง และโมเดลปืน
import { parseGLB, buildModels, boundsOf } from '../engine/gltf.js';
import { norm, lerp } from '../engine/math.js';

// [ไฟล์, ชื่อ, ความด้าน, โลหะ, รอบต่อเมตร]
const STUFF = [['brick', 'กำแพงอิฐ', 0.86, 0, 0.42], ['plaster', 'กำแพงปูน', 0.88, 0, 0.3], ['concrete', 'คอนกรีต', 0.85, 0, 0.3], ['metal', 'สังกะสี', 0.5, 0.45, 0.42], ['floor', 'พื้นปูน', 0.8, 0, 0.3], ['asphalt', 'ยางมะตอย', 0.92, 0, 0.24], ['ground', 'พื้นดิน', 0.95, 0, 0.25], ['wood', 'ผนังไม้', 0.8, 0, 0.55]];
const TOWN = {
  container: ['ตู้สินค้า', { col: 'box', stuff: 'metal' }], forklift: ['รถยก', { stuff: 'metal' }], truck: ['รถบรรทุก', { stuff: 'metal' }], cruiser: ['รถสายตรวจ', { stuff: 'metal' }],
  sandbag: ['กระสอบทราย', { col: 'box' }], sacks: ['กองกระสอบ', { col: 'box', pen: 1 }], stall: ['แผงขายของ', { stuff: 'wood' }], palm: ['ต้นปาล์ม', { col: 'trunk', trunk: 0.2, sway: 0.0009 }],
  supply: ['ลังเสบียง', { col: 'box', pen: 1, stuff: 'wood' }], ammo: ['ลังกระสุน', { col: 'box', stuff: 'metal' }], wire: ['ลวดหนาม', { col: 'box' }], crane: ['ปั้นจั่นท่าเรือ', { col: 'none', role: 'deco' }],
};
// ช่องในแผ่น facade.webp (3x3)
const FACE = { window: ['หน้าต่างไม้', 0], glass: ['หน้าต่างกระจก', 1], lit: ['หน้าต่างมีไฟ', 2], door: ['ประตูเหล็ก', 3], shutter: ['ประตูม้วน', 4], double: ['ประตูคู่', 5], vent: ['ช่องลม', 6], box: ['ตู้ไฟ', 7] };
const LET = { a: [[-0.32, 0.1, 0.18, 0.8], [0.32, 0.1, 0.18, 0.8], [0, -0.41, 0.6, 0.18], [0, 0.08, 0.5, 0.16]], b: [[-0.3, 0, 0.18, 1], [0.02, -0.41, 0.5, 0.18], [0.02, 0.41, 0.5, 0.18], [0.02, -0.02, 0.5, 0.16], [0.33, -0.21, 0.16, 0.26], [0.33, 0.21, 0.16, 0.28]] };
export const TOWN_FILES = ['guns', 'town', ...STUFF.flatMap(([k]) => [`tex/${k}.webp`, `tex/${k}_n.webp`]), 'tex/facade.webp'];

/** g = ตัวช่วยปั้นรูปจาก library.js · buf(ชื่อไฟล์) → ArrayBuffer · คืน Map โมเดลปืน */
export async function loadTown(W, R, up, buf, { cube, lathe, disc, join, triOf, shape }) {
  const pic = async (f) => (R ? R.picture(new Uint8Array(buf(f))) : null);
  const skin = (m, map, nm, o) => { Object.assign(m.geo.parts[0].mat, { gl: { map, nm, mr: null }, nmScale: 1.1, ...o }); return m; };
  const boxes = (l) => join(...l.map(([s, p]) => triOf(cube(), s, p)));
  const def = async (k, label, group, m, o) => W.def(k, { label, group, model: await up(m), ...o });

  const E = [-0.455, 0.455], frame = E.flatMap((a) => E.flatMap((b) => [[[0.09, 1, 0.09], [a, 0, b]], [[0.82, 0.09, 0.09], [0, a > 0 ? 0.91 : 0, b]], [[0.09, 0.09, 0.82], [b, a > 0 ? 0.91 : 0, 0]]]));
  const T = {};
  for (const [k, label, rough, metal, tile] of STUFF) {
    const o = (T[k] = { map: await pic(`tex/${k}.webp`), nm: await pic(`tex/${k}_n.webp`), o: { tile, rough, metal } });
    await def('b_' + k, label, 'town', skin(cube(), o.map, o.nm, o.o), { stuff: k === 'metal' || k === 'wood' ? k : 'stone' });
  }
  const dress = (m, k, o = {}) => skin(m, T[k].map, T[k].nm, { ...T[k].o, ...o });
  await def('crate', 'ลังไม้ใหญ่', 'town', dress(boxes([[[0.93, 0.93, 0.93], [0, 0.035, 0]], ...frame]), 'wood', { tile: 0.8 }), { stuff: 'wood', col: 'box', pen: 1, tint: '#e2c08e' });
  await def('dump', 'ถังขยะใหญ่', 'town', dress(boxes([[[3, 1.25, 1.6], [0, 0.1, 0]], [[3.1, 0.1, 1.7], [0, 1.32, 0]], [[0.12, 1.1, 1.72], [-0.8, 0.12, 0]], [[0.12, 1.1, 1.72], [0.8, 0.12, 0]]]), 'metal'), { stuff: 'metal', col: 'box', tint: '#5d8a6b' });
  await def('barrier', 'แบริเออร์ปูน', 'town', dress(boxes([[[2, 0.2, 0.6], [0, 0, 0]], [[2, 0.3, 0.4], [0, 0.2, 0]], [[2, 0.4, 0.24], [0, 0.45, 0]]]), 'concrete'), { stuff: 'stone', col: 'box' });
  const rim = [[0, 0], [0.31, 0], [0.31, 0.29], [0.325, 0.3], [0.31, 0.31], [0.31, 0.59], [0.325, 0.6], [0.31, 0.61], [0.31, 0.9], [0, 0.9]];
  await def('drum', 'ถังน้ำมัน', 'town', skin(lathe(rim, 18, (v, n) => (Math.abs(n[1]) > 0.8 ? n : norm([v[0], 0, v[2]]))), null, null, { rough: 0.45, metal: 0.5 }), { stuff: 'metal', tint: '#3f6f9a' });
  const ms = buildModels(parseGLB(buf('town')), { kit: true });
  for (const [k, [label, o]] of Object.entries(TOWN)) { const m = ms.get(k); if (!m) throw new Error('คลังท่าเรือขาด ' + k); if (o.sway) m.sway = o.sway; await def(k, label, 'town', m, o); }

  const fac = await pic('tex/facade.webp'), e = 0.012;
  for (const [k, [label, n]] of Object.entries(FACE)) {
    const m = cube(), g = m.geo;
    for (let v = 0; v < g.pos.length / 3; v++) { const x = g.pos[v * 3] + 0.5, y = 1 - g.pos[v * 3 + 1], front = g.nrm[v * 3 + 2] > 0.5; g.uv[v * 2] = (n % 3 + (front ? lerp(e, 1 - e, x) : 0.03)) / 3; g.uv[v * 2 + 1] = (Math.floor(n / 3) + (front ? lerp(e, 1 - e, y) : 0.03)) / 3; g.pos[v * 3 + 2] *= 0.1; }
    m.bounds = boundsOf(g.pos); await def('f_' + k, label, 'town', skin(m, fac, null, { rough: 0.62, ...(k === 'lit' ? { em: [0.12, 0.07, 0.02] } : {}) }), { role: 'deco', col: 'none' });
  }
  await def('lamp', 'โคมไฟผนัง', 'town', boxes([[[0.9, 0.08, 0.22], [0, 0.05, 0]], [[0.8, 0.05, 0.14], [0, 0, 0]]]), { role: 'deco', col: 'none', tint: '#fff0d0', glow: 2.5, light: { c: '#ffe2b0', i: 16, r: 11 } });

  // สนาม
  for (const k in LET) await def('let_' + k, 'ป้าย ' + k.toUpperCase(), 'arena', boxes(LET[k].map(([x, z, w, d]) => [[w, 0.012, d], [x, 0, z]])), { role: 'deco', col: 'none', tint: '#f2c230', rough: 0.8 });
  for (const [k, label, tint] of [['blue', 'จุดเกิดหน่วยจู่โจม', '#4a90e8'], ['red', 'จุดเกิดแก๊ง', '#f0862e']]) await def('spawn_' + k, label, 'arena', join(triOf(disc(), [1.5, 0.06, 1.5], [0, 0, 0]), triOf(cube(), [0.22, 0.05, 0.7], [0, 0.06, 0.1]), triOf(cube(), [0.6, 0.05, 0.22], [0, 0.06, 0.4])), { role: 'deco', col: 'none', zone: true, fps: k, tint, glow: 0.8 });
  await def('site', 'จุดวางระเบิด', 'arena', cube(), { role: 'deco', col: 'none', zone: true, fps: 'site', tint: '#f2c230', rough: 1 });
  await def('clip', 'กำแพงล่องหน', 'arena', cube(), { zone: true, clip: true, tint: '#c98af0', rough: 1 });

  // ปืน รอยกระสุน แสงปากกระบอก
  const guns = buildModels(parseGLB(buf('guns')), { kit: true }); for (const m of guns.values()) await up(m);
  const fan = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 6.28319, (i + 1) / n * 6.28319, i));
  const hole = shape(fan(8, (a, b) => [0, 0, 0, Math.cos(a) * 0.026, Math.sin(a) * 0.026, 0, Math.cos(b) * 0.026, Math.sin(b) * 0.026, 0])); Object.assign(hole.geo.parts[0].mat, { base: [0.03, 0.03, 0.03, 1], rough: 1 }); guns.set('hole', await up(hole));
  const star = shape([...fan(7, (a, _, i) => { const L = i % 2 ? 0.09 : 0.17; return [Math.cos(a - 0.16) * 0.02, Math.sin(a - 0.16) * 0.02, 0, Math.cos(a + 0.16) * 0.02, Math.sin(a + 0.16) * 0.02, 0, Math.cos(a) * L, Math.sin(a) * L, -0.05]; }), [-0.03, -0.03, -0.01, 0.03, -0.03, -0.01, 0, 0.04, -0.24], [0.03, 0.03, -0.01, -0.03, 0.03, -0.01, 0, -0.04, -0.24]]); star.geo.parts[0].mat.two = true; guns.set('flash', await up(star));
  return guns;
}
