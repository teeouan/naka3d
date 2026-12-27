// ฉากโหมดยิง "ท่าเรือ 42": กำแพงเป็นกล่องผิววัสดุ แก้ต่อใน editor ได้ทุกชิ้น · หน่วยเมตร x = ตะวันออก z = ใต้
import { Terrain } from '../engine/terrain.js';
import { rng, smooth, lerp } from '../engine/math.js';
import { layout } from './dockmap.js';

const PAINT = { container: ['#ffffff', '#d9b48a', '#9fc4d8', '#c7d6a0', '#e0a79a'], drum: ['#3f6f9a', '#b5562f', '#5d6a58'] };
const G = 2.4, r3 = (v) => Math.round(v * 1000) / 1000;

export function dockScene() {
  const E = [], S = [];
  const at = (k, x, y, z, o = {}) => { E.push({ k, p: [r3(x), r3(G + y), r3(z)], rot: [0, 0, 0], ...o }); };
  const slab = (k, x0, x1, z0, z1, y, h, o = {}) => at(k, (x0 + x1) / 2, y, (z0 + z1) / 2, { s: [r3(x1 - x0), r3(h), r3(z1 - z0)], ...o });
  // กล่องที่ตั้งบนพื้นฝังลงไปเล็กน้อย กันเส้นรอยต่อ
  const b = (x0, x1, z0, z1, h, m, o = {}) => {
    const y = o.y || 0, sink = y ? 0 : 0.05; S.push({ a: [x0, y, z0], b: [x1, y + h, z1], h, m, bld: o.bld, plain: o.plain });
    slab(m === 'clip' ? 'clip' : 'b_' + m, x0, x1, z0, z1, y - sink, h + sink, o.tint ? { color: o.tint } : {});
  };
  const bld = (x0, x1, z0, z1, h, m, tint, o = {}) => b(x0, x1, z0, z1, h, m, { bld: true, tint, ...o });
  const crate = (x, z, s = 1.2, y = 0) => { S.push({ a: [x - s / 2, y, z - s / 2], b: [x + s / 2, y + s, z + s / 2] }); at('crate', x, y, z, { s: [s, s, s] }); };
  const prop = (k, x, z, r = 0, y = 0, v = 0) => at(k, x, y, z, { rot: [0, r % 2 ? 90 : 0, 0], ...(PAINT[k] ? { color: PAINT[k][v] } : {}) });
  layout({ b, bld, crate, prop });

  // พื้นลานและขอบท่า
  slab('b_asphalt', -46, 38.6, -38, 38, -0.6, 0.6, { name: 'พื้นลาน' });
  slab('b_concrete', 38.5, 40.3, -38, 38, -0.55, 0.62, { name: 'ขอบท่า' });
  for (const [x0, x1, z0, z1] of [[-37.9, -26.1, -6, 20], [4, 26, 20, 27], [-14, 14, -32, -26]]) slab('b_concrete', x0, x1, z0, z1, -0.56, 0.575, { name: 'พื้นคอนกรีต' });
  facades(S, at, slab);

  // จุดเกิด จุดวาง ป้ายบอกทาง ไฟในโกดัง
  at('spawn_blue', 0, 0, -29); at('spawn_red', 0, 0, 29, { rot: [0, 180, 0] }); at('start', 0, 0, 24, { rot: [0, 180, 0] });
  at('site', 27, 0.4, -16.4, { s: [10, 3, 8.4], name: 'จุดวาง A' }); at('site', -29.5, 0, -17, { s: [8.6, 3, 8], name: 'จุดวาง B' });
  at('let_a', 27, 0.455, -15.6, { s: [2.4, 1, 2.4] }); at('let_b', -29.4, 0.015, -16.6, { s: [2.4, 1, 2.4] });
  for (const [k, x, y, z, ry] of [['let_a', 14.62, 2, -26.7, 90], ['let_b', -16.62, 2, -26.7, -90], ['let_a', 26.03, 3, 14, 90], ['let_b', -26.03, 4.2, 12, -90]]) at(k, x, y, z, { rot: [90, ry, 0], s: [1.5, 1, 1.5] });
  for (const [x, y, z] of [[-32, 4.6, -4], [-32, 4.6, 6.5], [-32, 4.6, 16], [0, 3.5, -5.38], [0, 3.2, 13.72]]) at('lamp', x, y, z);

  // นอกกำแพง: น้ำ ปั้นจั่น ตึกไกล
  const T = new Terrain(200, 161);
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) {
    const x = i * T.cell - 100, z = k * T.cell - 100, o = k * T.res + i, d = Math.max(Math.abs(x) - 50, Math.abs(z) - 42, 0);
    T.h[o] = x > 38 ? lerp(G - 0.7, -4, smooth(38, 41, x)) : lerp(G - 0.7, -3, smooth(16, 34, d)); if (d < 9) T.paint[o * 4] = 255;
  }
  T.touch(); at('crane', 57, -2.4, -20); at('crane', 57, -2.4, 22);
  for (const [x, z, w, d, h, c] of [[-54, -20, 10, 20, 15, '#b9a48c'], [-55, 14, 10, 24, 12, '#93a4ad'], [-24, -47, 26, 10, 13, '#c3a08c'], [14, -48, 22, 10, 17, '#a9b4a6'], [-20, 47, 30, 10, 12, '#bfae8f'], [18, 48, 26, 10, 16, '#a48f88']]) {
    at('b_plaster', x, -0.8, z, { s: [w, h, d], color: c, name: 'ตึกไกล' });
    const side = Math.abs(x) > 50, L = side ? d : w, f = side ? -Math.sign(x) : -Math.sign(z), n = Math.floor(L / 3.6);
    for (let i = 0; i < n; i++) for (let y = 7.6; y + 2 < h; y += 3) { const u = (i - (n - 1) / 2) * 3.4; at('f_glass', side ? x + f * w / 2 : x + u, y, side ? z + u : z + f * d / 2, { rot: [0, side ? f * 90 : f > 0 ? 0 : 180, 0], s: [1.6, 1.7, 1], name: 'หน้าต่างไกล' }); }
  }
  return { naka: 1, name: 'ท่าเรือ 42', rules: { mode: 'bomb', team: 5, win: 7 }, env: { hour: 15.9, clouds: 0.42, fog: 0.7, wind: 1, exposure: 1.06, cycle: 0 }, ents: E, terrain: T.save() };
}

