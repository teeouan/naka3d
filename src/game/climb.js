// ฉากตัวอย่าง "ลานตู้สินค้า": วิ่งข้ามแบริเออร์ ราว และกระสอบทราย แล้วปีนบันไดลิงขึ้นยอดกองตู้ · ท่าจาก Ajian Motion (ข้อมูลท่า MIT)
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { topOf } from './park.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
const BOX = 2.59, TINT = ['#b4532f', '#2f6f86', '#c79a34', '#4f7a4a', '#8a3b46', '#59646e'];
/** จุดที่บอททดสอบเดินตาม: [z, สิ่งที่ต้องทำ] */
export const ROUTE = [[20, 'vault'], [15.6, 'vault'], [11.4, 'vault'], [5.25, 'climb'], [1.2, 'vault'], [-2.05, 'climb'], [-5.4, 'vault'], [-8.3, 'goal']];
export function climbScene() {
  const T = new Terrain(200, 161), E = [], r = rng(33), hyp = Math.hypot;
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 100, z = k * T.cell - 100, d = hyp(x * 1.25, z * 0.85), o = k * T.res + i, h = 3 + smooth(34, 66, d) * (fbm(x * 0.024 + 5, z * 0.024 + 1, 4) - 0.3) * 18; T.h[o] = lerp(h, -5, smooth(80, 97, hyp(x, z))); T.paint[o * 4] = 255 * clamp(smooth(31, 27, d + (fbm(x * 0.2, z * 0.2, 2) - 0.5) * 5)) * 0.8; } T.touch();
  const Y = 3.1, at = (k, x, y, z, ry = 0, o = {}) => { const e = { k, p: [x, Y + y, z], rot: [0, ry, 0], ...o }; E.push(e); return e; }; let n = 0; const box = (x, y, z, ry, o) => at('container', x, y, z, ry, { color: TINT[n++ % TINT.length], ...o });
  at('b_concrete', 0, -0.5, 8, 0, { s: [24, 0.5, 46], name: 'ลานปูน' }); at('start', 0, 0, 27, 180, { hp: 8, char: { ...PRESETS.kla[2], vault: 1 } });
  // ทางวิ่ง: แบริเออร์ ราวกันตก กระสอบทราย
  for (const x of [-2, 0, 2]) at('barrier', x, 0, 20); for (const x of [-2, 0, 2]) at('rail', x, 0, 15.6); at('sandbag', 0, 0, 11.4, 0, { s: [1.5, 0.94, 1] });
  for (const [x, z, a] of [[-4.9, 21.5, 0], [4.9, 18.5, 0], [-4.9, 14.2, 0], [4.9, 11.3, 0]]) box(x, 0, z, a); box(-4.9, BOX, 14.2, 0); box(7.7, 0, 17, 0);
  // กองตู้สองชั้น ปีนทีละชั้น
  for (const z of [4, 1.55, -0.9]) box(0, 0, z, 90); for (const z of [-3.35, -5.8, -8.25]) { box(0, 0, z, 90); box(0, BOX, z, 90); } const up = (y, z) => at('ladder_m', 0, y, z, 0, { s: [1, BOX / topOf(11), 1] }); up(0, 5.27); up(BOX, -2.08);
  for (const x of [-2, 0, 2]) { at('rail', x, BOX, 1.2); at('rail', x, BOX * 2, -5.4); } at('gate', 0, BOX * 2, -8.3, 0, { s: [0.9, 0.9, 0.9] });
  for (const [y, z] of [[0, 22.4], [0, 17.6], [0, 13.4], [0, 8.6], [BOX, 3.4], [BOX * 2, -3.6]]) at('gem', 0, y + 0.35, z);
  // ของรอบลาน
  at('crane', 13, -0.1, -19, 0); at('forklift', -8.6, 0, 8.6, 150); at('truck', 9.6, 0, 1.6, 8); for (const [x, z] of [[-3.3, 24.6], [-3.9, 25.2], [-3.1, 25.6]]) at('drum', x, 0, z, r() * 360); for (const [x, y, z] of [[3.6, 0, 24.6], [4.7, 0, 24.8], [4.1, 1, 24.7]]) at('crate', x, y, z, r() * 20 - 10); at('sacks', -6.8, 0, 3.4, 30); at('barrier', -8, 0, 18, 90); for (const [x, z] of [[3.3, 8.9], [3.4, 17.4], [3.3, 22.6]]) at('post_lantern', x, 0, z, -90);
  // คนในลานใช้ท่าจากคลังท่าเคลื่อนไหว
  for (const [k, id, x, z, ry, name] of [['phupha', 'aj_move_shift', -2.9, 22.9, 60, 'หัวหน้ากะ'], ['rin', 'aj_balance_kneeobserve', 2.9, 13.3, -70, 'คนดูราว'], ['yod', 'aj_bench_roll', -3.4, 6.9, 40, 'คนเช็กของ']]) { const c = PRESETS[k]; at('char', x, 0, z, ry, { name, role: 'deco', hp: c[3], char: { ...c[2], mv: { idle: 'lib:s:' + id } } }); } at('box_large', -2.9, 0, 7.5, 40);
  at('zone', 0, 0, 26, 0, { name: 'คำแนะนำ', script: [{ on: 'start', do: [{ a: 'wait', n: 0.6 }, { a: 'say', x: 'วิ่งเข้าหาของเตี้ยแล้วกดกระโดดเพื่อข้าม\nที่บันไดกดใช้ แล้วเดินหน้าขึ้นไป', n: 4 }] }] });
  const taken = []; let m = 0; for (let i = 0; i < 2600 && m < 86; i++) { const x = r() * 156 - 78, z = r() * 156 - 78, d = hyp(x * 1.25, z * 0.85), q = r(); if (d < 36 || hyp(x, z) > 77 || T.height(x, z) < 1.5 || T.normal(x, z)[1] < 0.84 || (Math.abs(x - 13) < 19 && Math.abs(z + 19) < 11)) continue; const k = q < 0.25 ? 'wc_bush' : q < 0.55 ? 'wc_oak' : q < 0.8 ? 'wc_tall' : 'wc_gold', w = k === 'wc_bush' ? 1 : 2.8; if (taken.some((t) => hyp(x - t[0], z - t[1]) < t[2] + w)) continue; const s = 0.95 + r() * 0.6; E.push({ k, p: [x, T.height(x, z) - 0.05, z], rot: [0, r() * 360, 0], s: [s, s, s] }); taken.push([x, z, w]); m++; }
  return { naka: 1, name: 'ลานตู้สินค้า', env: { hour: 8.4, clouds: 0.4, fog: 0.8, wind: 0.7, exposure: 1.05, cycle: 0 }, ents: E.map((e) => JSON.parse(JSON.stringify(e))), terrain: T.save() };
}
