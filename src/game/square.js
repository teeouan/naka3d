// ฉากตัวอย่าง "จัตุรัสเมือง": ชาวเมืองและนักสู้ที่ปั้นด้วยโค้ดยืนประจำที่ เดินเล่น และคุยได้
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
const hyp = Math.hypot;
/** [แบบตัวละคร, x, z, หันหน้า, แก้บางส่วน] */
export const SPOTS = [['singh', 11.2, 1.5, 265], ['nuan', 9.6, 11.4, 235], ['mung', -7.4, 9.6, 130], ['yaibua', -3.4, 4.2, 150], ['thian', 3.6, 6.4, 200], ['tonhom', 1.2, 9.4, 200], ['yod', 4.2, 21, 180, { go: [-8, 0, 0] }], ['rin', -10.8, 0.5, 100, { ai: 'stand' }], ['akki', -8.2, -5.6, 60, { ai: 'stand' }], ['phupha', 6.8, -6.4, 320, { ai: 'stand' }]];
export function squareScene() {
  const T = new Terrain(200, 161), E = [], r = rng(41);
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) {
    const x = i * T.cell - 100, z = k * T.cell - 100, d = hyp(x, z), o = k * T.res + i, h = 3 + smooth(30, 62, d) * (fbm(x * 0.022 + 5, z * 0.022 + 2, 4) - 0.36) * 22 + (fbm(x * 0.07, z * 0.07, 2) - 0.5) * 0.5 * smooth(14, 26, d);
    T.h[o] = lerp(h, -5, smooth(80, 97, d)); const n = fbm(x * 0.22, z * 0.22, 2) - 0.5; T.paint[o * 4] = 255 * clamp(Math.max(smooth(14.5, 12.5, d + n * 2.4), z > 8 && z < 50 ? smooth(2.8, 1.6, Math.abs(x) + n) : 0) * 0.95);
  } T.touch();
  const at = (k, x, z, ry = 0, o = {}) => { const e = { k, p: [x, T.height(x, z) + (o.dy || 0), z], rot: [0, ry, 0], ...o }; delete e.dy; E.push(e); return e; }, one = (s) => [s, s, s];
  at('start', 0, 26, 180, { hp: 12, char: PRESETS.kla[2] }); at('building_well_blue', 0, 0);
  at('building_blacksmith_blue', 16.5, 1, 270); at('building_tavern_blue', 14.5, 14.5, 225); at('building_market_blue', -11.5, 12, 130); at('building_church_blue', 0, -17, 0); at('building_home_A_blue', -17, 1.5, 90); at('building_home_B_blue', -13.5, -11.5, 45); at('building_home_A_blue', 13, -12, 315); at('building_tower_A_blue', -10.5, 21, 160); at('building_tower_A_blue', 12, 23.5, 200); at('building_windmill_blue', 31, -14, 230, { dy: 1.5 });
  for (const [x, z] of [[4.8, 4.8], [-4.8, 4.8], [4.8, -4.8], [-4.8, -4.8], [3.4, 17], [-3.4, 17]]) at('post_lantern', x, z, r() * 360); at('bench', 5.6, 7.6, 215); at('bench', -5.8, -1.4, 80); at('campfire', 12, 4.6); at('target', 9.4, -8.8, 320); at('wheelbarrow', -9.4, 7.4, 60);
  for (const [k, x, z] of [['barrel_large', 12.6, -0.9], ['box_large', 11.6, 9.4], ['barrel_large', 12.2, 11], ['crates_stacked', -9, 13.6], ['box_large', -7.2, 12.2], ['barrel_large', -13.6, 7.6]]) at(k, x, z, r() * 360);
  for (const [k, x, z, ry, o] of SPOTS) { const [name, role, c, hp] = PRESETS[k]; at('char', x, z, ry, { name, role, hp, char: { ...c, ...o } }); }
  at('zone', 0, 24, 0, { name: 'คำแนะนำ', script: [{ on: 'start', do: [{ a: 'wait', n: 0.6 }, { a: 'say', x: 'เดินเข้าใกล้ชาวเมืองแล้วกด E เพื่อคุย กด G เพื่อเล่นเป็นตัวอื่น', n: 6 }] }] });
  const taken = E.map((e) => [e.p[0], e.p[2], /^b(?!e|a)/.test(e.k) ? 5.5 : 2.2]); let n = 0; for (let i = 0; i < 2400 && n < 95; i++) { const x = r() * 160 - 80, z = r() * 160 - 80, d = hyp(x, z), q = r(); if (d < 23 || d > 78 || T.height(x, z) < 1.6 || T.normal(x, z)[1] < 0.84 || (Math.abs(x) < 5 && z > 0 && z < 54) || fbm(x * 0.035 + 12, z * 0.035, 3) < 0.44) continue; const k = q < 0.24 ? 'wc_bush' : q < 0.55 ? 'wc_oak' : q < 0.76 ? 'wc_tall' : q < 0.87 ? 'wc_gold' : 'wc_sakura', w = k === 'wc_bush' ? 1.6 : 4.6; if (taken.some((t) => hyp(x - t[0], z - t[1]) < t[2] + w * 0.6)) continue; at(k, x, z, r() * 360, { dy: -0.05, s: one(k === 'wc_bush' ? 0.8 + r() * 0.7 : 0.95 + r() * 0.6) }); taken.push([x, z, w * 0.6]); n++; }
  return { naka: 1, name: 'จัตุรัสเมือง', env: { hour: 9.4, clouds: 0.6, fog: 0.8, wind: 1, exposure: 1, cycle: 0, paint: 0.7 }, ents: E, terrain: T.save() };
}
