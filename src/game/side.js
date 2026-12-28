// ฉากตัวอย่าง "ป่าซุ้มราก" เกมเดินข้าง: ทางเดินอยู่ที่ z = 0 ของที่เหลือเป็นฉากหลังสี่ระยะกับฉากหน้า
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { fbm, smooth, lerp, rng } from '../engine/math.js';
/** พื้นเดิน [x เริ่ม, x จบ, สูง] ช่องว่างระหว่างช่วงคือหลุมน้ำ ทั้งภาพและการชนมาจากรายการนี้ (ขอบต้องหารด้วย 1.25 ลงตัว = ช่องตาข่ายพื้น) */
export const FLOOR = [[-90, -38.75, 3], [-35, -20, 3], [-13.75, 1.25, 3.6], [1.25, 12.5, 4.8], [16.25, 27.5, 4.2], [37.5, 90, 3.4]];
/** ของที่เหยียบข้ามหลุม [ชนิด, x, y] */
export const STEPS = [['rope_bridge', -16.9, 3.25], ['plat', 29.6, 3.6]];
const PIT = -2.6, groundAt = (x) => FLOOR.find(([a, b]) => x >= a && x <= b)?.[2] ?? PIT;
/** ฉากหลังสี่ระยะ [z, ระยะห่างลำต้น, เล็กสุด, ใหญ่สุด, สั่นตำแหน่ง] */
export const PLANES = [[-64, 7, 1.5, 2.3, 3], [-44, 10, 1.5, 2.1, 4], [-27, 15, 1.4, 1.9, 5], [-14, 21, 0.95, 1.3, 6]];
export function sideScene() {
  const T = new Terrain(200, 161), E = [], r = rng(77);
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) {
    const x = i * T.cell - 100, z = k * T.cell - 100, o = k * T.res + i, back = 3.6 + (fbm(x * 0.05 + 4, z * 0.05 + 8, 3) - 0.4) * 5 * smooth(-7, -22, z) + smooth(-20, -80, z) * 2.4; let h = lerp(back, groundAt(x), smooth(-5.4, -3.6, z)); h = lerp(h, PIT, smooth(1.7, 3, z)); if (z > 9) h = lerp(PIT, -5, smooth(9, 40, z));
    T.h[o] = h; if (z > -2.2 && z < 1.6 && h > 1) T.paint[o * 4] = 255 * (0.55 + 0.4 * fbm(x * 0.4, z * 0.4, 2));
  } T.touch();
  const at = (k, x, z, ry = 0, o = {}) => { const e = { k, p: [x, o.y ?? T.height(x, z) + (o.dy || 0), z], rot: [0, ry, 0], ...o }; delete e.y; delete e.dy; E.push(e); return e; }, one = (s) => [s, s, s];
  at('start', -56, 0, 90, { hp: 8, char: PRESETS.kla[2] });
  // 1) ไกลไปใกล้: ลำต้นยักษ์ ระยะห่างไม่เท่ากัน ไม่มีแบบซ้ำติดกัน
  PLANES.forEach(([z, gap, a, b, jit], n) => { for (let x = -96 + r() * gap, i = 0; x < 96; x += gap * (0.7 + r() * 0.6), i++) { const s = a + r() * (b - a), q = z + (r() - 0.5) * jit; at((i + n) % 3 ? 'giant_a' : 'giant_b', x, q, r() * 360, { dy: -0.3, s: [s, s * 1.12, s] }); } });
  // บ้านบนลำต้นของตัวเอง
  for (const [x, z, y, s] of [[-46, -34, 9.5, 1.1], [-8, -36, 11, 1.2], [21, -33, 8.5, 1], [52, -35, 10, 1.15]]) { at('giant_a', x, z, 40, { dy: -0.3, s: [1.9, 1.15, 1.9] }); at('building_home_A_blue', x, z + 1.4, 12, { y: T.height(x, z) + y, s: one(s), color: '#d8c49a' }); }
  for (let x = -92; x < 92; x += 5 + r() * 6) at(r() < 0.5 ? 'bush_a' : 'fern', x, -9 - r() * 9, r() * 360, { dy: -0.1, s: one(1.5 + r() * 1.4) });
  // 2) ของใหญ่เป็นกรอบของแต่ละช่วง อยู่หลังทางเดิน
  for (const [x, s, ry] of [[-45, 1, 0], [-6, 1.15, 180], [44, 1.05, 0]]) at('root_gate', x, -2.6, ry, { dy: -0.2, s: one(s) });
  at('giant_a', -28.5, -5.2, 30, { dy: -0.3, s: [1.3, 1.1, 1.3] }); at('giant_b', 21, -5.4, 80, { dy: -0.3, s: [1.4, 1.1, 1.4] }); at('wc_tall', 7, -7, 60, { s: one(1.1) }); at('wc_oak', -53, -7.6, 10, { s: one(1.15) });
  // 3) เรื่องเล่าที่ขอบ: ศาล ม้านั่ง เห็ด ตะเกียง
  at('shrine', 23, -2, 0, { s: one(1.25) }); at('bench', -31, -1.9, 0); at('mush_glow', -33.4, -1.7, 0, { s: one(1.3) }); at('mush_glow', 9.8, -1.9, 90, { s: one(1.6) }); at('mush_glow', 40.2, -2, 40, { s: one(1.1) });
  for (const x of [-50.5, -22, 3.4, 18, 49]) at('post_lantern', x, -1.7, x % 2 ? 0 : 20);
  for (const [k, x, z] of [['rock_single_E', -11, -4.2], ['rock_single_C', 26, -2.6], ['rock_single_C', -37.9, -2.7]]) at(k, x, z, r() * 360);
  // 4) ทางข้าม ศัตรู ผลึก ประตู
  for (const [k, x, y] of STEPS) at(k, x, 0, 0, k === 'plat' ? { y, s: [3.6, 0.4, 2.2], move: [5.4, 0, 0], time: 3.4 } : { y, s: [1.12, 1, 1] });
  for (const [k, x, o] of [['blob', -28], ['imp', -4], ['blob', 6.5], ['sk_war', 21.5], ['blob', 45], ['imp', 52]]) { const [name, role, char, hp, s] = PRESETS[k]; at('char', x, 0, 270, { name, role, hp, char, ...(s ? { s: one(s) } : {}), ...o }); }
  for (const [x, y] of [[-47, 1], [-37, 2.6], [-16.9, 1.2], [1.2, 1.4], [14, 2.7], [32.4, 1.9], [48, 1]]) at('gem', x, 0, 0, { y: Math.max(3, groundAt(x)) + y - 0.5 }); at('gate', 60, 0, 55); at('heart', 25.4, 0);
  { const [name, role, c, hp] = PRESETS.thian; at('char', -52.6, -1.5, 40, { name, role, hp, char: { ...c, ai: 'stand', talk: 'ป่านี้เดินได้ทางเดียว\nเก็บผลึกให้ครบเจ็ดก้อน แล้วประตูท้ายป่าจะเปิด' } }); }
  at('zone', -56, 0, 0, { name: 'คำแนะนำ', script: [{ on: 'start', do: [{ a: 'wait', n: 0.6 }, { a: 'say', x: 'เดินซ้ายขวา กระโดดข้ามหลุม เก็บผลึกให้ครบ', n: 5 }] }] });
  // ผาหน้าทางเดินและผนังหลุม ตามรายการพื้นเดียวกับที่ใช้ชน
  FLOOR.forEach(([a, b, h], n) => { const w = b - a, m = Math.max(1, Math.round(w / 3.8)); for (let i = 0; i < m; i++) { const x = a + (i + 0.5) * w / m; if (Math.abs(x) < 78) at((i + n) % 3 === 1 ? 'cliff_b' : 'cliff_a', x, 1.75, 0, { y: h + 0.03, s: [w / m / 3.8, 1, 1] }); } const next = FLOOR[n + 1], prev = FLOOR[n - 1]; for (const [x, ry, gap] of [[b + 0.35, 90, next && next[0] > b + 1], [a - 0.35, 270, prev && prev[1] < a - 1]]) if (gap) for (const z of [0.1, -3.4]) at('cliff_a', x, z, ry, { y: h - 0.02 }); });
  FLOOR.slice(1).forEach(([a], n) => { const b = FLOOR[n][1], h = Math.min(FLOOR[n][2], FLOOR[n + 1][2]); if (a - b < 1) return; const m = Math.ceil((a - b + 1) / 3.8); for (let i = 0; i < m; i++) at(i % 2 ? 'cliff_b' : 'cliff_a', b - 0.5 + (i + 0.5) * (a - b + 1) / m, -3.7, 0, { y: h, color: '#7d8a86', s: [1.08, 1, 1] }); });
  // 5) ฉากหน้า: เงาเกือบดำ อยู่ต่ำกว่าทางเดินเท่านั้น จึงไม่บังตัวละคร
  for (let x = -70; x < 72; x += 7 + r() * 7) at(r() < 0.65 ? 'fern' : 'bush_a', x, 4.6 + r() * 0.9, r() * 360, { y: -0.35, color: '#1c3a34', s: one(1.1 + r() * 0.5) });
  return { naka: 1, name: 'ป่าซุ้มราก', env: { hour: 9.5, clouds: 0.3, fog: 1, wind: 1, exposure: 1, cycle: 0, paint: 0.6, side: 1 }, ents: E, terrain: T.save() };
}
