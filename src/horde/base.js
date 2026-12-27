// ฉาก "ด่านหน้าผา": ฐานกลางแอ่งหิน รังแมงสี่ทิศ แก้ต่อใน editor ได้ทุกชิ้น
import { Terrain } from '../engine/terrain.js';
import { rng, smooth, lerp, fbm } from '../engine/math.js';
const G = 2.4, r3 = (v) => Math.round(v * 1000) / 1000;
export const NESTS = [[1, -30], [-29, -9], [29, -7], [-20, 23]];
export function baseScene() {
  const T = new Terrain(200, 161), E = [], R = rng(23), at = (k, x, z, ry = 0, o = {}) => { const { y = 0, ...q } = o; E.push({ k, p: [r3(x), r3(T.height(x, z) + y), r3(z)], rot: [0, ry, 0], ...q }); };
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) {
    const x = i * T.cell - 100, z = k * T.cell - 100, o = k * T.res + i, d = Math.hypot(x, z) + (fbm(x * 0.06 + 3, z * 0.06 + 8) - 0.5) * 9, up = smooth(37, 47, d);
    T.h[o] = G + up * (13 + fbm(x * 0.05, z * 0.05) * 9) + smooth(47, 90, d) * 8 + (1 - up) * smooth(17, 30, d) * (fbm(x * 0.12 + 5, z * 0.12) - 0.5) * 1.1; T.paint[o * 4 + (up > 0.12 ? 1 : 0)] = up > 0.12 ? 255 : 255 * lerp(1, 0.35, smooth(14, 32, d));
  } T.touch();
  // ฐานกลาง
  at('container', -8.5, 5.5, 0, { color: '#d9b48a' }); at('container', 8.6, 6.5, 0, { color: '#9fc4d8' }); at('container', 9.2, -1.8, 62, { color: '#e0a79a' }); at('container', -8.5, 5.5, 0, { y: 2.59, color: '#c7d6a0' }); at('truck', 0.5, 15.5, 90); at('forklift', -4.6, 11.5, 35);
  for (const [x, z, a] of [[-4.6, -5.5, 8], [0, -6.6, 0], [4.8, -5.7, -10], [-9.6, -1, 78], [-6.2, 14.6, -40]]) at('sandbag', x, z, a);
  for (const [x, z, a] of [[-12.5, -12, 25], [11, -13, -20], [-2.5, -16, 5], [16.5, 6, 80], [-15.5, 11, 60]]) at('barrier', x, z, a);
  for (const [x, z, s] of [[5.6, 9.6, 1.2], [6.9, 10.3, 1.2], [-13.5, -3, 1.3], [13.4, -9, 1.3], [3.6, -13.5, 1.2], [-6.5, -11.5, 1.2]]) at('crate', x, z, R() * 30, { s: [s, s, s] }); at('crate', 6.2, 9.9, 20, { y: 1.2 });
  for (const [x, z] of [[-5.8, 2], [-5.2, 2.6], [11.4, 3], [6.2, -9.8], [-14.6, 5.4], [2.6, 18.6]]) at('drum', x, z, 0, { color: ['#b5562f', '#3f6f9a', '#5d6a58'][Math.floor(R() * 3)] });
  at('supply', 3.2, 4.2, 15); at('ammo', 2.1, 5.3, 40); at('ammo', -2.8, 4.4, -20);
  for (const [x, z] of [[-3.8, 0.2], [5.4, 1.4], [-7, 17], [8, 13]]) { at('cyl', x, z, 0, { s: [0.14, 4.2, 0.14], color: '#3c4642', name: 'เสาไฟ' }); at('lamp', x, z, 0, { y: 4.2 }); }
  // ก้อนหินบังแนวรอบแอ่ง
  for (const [k, x, z, s] of [['rock_single_E', -17, -17, 1.5], ['rock_single_E', 18, -18, 1.6], ['rock_single_C', -22, 5, 1.8], ['rock_single_E', 21, 15, 1.5], ['rock_single_C', 8, 25, 1.7], ['rock_single_C', -8, -23, 1.5], ['rock_single_E', 12, -25, 1.2], ['rock_single_C', -10, 26, 1.5]]) at(k, x, z, R() * 360, { y: -0.1, s: [s, s, s] });
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, d = 24 + R() * 10, x = Math.cos(a) * d, z = Math.sin(a) * d; if (NESTS.some(([p, q]) => Math.hypot(x - p, z - q) < 5)) continue; const s = 0.8 + R() * 0.7; at(R() < 0.4 ? 'gnarl_a' : R() < 0.6 ? 'tree_dead_large' : 'mush_glow', x, z, R() * 360, { s: [s, s, s] }); }
  for (const [x, z] of NESTS) at('nest', x, z, R() * 360);
  at('start', 0, 2, 180); return { naka: 1, name: 'ด่านหน้าผา', rules: { mode: 'horde', waves: 5, mates: 2 }, env: { hour: 17.9, clouds: 0.5, fog: 1.3, wind: 1.2, exposure: 1.12, cycle: 0 }, ents: E, terrain: T.save() };
}
