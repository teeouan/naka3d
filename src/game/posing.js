// ฉากตัวอย่าง "ลานเช้า": ตัวละครที่ปั้นด้วยโค้ดค้างท่านิ่งจากคลัง Karada Pose (CC0) คนละท่า
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
/** [ตัวละคร, ท่า, x, z, หันหน้า] */
export const POSED = [['yaibua', 'lib-3461', -4.2, 8.5, 60], ['rin', 'lib-3420', 4.2, 8.5, -20], ['phupha', 'lib-0117', -8.6, 6, 50], ['yod', 'lib-3150', 8.6, 6, -50], ['vela', 'lib-2536', -11, 0.5, 70], ['tarn', 'lib-2586', 11, 0.5, -60], ['kla', 'lib-0532', 0, 3.2, 0], ['akki', 'pose-2', -4.6, 1.6, 20], ['singh', 'pose-4', 4.6, 1.6, -20], ['nuan', 'lib-0297', -7.6, -5.5, 30], ['mung', 'lib-3440', 7.6, -5.5, -30], ['thian', 'lib-0008', 0, -4.5, 0], ['tonhom', 'lib-0326', 3.8, -9, -15], ['ngao', 'lib-3147', -3.8, -9, 15]];
export function poseScene() {
  const T = new Terrain(200, 161), E = [], r = rng(57), hyp = Math.hypot;
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 100, z = k * T.cell - 100, d = hyp(x, z), o = k * T.res + i, h = 3 + smooth(22, 60, d) * (fbm(x * 0.024 + 3, z * 0.024 + 8, 4) - 0.32) * 20; T.h[o] = lerp(h, -5, smooth(80, 97, d)); T.paint[o * 4] = 255 * clamp(smooth(16, 14, d + (fbm(x * 0.22, z * 0.22, 2) - 0.5) * 3)) * 0.85; } T.touch();
  const at = (k, x, z, ry = 0, o = {}) => { const e = { k, p: [x, T.height(x, z) + (o.dy || 0), z], rot: [0, ry, 0], ...o }; delete e.dy; E.push(e); return e; };
  at('start', 0, 17, 180, { hp: 12 }); for (const [k, id, x, z, ry] of POSED) { const [name, , c, hp] = PRESETS[k]; at('char', x, z, ry, { name, role: 'deco', hp, char: { ...c, mv: { idle: 'lib:k:' + id } } }); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39; at('post_lantern', Math.cos(a) * 15, Math.sin(a) * 15, r() * 360); }
  at('zone', 0, 16, 0, { name: 'คำแนะนำ', script: [{ on: 'start', do: [{ a: 'wait', n: 0.6 }, { a: 'say', x: 'ลานเช้า ทุกคนค้างท่าจากคลังท่านิ่ง 1,972 แบบ เดินดูรอบ ๆ ได้เลย', n: 6 }] }] });
  const taken = []; let n = 0; for (let i = 0; i < 2000 && n < 84; i++) { const x = r() * 150 - 75, z = r() * 150 - 75, d = hyp(x, z), q = r(); if (d < 21 || d > 76 || T.height(x, z) < 1.5 || T.normal(x, z)[1] < 0.84) continue; const k = q < 0.28 ? 'wc_bush' : q < 0.5 ? 'wc_oak' : q < 0.66 ? 'wc_tall' : 'wc_sakura', w = k === 'wc_bush' ? 1 : 2.8; if (taken.some((t) => hyp(x - t[0], z - t[1]) < t[2] + w)) continue; const s = 0.9 + r() * 0.6; at(k, x, z, r() * 360, { dy: -0.05, s: [s, s, s] }); taken.push([x, z, w]); n++; }
  return { naka: 1, name: 'ลานเช้า', env: { hour: 7.6, clouds: 0.45, fog: 0.9, wind: 0.8, exposure: 1.05, cycle: 0, paint: 0.6 }, ents: E.map((e) => JSON.parse(JSON.stringify(e))), terrain: T.save() };
}