/** ติดหน้าต่าง ประตู และขอบหลังคาบนผนังด้านที่โล่ง */
function facades(S, at, slab) {
  const R = rng(42), inside = (x, y, z) => S.some((s) => x > s.a[0] - 0.02 && x < s.b[0] + 0.02 && y > s.a[1] && y < s.b[1] && z > s.a[2] - 0.02 && z < s.b[2] + 0.02);
  for (const s of S.filter((q) => q.bld)) {
    const [x0, , z0] = s.a, [x1, , z1] = s.b, h = s.h, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    slab('b_concrete', x0 - 0.12, x1 + 0.12, z0 - 0.12, z1 + 0.12, h, 0.26, { color: '#d8d2c6', name: 'ขอบหลังคา' }); if (s.plain) continue;
    for (const [nx, nz, L, ry] of [[0, 1, x1 - x0, 0], [0, -1, x1 - x0, 180], [1, 0, z1 - z0, 90], [-1, 0, z1 - z0, -90]]) {
      const n = Math.floor((L - 1) / 3.4), P = (u, d) => (nx ? [nx > 0 ? x1 + d : x0 - d, cz + u] : [cx + u, nz > 0 ? z1 + d : z0 - d]);
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * (L - 1) / n, g = R();
        const put = (k, y, w, H) => {
          for (const q of [-w / 2, 0, w / 2]) for (const yy of [y + 0.1, y + H - 0.1]) { const [x, z] = P(u + q, 0.3); if (x < -46 || x > 38.6 || Math.abs(z) > 38 || inside(x, yy, z)) return; }
          const [x, z] = P(u, 0); at('f_' + k, x, y, z, { rot: [0, ry, 0], s: [w, H, 1] });
        };
        if (s.m === 'metal') {
          if (g < 0.4) put('shutter', 0, 2.9, 3); else if (g < 0.55) put('door', 0, 1.15, 2.2);
          if (h > 5) put(g < 0.5 ? 'vent' : 'glass', h - 1.9, 1.5, 1.2);
          continue;
        }
        if (g < 0.2) put('door', 0, 1.15, 2.25); else if (g < 0.3) put('double', 0, 2, 2.3); else if (g < 0.42) put('shutter', 0, 2.8, 2.8); else if (g < 0.5) put('box', 0.5, 1, 1.1); else if (g < 0.85) put('window', 1.15, 1.3, 1.35);
        for (let y = 3.9; y + 1.5 < h; y += 2.7) put(s.m === 'brick' ? (R() < 0.3 ? 'lit' : 'glass') : 'window', y, 1.35, 1.4);
      }
    }
  }
}
