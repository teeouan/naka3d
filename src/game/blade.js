// ฉากตัวอย่าง "ลานดาบห้าธาตุ": เลือกรอยฟันจากหุ่นห้าตัว แล้วลองกับศัตรูกลางลาน
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { CUTS } from '../fx/names.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
const LOOKS = { steel: ['#8d949c', '#3b4048'], fire: ['#a3361c', '#2c1a16'], ice: ['#5f93b8', '#dfe9f2'], volt: ['#5a4bb0', '#d8d2f2'], ghost: ['#2f7a52', '#1c2a22'] };
export function bladeScene() {
  const T = new Terrain(140, 113), E = [], r = rng(21), Y = 3, hyp = Math.hypot, at = (k, x, z, ry = 0, o = {}) => { const { dy = 0, ...q } = o; E.push({ k, p: [x, Y + dy, z], rot: [0, ry, 0], ...q }); };
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 70, z = k * T.cell - 70, d = hyp(x, z), o = k * T.res + i; T.h[o] = lerp(Y + smooth(23, 44, d) * (fbm(x * 0.03 + 7, z * 0.03, 4) - 0.25) * 12, -5, smooth(54, 67, d)); T.paint[o * 4] = 255 * clamp(smooth(20, 16, d + (fbm(x * 0.2, z * 0.2, 2) - 0.5) * 5)) * 0.9; }
  T.touch(); const knight = PRESETS.knight[2], who = (k) => ({ ...knight, r: 'sword', c: { ...knight.c, main: LOOKS[k][0], alt: LOOKS[k][1] }, cut: k });
  at('start', 0, 16, 180, { hp: 12, char: { ...who('steel'), talk: '' } });
  Object.keys(CUTS).forEach((k, i) => { const x = (i - 2) * 3.4, z = 9.5 - Math.abs(i - 2) * 0.9; at('cyl', x, z, 0, { dy: -0.2, s: [1.7, 0.5, 1.7], color: '#8a857b', rough: 0.9, name: 'แท่น' + CUTS[k] }); at('char', x, z, 0, { dy: 0.3, role: 'deco', name: 'หุ่น' + CUTS[k], char: { ...who(k), talk: '' }, script: [{ on: 'use', label: 'ใช้รอยฟัน' + CUTS[k], r: 1.6, do: [{ a: 'become', to: 'self' }, { a: 'sound', s: 'magic' }, { a: 'fx', to: 'self', id: 'spin_' + k, s: 1.6, h: 0 }, { a: 'say', x: 'รอยฟัน' + CUTS[k], n: 2 }] }] }); });
  [['sk_war', -5, -3], ['sk_guard', 5, -3], ['sk_min', 0, -5], ['sk_min', -7, -9], ['sk_war', 7, -9], ['dark', 0, -13]].forEach(([k, x, z], i) => { const [name, role, c, hp, s = 1] = PRESETS[k]; at('char', x, z, 0, { name, role, hp: hp + 2, s: [s, s, s], char: { ...c, ai: i > 2 ? 'stand' : 'wander', see: 8, ...(k === 'dark' && { cut: 'fire' }) } }); });
  at('zone', 0, 16, 0, { name: 'คำแนะนำ', script: [{ on: 'start', do: [{ a: 'wait', n: 0.5 }, { a: 'say', x: 'เดินไปที่หุ่นแล้วกด E เพื่อเปลี่ยนธาตุ กดโจมตีค้างแล้วปล่อยคือหมุนฟัน', n: 6 }] }, { on: 'var', v: 'ศัตรูที่ปราบ', op: '>=', n: 6, once: true, do: [{ a: 'wait', n: 1.6 }, { a: 'win', x: 'ลานดาบเงียบลงแล้ว' }] }] });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.26; at('torch_lit', Math.sin(a) * 18.5, Math.cos(a) * 18.5, 0, { dy: 1.2 }); at('wall_half', Math.sin(a) * 19.6, Math.cos(a) * 19.6, a * 180 / Math.PI); }
  for (let i = 0, n = 0; i < 700 && n < 46; i++) { const x = r() * 104 - 52, z = r() * 104 - 52, d = hyp(x, z); if (d < 25 || d > 50 || T.normal(x, z)[1] < 0.84 || T.height(x, z) < 1.5) continue; const s = 0.9 + r() * 0.6; E.push({ k: r() < 0.6 ? 'tree_single_A' : 'tree_single_B', p: [x, T.height(x, z) - 0.05, z], rot: [0, r() * 360, 0], s: [s, s, s] }); n++; }
  return { naka: 1, name: 'ลานดาบห้าธาตุ', env: { hour: 18.9, clouds: 0.5, fog: 0.8, wind: 0.8, exposure: 1.05, cycle: 0 }, ents: E, terrain: T.save() };
}
