// ฉากตัวอย่าง "ทุ่งอสูร": สัตว์ทุกตัวสร้างจากสูตรตอนเปิดฉาก ไม่มีไฟล์โมเดล · ปราบครบแล้วชนะ
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
/** [สูตร, x, z, หันหน้า, ขนาด] */
export const HERD = [['jelly', -4.5, 13, 30], ['jelly', 3.5, 11, -20, 0.8], ['moth', 9, 5, 250], ['raptor', -11, 3, 60], ['raptor', -14, -0.5, 80, 0.88], ['crab', 14, -6, 260], ['sting', -16, -14, 50, 1.1], ['clock', 5, -13, 330, 1.1], ['boulder', -4, -23, 20], ['drake', 9, -31, 340, 1.15]];
export function wildScene() {
  const T = new Terrain(200, 161), E = [], r = rng(77), hyp = Math.hypot, path = (z) => Math.sin(z * 0.09) * 4;
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 100, z = k * T.cell - 100, d = hyp(x, z + 6), o = k * T.res + i, h = 3 + (fbm(x * 0.05 + 3, z * 0.05 + 8, 3) - 0.5) * 1.6 + smooth(36, 62, d) * (fbm(x * 0.024 + 1, z * 0.024 + 6, 4) - 0.28) * 24; T.h[o] = lerp(h, -5, smooth(80, 97, hyp(x, z))); const n = fbm(x * 0.2, z * 0.2, 2) - 0.5; T.paint[o * 4] = 255 * clamp(Math.max(smooth(2.6, 1.2, Math.abs(x - path(z)) + n * 1.6) * smooth(-34, -26, z) * smooth(34, 26, z), smooth(9, 6, hyp(x - 7, z + 30) + n * 4)) * 0.9); } T.touch();
  const at = (k, x, z, ry = 0, o = {}) => { const e = { k, p: [x, T.height(x, z) + (o.dy || 0), z], rot: [0, ry, 0], ...o }; delete e.dy; E.push(e); return e; }, one = (s) => [s, s, s];
  at('start', path(25), 25, 180, { hp: 14, char: PRESETS.kla[2] });
  for (const [k, x, z, ry, s = 1] of HERD) { const [name, role, c, hp] = PRESETS['z_' + k]; at('char', x, z, ry, { name, role, hp: Math.round(hp * s), s: one(s), char: c }); }
  at('zone', path(23), 23, 0, { name: 'คำแนะนำ', script: [{ on: 'start', do: [{ a: 'wait', n: 0.6 }, { a: 'say', x: `ปราบอสูรให้ครบ ${HERD.length} ตัว กด G เพื่อลองเล่นเป็นอสูร`, n: 6 }] }, { on: 'var', v: 'ศัตรูที่ปราบ', op: '>=', n: HERD.length, once: true, do: [{ a: 'wait', n: 1.6 }, { a: 'win', x: 'ทุ่งนี้สงบแล้ว' }] }] });
  const taken = E.map((e) => [e.p[0], e.p[2], 4]); let n = 0; for (let i = 0; i < 3000 && n < 120; i++) { const x = r() * 150 - 75, z = r() * 150 - 75, d = hyp(x, z + 6), q = r(), rock = q > 0.84; if (d > 74 || (d < 27 && !rock && q > 0.1) || T.height(x, z) < 1.4 || T.normal(x, z)[1] < 0.82 || Math.abs(x - path(z)) < 4 || hyp(x - 7, z + 30) < 10) continue; const k = rock ? 'rock_single_C' : q < 0.3 ? 'wc_bush' : q < 0.56 ? 'wc_oak' : q < 0.74 ? 'wc_tall' : 'wc_gold', w = rock || k === 'wc_bush' ? 1.6 : 4.4; if (taken.some((t) => hyp(x - t[0], z - t[1]) < t[2] + w * 0.6)) continue; at(k, x, z, r() * 360, { dy: -0.05, s: one((rock ? 1.3 : k === 'wc_bush' ? 0.8 : 0.95) + r() * 0.7) }); taken.push([x, z, w * 0.6]); n++; }
  return { naka: 1, name: 'ทุ่งอสูร', env: { hour: 16.6, clouds: 0.5, fog: 0.9, wind: 1, exposure: 1.05, cycle: 0, paint: 0.5 }, ents: E.map((e) => JSON.parse(JSON.stringify(e))), terrain: T.save() };
}
