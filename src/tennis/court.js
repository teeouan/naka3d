// ฉากสนามเทนนิส: พื้น เส้น ตาข่าย อัฒจันทร์ แก้ต่อใน editor ได้ทุกชิ้น · กลางสนามอยู่ที่ x=0 z=0
import { Terrain } from '../engine/terrain.js';
import { rng, smooth, lerp, fbm } from '../engine/math.js';
import { COURT as C, SURF } from './data.js';
export const GY = 2.4, IN = 'พื้นในเส้น', OUT = 'พื้นรอบสนาม', STAND = 'อัฒจันทร์';
const r3 = (v) => Math.round(v * 1000) / 1000;
export function tennisScene(surf = 'hard') {
  const E = [], at = (k, x, y, z, o = {}) => E.push({ k, p: [r3(x), r3(GY + y), r3(z)], rot: [0, 0, 0], ...o }), slab = (x0, x1, z0, z1, top, h, color, o = {}) => at(o.k || 'cube', (x0 + x1) / 2, top - h, (z0 + z1) / 2, { s: [r3(x1 - x0), r3(h), r3(z1 - z0)], color, rough: 0.92, ...o, k: o.k || 'cube' }), S = SURF[surf];
  slab(-11, 11, -20, 26, -0.012, 0.5, S.c[1], { name: OUT }); slab(-C.D, C.D, -C.L, C.L, 0, 0.3, S.c[0], { name: IN });
  const ln = (x0, x1, z0, z1) => slab(x0, x1, z0, z1, 0.02, 0.06, '#f4f5ee', { name: 'เส้น' }), t = 0.075;
  for (const s of [-1, 1]) { ln(-C.D - t, C.D + t, s * C.L - t, s * C.L + t); ln(s * C.D - t, s * C.D + t, -C.L, C.L); ln(s * C.W - t, s * C.W + t, -C.L, C.L); ln(-C.W, C.W, s * C.SV - t, s * C.SV + t); ln(-t, t, s * C.L - 0.14 * (s + 1), s * C.L + 0.14 * (1 - s)); } ln(-t, t, -C.SV, C.SV);
  at('net', 0, 0, 0); for (const s of [-1, 1]) at('cyl', s * 6.4, 0, 0, { s: [0.12, 1.12, 0.12], color: '#20302c', rough: 0.4, name: 'เสาตาข่าย' });
  // เก้าอี้กรรมการ
  for (const [x, z] of [[-7.75, -0.4], [-7.75, 0.4], [-8.55, -0.4], [-8.55, 0.4]]) slab(x - 0.04, x + 0.04, z - 0.04, z + 0.04, 1.7, 1.7, '#e9e4d6', { name: 'ขาเก้าอี้' }); slab(-8.6, -7.7, -0.48, 0.48, 1.78, 0.1, '#e9e4d6', { name: 'ที่นั่งกรรมการ' }); slab(-8.68, -8.6, -0.48, 0.48, 2.6, 0.85, '#e9a63a', { name: 'พนักเก้าอี้' });
  for (const s of [-1, 1]) at('bench', -8.6, 0, s * 4.2, { rot: [0, 90, 0] });
  // กำแพงรอบสนามกับอัฒจันทร์สามด้าน
  const wall = '#21443f'; slab(-11.3, 11.3, -20.4, -20, 1.25, 1.8, wall, { name: 'กำแพงหลัง' }); for (const s of [-1, 1]) slab(s * 11.15 - 0.17, s * 11.15 + 0.17, -20.2, 26, 1.05, 1.6, wall, { name: 'กำแพงข้าง' });
  ['#e9a63a', '#f4f5ee', '#c8503c', '#f4f5ee', '#5f9e97', '#f4f5ee', '#e9a63a'].forEach((c, i) => slab(-9.9 + i * 2.85, -7.3 + i * 2.85, -20, -19.97, 0.98, 0.62, c, { name: 'ป้ายข้างสนาม' }));
  for (let i = 0; i < 5; i++) { const y = 0.95 + i * 0.52, c = i % 2 ? '#b9b2a2' : '#cbc4b4'; slab(-13.5, 13.5, -21.5 - i * 1.05, -20.45 - i * 1.05, y, y + 1, c, { name: STAND }); for (const s of [-1, 1]) { const x = s * (11.9 + i * 1.05); slab(x - 0.525, x + 0.525, -19.6, 13, y - 0.2, y + 0.8, c, { name: STAND }); } }
  for (const s of [-1, 1]) for (const z of [-15, 7]) { at('cyl', s * 18.2, 0, z, { s: [0.32, 9.5, 0.32], color: '#46534e', name: 'เสาไฟ' }); at('cube', s * 17.9, 9.1, z, { s: [0.3, 1, 2.6], rot: [0, 0, s * 18], color: '#fff6de', glow: 0.7, name: 'ไฟสนาม' }); }
  for (let i = 0; i < 7; i++) at(i % 2 ? 'banner_blue' : 'banner_red', -11.4 + i * 3.8, 3.1, -26.1);
  const T = new Terrain(200, 161); for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 100, z = k * T.cell - 100, d = Math.max(Math.abs(x) - 20, Math.abs(z) - 29, 0); if (Math.abs(x) < 20 && Math.abs(z) < 29) T.paint[(k * T.res + i) * 4] = 255; T.h[k * T.res + i] = GY - 0.32 + smooth(4, 60, d) * (1 + fbm(x * 0.03 + 9, z * 0.03 + 4) * 11) * lerp(1, 0.2, smooth(70, 98, Math.hypot(x, z))); } T.touch();
  const R = rng(8); for (let i = 0; i < 120; i++) { const a = R() * 6.283, d = 31 + R() * 42, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.9 + R() * 0.8; if (Math.abs(x) < 21 && z > -31) continue; E.push({ k: R() < 0.55 ? 'tree_single_B' : R() < 0.75 ? 'tree_single_A' : 'trees_B_medium', p: [r3(x), r3(T.height(x, z) - 0.05), r3(z)], rot: [0, r3(R() * 360), 0], s: [r3(s), r3(s), r3(s)] }); }
  at('start', 0, 0, 13, { rot: [0, 180, 0] }); return { naka: 1, name: 'สนามเทนนิส 42', rules: { mode: 'tennis', surf }, env: { hour: 15.6, clouds: 0.4, fog: 0.6, wind: 0.8, exposure: 1.04, cycle: 0 }, ents: E, terrain: T.save() };
}
