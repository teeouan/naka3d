// ฉากตัวอย่าง "ตรอกคนทำงาน": ทุกคนทำงานของตัวเองต่อเนื่อง ของในมือขยับจริง และผู้เล่นลองทำเองได้ · ท่าและของประกอบจาก Ajian Motion (ข้อมูลท่า MIT)
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { SEQS } from './seqs.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
const A = (...l) => l.map((x) => 'lib:s:aj_' + x), Y = 3;
/** [ตัวละคร, ชื่อ, ชุดท่า, x, z, มุม] */
export const WORKERS = [
  ['nuan', 'คนชงกาแฟ', SEQS.barista[1], -4.6, 11, 90], ['mung', 'เจ้าของร้าน', SEQS.shopkeep[1], -4.6, 6, 90], ['yaibua', 'คนทำเครป', A('shop_crepeflip', 'shop_softserve'), -4.6, 1, 90], ['rin', 'คนวาดรูป', A('porch_paintsky'), -4.6, -4, 90],
  ['singh', 'ช่างตีเหล็ก', SEQS.smith[1], 4.6, 11, -90], ['phupha', 'ช่างปั้นหม้อ', A('machine_potthrow'), 4.6, 6, -90], ['thian', 'คนสวน', SEQS.garden[1], 4.6, 1, -90], ['akki', 'นักดนตรี', A('festival_keys'), 4.6, -4, -90],
  ['yod', 'คนเดินผ่านประตู', SEQS.door[1], -5.5, -14, 90], ['tarn', 'คนยกลัง', SEQS.crate[1], 5.2, -11.5, -40], ['ngao', 'คนหลบหลังกำแพง', SEQS.hide[1], 9.5, -18.5, -90], ['muk', 'คนหยิบส้ม', SEQS.drawer[1], -6.2, -19.6, 60],
];
/** จุดที่ผู้เล่นกดใช้แล้วทำเอง */
export const TRY = [['ดริปกาแฟ', A('shop_pourover'), -1.9, 13.6], ['เป่าฟองสบู่', A('town_blowbubbles', 'town_thankfulbow'), 1.9, 13.6], ['เล่นแอคคอร์เดียน', SEQS.show[1], 0, -8.6]];
export function workScene() {
  const T = new Terrain(160, 129), E = [], r = rng(21), hyp = Math.hypot, at = (k, x, z, ry = 0, o = {}) => { const { dy = 0, ...q } = o; E.push({ k, p: [x, Y + dy, z], rot: [0, ry, 0], ...q }); };
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 80, z = k * T.cell - 80, d = hyp(x * 1.1, (z + 3) * 0.85), o = k * T.res + i, road = Math.abs(x + Math.sin(z * 0.12) * 0.5) - 2.9; T.h[o] = lerp(Y + smooth(29, 52, d) * (fbm(x * 0.03 + 8, z * 0.03 + 2, 4) - 0.22) * 15, -5, smooth(62, 76, hyp(x, z))); const way = Math.max(z < 22 ? smooth(0.7, -0.5, road + (fbm(x * 0.5, z * 0.5, 2) - 0.5) * 1.4) : 0, smooth(13, 10, hyp(x, z + 15.5) + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 4)); let spot = 0; for (const w of WORKERS) if (w[4] > -8) spot = Math.max(spot, smooth(2.5, 1.7, hyp(x - w[3] * 0.93, z - w[4]))); T.paint[o * 4] = 255 * clamp(Math.max(way, spot)) * 0.9; }
  T.touch(); at('start', 0, 18, 180, { hp: 8, u: 'pl', char: { ...PRESETS.kla[2] } });
  for (const [k, name, x, px, pz, ry] of WORKERS) { const c = PRESETS[k]; at('char', px, pz, ry, { name, role: 'deco', hp: c[3], char: { ...c[2] }, script: [{ on: 'start', do: [{ a: 'seq', to: 'self', x, m: 'loop' }] }] }); }
  TRY.forEach(([t, x, px, pz]) => at('cyl', px, pz, 0, { s: [2.7, 0.02, 2.7], color: '#d8b25a', rough: 0.7, role: 'deco', name: 'จุดลองทำ ' + t, script: [{ on: 'use', label: t, r: 0.9, do: [{ a: 'seq', to: 'pl', x, m: 'once' }] }] }));
  for (const [k, x, z, ry] of [['building_tavern_blue', -10.6, 12, 90], ['building_market_blue', -11.2, 3.8, 90], ['building_home_A_blue', -10, -4.6, 90], ['building_blacksmith_blue', 10.8, 12, -90], ['building_home_B_blue', 10.6, 4.6, -90], ['building_home_A_blue', 10.2, -3.4, -90], ['building_windmill_blue', 17, -9, -60]]) at(k, x, z, ry);
  for (const z of [14.6, 3.6, -6.8]) for (const s of [-1, 1]) at('post_lantern', s * 3.5, z, s > 0 ? 180 : 0); at('gate', 0, -24.5, 0); for (const [x, z] of [[0, 8.5], [0, 1.5], [0, -14]]) at('gem', x, z, 0, { dy: 0.3 });
  for (const [k, x, z, ry] of [['bench', -6.9, 8.6, 90], ['barrel_large', 7.2, 8.4, 0], ['crates_stacked', 7.6, -7.6, 20], ['wheelbarrow', 7.4, -1.6, 60], ['banner_blue', -7.4, 8.4, 90], ['bush_rose', -7.4, -7.6, 0], ['bush_rose', 7.4, 2.6, 40], ['bush_a', -12.5, -11, 0]]) at(k, x, z, ry);
  at('zone', 0, 17, 0, { name: 'คำแนะนำ', script: [{ on: 'start', do: [{ a: 'wait', n: 0.6 }, { a: 'say', x: 'ยืนบนแท่นสีทองแล้วกดใช้เพื่อลองทำเอง\nขยับตัวเมื่อไรก็เลิกทำ', n: 4 }] }] });
  for (let i = 0, n = 0; i < 1200 && n < 70; i++) { const x = r() * 128 - 64, z = r() * 128 - 64, d = hyp(x * 1.1, (z + 3) * 0.85); if (d < 30 || hyp(x, z) > 61 || T.normal(x, z)[1] < 0.84 || T.height(x, z) < 1.5 || (z > 18 && Math.abs(x) < 7)) continue; const s = 0.9 + r() * 0.5; E.push({ k: ['wc_oak', 'wc_tall', 'wc_gold', 'wc_sakura'][Math.floor(r() * 4)], p: [x, T.height(x, z) - 0.05, z], rot: [0, r() * 360, 0], s: [s, s, s] }); n++; }
  return { naka: 1, name: 'ตรอกคนทำงาน', env: { hour: 9.2, clouds: 0.4, fog: 0.7, wind: 0.6, exposure: 1.05, cycle: 0 }, ents: E.map((e) => JSON.parse(JSON.stringify(e))), terrain: T.save() };
}
