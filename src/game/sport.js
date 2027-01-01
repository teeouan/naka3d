// ฉากตัวอย่าง "ลานกีฬา": ตัวละครที่ปั้นด้วยโค้ดเล่นท่าจากคลังกีฬา Booca (CC BY 4.0) · ท่าคู่วางสองตัวจุดเดียวกันด้วย .at
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
/** [ตัวละคร, ท่า, x, z, หันหน้า] */
export const SOLO = [['kla', 'tk_540', -9, 8, 20], ['yaibua', 'ta_pirouette', -4.5, 10, 10], ['yod', 'kf_schmetterling', 4.5, 10, -10], ['rin', 'ca_kompass', 9, 8, -20], ['akki', 'br_windmill', -11, 1, 40], ['phupha', 'mt_sprungknie', 11, 1, -40], ['vela', 'yo_krieger', -9, -7, 30], ['tarn', 'tu_flickflack', 9, -7, -30], ['mung', 'r4hh_running', 0, -10, 0]];
/** [ฝ่ายรุก, ฝ่ายรับ, ท่า, x, z, หันหน้า] */
export const DUO = [['singh', 'thian', 'uchimata', -4.2, 1, 30], ['kla', 'yod', 'ju_tomoe', 4.2, 1, -30]];
export function sportScene() {
  const T = new Terrain(200, 161), E = [], r = rng(91), hyp = Math.hypot;
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 100, z = k * T.cell - 100, d = hyp(x, z), o = k * T.res + i, h = 3 + smooth(24, 62, d) * (fbm(x * 0.022 + 9, z * 0.022 + 4, 4) - 0.34) * 22; T.h[o] = lerp(h, -5, smooth(80, 97, d)); T.paint[o * 4] = 255 * clamp(smooth(17, 15, d + (fbm(x * 0.2, z * 0.2, 2) - 0.5) * 2)) * 0.9; } T.touch();
  const at = (k, x, z, ry = 0, o = {}) => { const e = { k, p: [x, T.height(x, z) + (o.dy || 0), z], rot: [0, ry, 0], ...o }; delete e.dy; E.push(e); return e; }, who = (k, ref, x, z, ry) => { const [name, , c, hp] = PRESETS[k]; at('char', x, z, ry, { name, role: 'deco', hp, char: { ...c, mv: { idle: ref } } }); };
  at('start', 0, 19, 180, { hp: 12, char: { ...PRESETS.fighter[2], mv: { a0: 'lib:s:maegeri', a1: 'lib:s:mawashi', a2: 'lib:s:hakentritt', sp: 'lib:s:tk_540', cheer: 'lib:s:r4hh_running', taunt: 'lib:s:ca_ginga' } } });
  for (const [k, id, x, z, ry] of SOLO) who(k, 'lib:s:' + id, x, z, ry); for (const [a, b, id, x, z, ry] of DUO) { who(a, `lib:s:${id}.at`, x, z, ry); who(b, `lib:s:${id}_b.at`, x, z, ry); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.31; at('post_lantern', Math.cos(a) * 15.5, Math.sin(a) * 15.5, r() * 360); }
  at('zone', 0, 18, 0, { name: 'คำแนะนำ', script: [{ on: 'start', do: [{ a: 'wait', n: 0.6 }, { a: 'say', x: 'ลานกีฬา ทุกคนเล่นท่าจากคลัง Booca ลองกดโจมตีดูท่าเตะของคุณ', n: 6 }] }] });
  const taken = []; let n = 0; for (let i = 0; i < 2000 && n < 80; i++) { const x = r() * 150 - 75, z = r() * 150 - 75, d = hyp(x, z), q = r(); if (d < 23 || d > 76 || T.height(x, z) < 1.5 || T.normal(x, z)[1] < 0.84) continue; const k = q < 0.3 ? 'wc_bush' : q < 0.62 ? 'wc_oak' : q < 0.84 ? 'wc_tall' : 'wc_sakura', w = k === 'wc_bush' ? 1 : 2.8; if (taken.some((t) => hyp(x - t[0], z - t[1]) < t[2] + w)) continue; const s = 0.9 + r() * 0.6; at(k, x, z, r() * 360, { dy: -0.05, s: [s, s, s] }); taken.push([x, z, w]); n++; }
  return { naka: 1, name: 'ลานกีฬา', env: { hour: 9.2, clouds: 0.5, fog: 0.8, wind: 1, exposure: 1, cycle: 0, paint: 0.6 }, ents: E.map((e) => JSON.parse(JSON.stringify(e))), terrain: T.save() };
}
