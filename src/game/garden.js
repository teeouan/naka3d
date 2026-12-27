// ฉากตัวอย่าง "สวนริมน้ำ": บึงบัว ทางเดินรอบบึง และพรรณไม้เมืองร้อน
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
const hyp = Math.hypot, POND = [0, -4], one = (s) => [s, s, s];
/** ระยะจากขอบบึง: ลบ = ในน้ำ */
const pond = (x, z) => hyp((x - POND[0]) / 1.35, z - POND[1]) - 13 + (fbm(x * 0.09 + 4, z * 0.09, 3) - 0.5) * 7;
export function gardenScene() {
  const T = new Terrain(200, 161), E = [], r = rng(42);
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) {
    const x = i * T.cell - 100, z = k * T.cell - 100, d = pond(x, z), o = k * T.res + i, far = smooth(34, 80, hyp(x, z));
    let h = lerp(-1.5, 1.1, smooth(-5, 3.2, d)) + (fbm(x * 0.05, z * 0.05, 3) - 0.45) * lerp(0.5, 9, far) * smooth(0, 6, d); T.h[o] = lerp(h, -5, smooth(84, 98, hyp(x, z)));
    const ring = Math.abs(d - 5.2), south = z > 8 ? Math.abs(x - Math.sin(z * 0.13) * 1.6) : 9; T.paint[o * 4] = 255 * clamp(Math.max(smooth(1.5, 0.7, ring), z < 44 ? smooth(1.6, 0.8, south) : 0) * 0.95);
  } T.touch();
  const at = (k, x, z, o = {}) => { const e = { k, p: [x, (o.y ?? T.height(x, z)) + (o.dy || 0), z], rot: [0, o.ry ?? r() * 360, 0], ...o }; delete e.y; delete e.dy; delete e.ry; E.push(e); return e; };
  at('start', 0, 34, { ry: 180 });
  // ต้นหลักรอบบึง
  for (const [k, x, z, s] of [['banyan', -27, -14, 1.15], ['bodhi', 27, -20, 1], ['poinciana', 24, 9, 1], ['palash', -23, 12, 1], ['mango', 10, -30, 1], ['mangrove', -12, -19.5, 0.9], ['mangrove', 17, -13, 0.8]]) at(k, x, z, { s: one(s), dy: -0.08 });
  // บัวในบึง เผือกและปักษาสวรรค์ริมตลิ่ง
  for (let i = 0, n = 0; i < 400 && n < 26; i++) { const x = r() * 44 - 22, z = r() * 34 - 21, d = pond(x, z); if (d > -1.4 || d < -9) continue; if (E.some((e) => e.k === 'lotus' && hyp(e.p[0] - x, e.p[2] - z) < 1.9)) continue; at('lotus', x, z, { y: -0.12, s: one(0.8 + r() * 0.5) }); n++; }
  const free = (x, z, w) => !E.some((e) => e.k !== 'lotus' && hyp(e.p[0] - x, e.p[2] - z) < w);
  for (let i = 0, n = 0; i < 1500 && n < 46; i++) { const x = r() * 60 - 30, z = r() * 52 - 30, d = pond(x, z); if (d < 1.1 || d > 3.2 || (Math.abs(x) < 4 && z > 6) || !free(x, z, 1.5)) continue; at(['taro', 'strelitzia', 'monstera', 'taro', 'canepalm'][n % 5], x, z, { s: one(0.75 + r() * 0.5) }); n++; }
  // ดงรอบนอก
  const wide = { coconut: 5, banana: 3, canepalm: 4, hibiscus: 2.4, sugarcane: 3, mango: 9, poinciana: 9, palash: 7 }, K = Object.keys(wide);
  for (let i = 0, n = 0; i < 3000 && n < 96; i++) { const x = r() * 130 - 65, z = r() * 130 - 65, d = pond(x, z), q = r(); if (d < 8 || T.height(x, z) < 0.6 || (Math.abs(x) < 5 && z > 6 && z < 48)) continue; const k = q < 0.3 ? 'coconut' : q < 0.5 ? 'banana' : q < 0.62 ? 'hibiscus' : q < 0.72 ? 'canepalm' : q < 0.8 ? 'sugarcane' : K[5 + Math.floor(r() * 3)]; if (!free(x, z, wide[k])) continue; at(k, x, z, { s: one(0.8 + r() * 0.4), dy: -0.05 }); n++; }
  // คนเฝ้าสวน ม้านั่ง และโคม
  at('bench', 6.2, 14.5, { ry: 200 }); at('bench', -7, 14.2, { ry: 160 }); for (const [x, z] of [[-3.4, 22], [3.4, 29], [10.5, 14.6], [-10.5, 14.6]]) at('post_lantern', x, z); at('building_well_blue', -13, 20, { ry: 40 });
  const [, , c, hp] = PRESETS.villager; at('char', 3.4, 17.4, { ry: 0, name: 'ลุงชม', role: 'npc', hp: hp + 3, char: { ...c, ai: 'stand', talk: 'บึงนี้ขุดมาแต่รุ่นปู่ เดินรอบบึงแล้วจะเห็นไทรต้นใหญ่ทางซ้าย\nถ้าอยากได้ร่ม ใต้ต้นหางนกยูงเย็นที่สุด' } });
  return { naka: 1, name: 'สวนริมน้ำ', env: { hour: 9.2, clouds: 0.4, fog: 0.8, wind: 1, exposure: 1, cycle: 0 }, ents: E, terrain: T.save() };
}
