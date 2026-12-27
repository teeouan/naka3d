// ฉากลานเวท: แท่นหินกลมกลางทุ่ง ป่าสนในหมอก เนินรอบด้าน บึงน้ำทางขวา
import { Terrain } from '../engine/terrain.js';
import { fbm, smooth, lerp, rng } from '../engine/math.js';
import { HERO } from './data.js';
const POND = [27, -7, 8];
export function swarmScene() {
  const T = new Terrain(160, 161), r = rng(77), E = [], G = 2.4, half = 80; for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) {
    const x = i * T.cell - half, z = k * T.cell - half, d = Math.hypot(x, z), n = fbm(x * 0.05 + 3, z * 0.05 + 8, 3); let y = G + (n - 0.5) * 1.6 * smooth(9, 22, d) + smooth(30, 58, d) * (4 + n * 9); y = lerp(y, -2.2, smooth(POND[2] + 3, POND[2] - 2, Math.hypot(x - POND[0], z - POND[1]) + (n - 0.5) * 3)); const o = k * T.res + i; T.h[o] = y; T.paint[o * 4] = 255 * smooth(9.5, 7.2, d + (n - 0.5) * 4) * 0.8;
  } T.touch();
  const at = (k, x, z, o = {}) => E.push({ k, p: [x, (o.y ?? T.height(x, z)) + (o.dy || 0), z], rot: [0, o.ry ?? Math.round(r() * 360), 0], ...(o.s ? { s: o.s } : {}), ...(o.x || {}) });
  at('cyl', 0, 0, { y: G - 0.25, ry: 0, s: [11, 0.4, 11], x: { name: 'แท่นหิน', color: '#a39a84', rough: 0.85 } }); at('cyl', 0, 0, { y: G - 0.25, ry: 0, s: [8.6, 0.55, 8.6], x: { name: 'แท่นหินชั้นใน', color: '#c4baa0', rough: 0.8 } });
  E.push({ k: 'start', p: [0, G + 0.35, 0], rot: [0, 180, 0], hp: 20, char: HERO });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, x = Math.cos(a) * 8, z = Math.sin(a) * 8; at('cyl', x, z, { dy: -0.2, s: [0.8, i % 3 ? 2.6 : 1.3, 0.8], x: { name: 'เสาหินเก่า', color: '#9b937f', rough: 0.9 } }); }
  for (let i = 0; i < 190; i++) { const a = r() * 6.283, d = 33 + r() * 38, x = Math.cos(a) * d, z = Math.sin(a) * d; if (T.height(x, z) < 1.2) continue; const q = r(), s = 0.8 + r() * 0.6; at(q < 0.42 ? 'pine_a' : q < 0.82 ? 'pine_b' : 'rock_single_C', x, z, { dy: -0.08, s: [s, s, s] }); }
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 12 + r() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d; if (T.height(x, z) < 1.4) continue; const s = 0.5 + r() * 0.4; at(['fern', 'bush_a', 'rock_single_C'][(r() * 3) | 0], x, z, { dy: -0.06, s: [s, s, s] }); }
  return { naka: 1, name: 'ลานเวท', rules: { mode: 'swarm', min: 2 }, env: { hour: 7.4, clouds: 0.6, fog: 1.5, wind: 1.1, exposure: 1.05, cycle: 0 }, ents: E.map((e) => JSON.parse(JSON.stringify(e))), terrain: T.save() };
}
