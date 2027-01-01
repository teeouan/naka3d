// ฉากตัวอย่าง "ค่ายหน้าประตูเก่า": ของใช้ หิน และรูปปั้นสมจริงจาก Poly Haven (CC0) รอบกองไฟยามเย็น
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { SETS } from './mech.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
export function yardScene() {
  const T = new Terrain(200, 161), E = [], r = rng(91), hyp = Math.hypot, path = (x, z) => (z > 4 ? Math.abs(x - Math.sin(z * 0.11) * 1.8) : 9);
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 100, z = k * T.cell - 100, d = hyp(x, z), o = k * T.res + i, h = 3 + smooth(17, 56, d) * (fbm(x * 0.028 + 7, z * 0.028 + 2, 4) - 0.28) * 19 * smooth(1.5, 7, path(x, z)); T.h[o] = lerp(h, -5, smooth(80, 97, d)); T.paint[o * 4] = 255 * clamp(Math.max(smooth(11, 8.5, d + (fbm(x * 0.25, z * 0.25, 2) - 0.5) * 4), z < 46 ? smooth(2.2, 1.2, path(x, z)) : 0)) * 0.9; } T.touch();
  const at = (k, x, z, ry = 0, o = {}) => { const e = { k, p: [x, T.height(x, z) + (o.dy || 0), z], rot: [0, ry, 0], ...o }; delete e.dy; E.push(e); return e; }, one = (s) => [s, s, s];
  at('start', 0, 21, 180, { hp: 12 }); at('ph_firepit', 0, 0);
  for (const q of SETS.m_save[2]) { const o = JSON.parse(JSON.stringify(q)); E.push({ ...o, g: 'save', p: [o.p[0] - 2.6, o.p[1] + T.height(-2.6, 17) + 0.02, o.p[2] + 17] }); }
  // ประตูเก่า มีรูปปั้นผู้เฝ้าสองข้าง
  at('ph_gate', 0, -11, 0, { s: one(1.25) }); for (const s of [-1, 1]) { at('pillar', s * 2.6, -11); at('wall', s * 5.4, -11); at('wall_broken', s * 8.3, -11); at('ph_gothic', s * 4.2, -8.2, s * -24); at('ph_plant', s * 2.5, -9.1, r() * 360); }
  // มุมเก็บของ
  for (const [x, z, a] of [[-6.6, -3.4, 0], [-7.5, -3.1, 40], [-7, -4.3, 80]]) at('ph_barrel', x, z, a, { dy: 0.02 }); at('ph_barrel', -7, -3.6, 20, { dy: 0.9 }); at('ph_crate', -7.6, -1.2, 78, { dy: 0.02 }); at('ph_crate', -6.6, -0.6, 102, { dy: 0.02 }); at('ph_chest', -5.6, 1.5, 62); at('ph_bucket', -5.3, -2, 30, { dy: 0.02 }); at('ph_tub', -6.1, 3.1, 0, { dy: 0.02 });
  // โต๊ะน้ำชา
  at('table_long', 6.2, -2.6, 102, { s: [0.8, 1, 0.62] }); const top = 0.76; for (const [k, x, z, a] of [['ph_teaset', 6.2, -2.6, 12], ['ph_goblets', 6.9, -2.3, 50]]) at(k, x, z, a, { dy: top }); at('ph_stump', 4.2, -1.1, 40, { s: one(0.72) }); at('ph_stump2', 7.9, -0.6, 120, { s: one(0.7) }); at('ph_basket', 5, -4, 20); at('ph_wheel', 7.8, -4.8, -40);
  // มุมช่างปั้น
  for (const [k, x, z, a] of [['ph_vase', 6.2, 3.5, 0], ['ph_pot', 7, 3.2, 20], ['ph_jug', 5.6, 4.1, 60], ['ph_brasspot', 6.9, 4.1, 0], ['ph_can', 5.2, 3.1, -40], ['ph_succulent', 7.7, 4, 0]]) at(k, x, z, a, { dy: 0.02 }); at('ph_cat', 2.3, 10.6, -150); at('ph_elephant', -2.5, 10.8, 150); at('ph_cannon', -7.2, 7.4, 150); at('ph_horse', 8.8, 7.6, -130); at('ph_bust', -3.6, -7.2, 20);
  for (const [x, z] of [[-2.3, 13.5], [2.7, 16.5], [-4.4, -4.6], [4.2, 1.9]]) at('ph_lantern', x, z, r() * 360, { s: one(1.25) }); at('ph_log', -2.9, 2.5, 38); at('ph_log', 2.6, 3, -42);
  for (const [k, x, z, s] of [['ph_rocks', -13.5, 1, 1], ['ph_rocks2', 13.8, -1.5, 1], ['ph_boulder', -10.4, 9.6, 1.1], ['ph_boulder2', 11.4, 10.4, 1], ['ph_rocks', 15, 15, 0.8], ['ph_rocks2', -14, -12, 1], ['ph_boulder', 11.8, -8.6, 1.2]]) at(k, x, z, r() * 360, { s: one(s), dy: -0.12 });
  for (const [k, x, z, ry, name, pose, talk] of [['phupha', 2.4, 0.9, -110, 'ภูผา', null, 'นั่งก่อนสิ ไฟกำลังพอดี\nของพวกนี้ขนมาจากเมืองเก่าหลังประตูนั่น'], ['nuan', 5.4, -3.6, 20, 'นวล', null, 'น้ำชาร้อนอยู่นะ\nแตะหินเรืองแสงตรงทางเข้าไว้ก่อน จะได้กลับมาเล่นต่อจากตรงนี้ได้']]) { const c = PRESETS[k]; at('char', x, z, ry, { name, role: 'npc', hp: c[3], char: { ...c[2], ai: 'stand', talk } }); }
  const taken = []; for (let i = 0, n = 0; i < 2600 && n < 92; i++) { const x = r() * 150 - 75, z = r() * 150 - 75, d = hyp(x, z), q = r(); if (d < 19 || d > 76 || T.height(x, z) < 1.4 || T.normal(x, z)[1] < 0.84 || path(x, z) < 4.5) continue; const k = q < 0.3 ? 'wc_bush' : q < 0.62 ? 'wc_oak' : q < 0.8 ? 'wc_tall' : 'wc_gold', w = k === 'wc_bush' ? 1 : 2.9; if (taken.some((t) => hyp(x - t[0], z - t[1]) < t[2] + w)) continue; at(k, x, z, r() * 360, { dy: -0.05, s: one(0.95 + r() * 0.6) }); taken.push([x, z, w]); n++; }
  at('zone', 0, 19, 0, { name: 'คำแนะนำ', script: [{ on: 'start', do: [{ a: 'wait', n: 0.8 }, { a: 'say', x: 'ค่ายหน้าประตูเก่า ของทุกชิ้นรอบกองไฟอยู่ในคลัง หมวดของสมจริง', n: 5 }] }, { on: 'timer', n: 13, d: 5, do: [{ a: 'gust', n: 13, d: 100 }] }] });
  return { naka: 1, name: 'ค่ายหน้าประตูเก่า', env: { hour: 17.6, clouds: 0.5, fog: 1.1, wind: 1, exposure: 1.05, cycle: 0 }, ents: E.map((e) => JSON.parse(JSON.stringify(e))), terrain: T.save() };
}
