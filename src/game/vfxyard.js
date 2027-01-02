// ฉากตัวอย่าง "ลานเอฟเฟกต์": เดินเข้าใกล้แท่นแล้วเอฟเฟกต์ทำงานพร้อมเสียงที่ทำจากตัวเลขล้วน
import { Terrain } from '../engine/terrain.js';
import { FXS, FX_IDS as ALL } from '../fx/names.js';
const FX_IDS = ALL.filter((k) => !FXS[k].sheet); // รอยฟันมีลานของตัวเองใน blade.js
import { roll } from '../sound/zz.js';
import { PRESETS } from './cast.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
export const SND = { z_boom: { n: 'ระเบิดใหญ่', v: roll('boom', 11) }, z_slash: { n: 'ฟันฉับ', v: roll('laser', 5) }, z_zap: { n: 'ไฟฟ้าลั่น', v: roll('laser', 23) }, z_puff: { n: 'ปุย', v: roll('jump', 8) }, z_hit: { n: 'โดนเต็ม', v: roll('hit', 4) }, z_magic: { n: 'เวทก่อตัว', v: roll('magic', 9) } };
const WITH = { burst: 'z_boom', air: 'z_boom', blast: 'z_boom', slash: 'z_slash', cross: 'z_slash', hit: 'z_hit', zap: 'z_zap', puff: 'z_puff', land: 'z_puff', hop: 'z_puff', shield: 'z_magic', paper: 'z_puff' };
export function vfxScene() {
  const T = new Terrain(160, 129), E = [], r = rng(12), Y = 3, hyp = Math.hypot, at = (k, x, z, ry = 0, o = {}) => { const { dy = 0, ...q } = o; E.push({ k, p: [x, Y + dy, z], rot: [0, ry, 0], ...q }); };
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 80, z = k * T.cell - 80, d = hyp(x, z * 0.95), o = k * T.res + i; T.h[o] = lerp(Y + smooth(27, 50, d) * (fbm(x * 0.03 + 3, z * 0.03, 4) - 0.25) * 13, -5, smooth(62, 76, hyp(x, z))); T.paint[o * 4] = 255 * clamp(smooth(25, 21, d + (fbm(x * 0.2, z * 0.2, 2) - 0.5) * 6)) * 0.9; }
  T.touch(); at('start', 0, 21, 180, { hp: 8, char: { ...PRESETS.kla[2] } });
  FX_IDS.forEach((id, i) => { const x = ((i % 5) - 2) * 6.4, z = 12 - Math.floor(i / 5) * 7.6, S = FXS[id], fx = 'f_' + id, on = [{ a: 'fxset', to: fx, m: 'on' }]; if (WITH[id]) on.push({ a: 'sound', s: WITH[id] }); at('cyl', x, z, 0, { s: [2.3, 0.16, 2.3], color: '#6d6a63', rough: 0.9, name: 'แท่น ' + S.n, script: S.run ? [{ on: 'touch', r: 2.8, do: [{ a: 'say', x: S.n, n: 1.4 }] }] : [{ on: 'touch', r: 2.8, do: [...on, { a: 'say', x: S.n, n: 1.4 }] }, { on: 'timer', n: 5 + (i % 4), d: 1 + i * 0.3, do: [{ a: 'fxset', to: fx, m: 'on' }] }] }); at('fx_' + id, x, z, ['torch', 'jet'].includes(id) ? 90 : 0, { dy: 0.16, u: fx, fx: { m: S.run ? 'loop' : 'call' } }); });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) at('post_lantern', s * 17, 14 - i * 8.6, s > 0 ? 180 : 0); at('gate', 0, -17.5, 0); for (const [x, z] of [[-9.6, 8.2], [9.6, 0.6], [0, -7.4]]) at('gem', x, z, 0, { dy: 0.3 });
  for (let i = 0, n = 0; i < 900 && n < 60; i++) { const x = r() * 120 - 60, z = r() * 120 - 60, d = hyp(x, z); if (d < 29 || d > 60 || T.normal(x, z)[1] < 0.84 || T.height(x, z) < 1.5) continue; const s = 0.9 + r() * 0.6; E.push({ k: r() < 0.6 ? 'tree_single_A' : 'tree_single_B', p: [x, T.height(x, z) - 0.05, z], rot: [0, r() * 360, 0], s: [s, s, s] }); n++; }
  return { naka: 1, name: 'ลานเอฟเฟกต์', env: { hour: 18.5, clouds: 0.5, fog: 0.7, wind: 0.8, exposure: 1.05, cycle: 0, dof: 0.4, tone: 1 }, snds: SND, ents: E, terrain: T.save() };
}
