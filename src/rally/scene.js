// ฉากด่านฝน: วางป่า ป้ายโค้ง หลักเทป ซุ้ม และสะพานตามเส้นทาง
import { rng, clamp } from '../engine/math.js';
import { Track, SIZE, RES, HALF } from './track.js';
export function rallyScene(seed = 8) {
  const K = new Track(seed), [T, D] = K.terrain(), r = rng(seed + 500), E = [], r2 = (v) => Math.round(v * 100) / 100, dist = (x, z) => D[clamp(Math.round((z + SIZE / 2) / T.cell), 0, RES - 1) * RES + clamp(Math.round((x + SIZE / 2) / T.cell), 0, RES - 1)];
  const put = (k, x, z, o = {}) => E.push({ k, p: [r2(x), r2((o.y ?? T.height(x, z)) + (o.dy || 0)), r2(z)], rot: [0, r2(o.ry ?? r() * 360), 0], ...(o.s ? { s: [r2(o.s), r2(o.s), r2(o.s)] } : {}), ...(o.x || {}) }), deg = (i) => K.yaw[i] * 180 / Math.PI;
  const a = K.spot(K.i0), z = K.spot(K.i1), b = K.spot(K.ib); E.push({ k: 'start', p: a.map(r2), rot: [0, r2(deg(K.i0) + 180), 0] }); put('rl_arch', a[0], a[2], { ry: deg(K.i0), x: { name: 'ซุ้มปล่อยตัว' } }); put('rl_arch', z[0], z[2], { ry: deg(K.i1), x: { name: 'ซุ้มเส้นชัย', color: '#9fd8ff' } }); put('rl_bridge', b[0], b[2], { y: K.by, ry: deg(K.ib), x: { name: 'สะพานไม้' } });
  // ป้ายลูกศรนอกโค้งแรง และหลักเทปนอกโค้งเร็ว
  for (const n of K.notes) if (n.type === 'turn') { const m = Math.round((n.i + n.e) / 2), o = n.left ? 1 : -1; if (n.g <= 4) for (const j of [-5, 0, 5]) { const i = clamp(m + j, 0, K.n - 1), p = K.spot(i, o * 5.6); if (dist(p[0], p[2]) > 4.6) put(n.left ? 'rl_left' : 'rl_right', p[0], p[2], { ry: deg(clamp(i - 4, 0, K.n - 1)) }); } else for (let i = n.i; i <= n.e; i += 3) { const p = K.spot(i, o * 5); put('rl_stake', p[0], p[2], { ry: deg(i) }); } }
  // หลักเทปสองข้างก่อนเนิน ให้เห็นขอบปล่อยตัวแต่ไกล
  for (const j of K.jumps) for (const o of [-1, 1]) for (const d of [-3, 0]) { const p = K.spot(j + d, o * 4.6); put('rl_stake', p[0], p[2], { ry: deg(j + d) }); }
  const free = (x, q, m) => Math.abs(x) < SIZE / 2 - 4 && Math.abs(q) < SIZE / 2 - 4 && dist(x, q) > m && T.height(x, q) > 0.9;
  for (let i = 0; i < K.n; i += 3) for (const s of [-1, 1]) { if (Math.abs(i - K.ib) < 11) continue; const p = K.spot(i, s * (6.6 + r() ** 1.5 * 9)), q = r(); if (free(p[0], p[2], 6)) put(q < 0.3 ? 'pine_a' : q < 0.5 ? 'pine_b' : 'tree_single_A', p[0], p[2], { dy: -0.1, s: 0.9 + r() * 0.75 }); if (r() < 0.45) { const g = K.spot(i, s * (HALF + 1.7 + r() * 2.4)); if (free(g[0], g[2], 4.6)) put(['fern', 'fern', 'bush_a', 'rock_single_A'][(r() * 4) | 0], g[0], g[2], { dy: -0.05, s: 0.45 + r() * 0.45 }); } }
  for (let i = 0; i < 1500; i++) { const x = (r() - 0.5) * (SIZE - 12), q = (r() - 0.5) * (SIZE - 12); if (free(x, q, 13)) put('tree_single_A', x, q, { dy: -0.1, s: 1.1 + r() * 0.9 }); }
  return { naka: 1, name: 'ด่านฝน', rules: { mode: 'rally', seed }, env: { hour: 9.2, clouds: 0.95, fog: 3, wind: 1.5, exposure: 1.12, cycle: 0, rain: 1 }, ents: E, terrain: T.save() };
}
