// สุ่มผังห้องและทางเดินด้วย Wave Function Collapse · เขียนขึ้นใหม่ตามแนวคิดของ Maxim Gumin (MIT) github.com/mxgmn/WaveFunctionCollapse
// แต่ละช่องเริ่มจากเป็นได้ทุกแผ่น เลือกช่องที่เหลือทางเลือกน้อยสุดก่อน แล้วตัดแผ่นที่ขอบไม่ตรงกันของเพื่อนบ้านไปเรื่อย ๆ
import { Terrain } from '../engine/terrain.js';
import { rng, smooth, lerp } from '../engine/math.js';
// ขอบ: 0 ตัน · 1 ทางเดิน · 2 เปิดโล่งในห้องเดียวกัน   ลำดับ เหนือ ตะวันออก ใต้ ตะวันตก
const BASE = [[[0, 0, 0, 0], 2.4, 1], [[1, 0, 1, 0], 2.2, 2], [[1, 1, 0, 0], 1.3, 4], [[1, 1, 1, 0], 0.5, 4], [[1, 1, 1, 1], 0.12, 1], [[2, 2, 2, 2], 1.1, 1, 1], [[2, 2, 0, 2], 1.2, 4, 1], [[2, 2, 0, 0], 1.5, 4, 1], [[2, 2, 1, 2], 0.5, 4, 1], [[2, 2, 1, 0], 0.35, 4, 1], [[2, 2, 0, 1], 0.35, 4, 1]];
export const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];
const tiles = (room) => { const l = []; for (const [e, w, n, r] of BASE) for (let k = 0; k < n; k++) l.push({ e: e.map((_, i) => e[(i - k + 4) % 4]), w: w * (r ? room : 1), room: !!r }); return l; };
/** แก้หนึ่งรอบ คืนเลขแผ่นทุกช่อง หรือ null เมื่อขัดกัน */
function solve(n, m, T, r) {
  const N = n * m, K = T.length, on = Array.from({ length: N }, () => new Uint8Array(K).fill(1)), left = new Int16Array(N).fill(K), fit = [0, 1, 2, 3].map((d) => T.map((a) => T.map((b) => a.e[d] === b.e[(d + 2) % 4]))), st = [];
  const ban = (c, k) => { if (!on[c][k]) return; on[c][k] = 0; left[c]--; st.push(c); };
  const flow = () => { while (st.length) { const c = st.pop(), x = c % n, z = (c / n) | 0; if (!left[c]) return false; for (let d = 0; d < 4; d++) { const X = x + DX[d], Z = z + DZ[d]; if (X < 0 || Z < 0 || X >= n || Z >= m) continue; const q = Z * n + X; for (let b = 0; b < K; b++) if (on[q][b]) { let ok = false; for (let a = 0; a < K && !ok; a++) ok = on[c][a] && fit[d][a][b]; if (!ok) ban(q, b); } if (!left[q]) return false; } } return true; };
  for (let c = 0; c < N; c++) { const x = c % n, z = (c / n) | 0; for (let k = 0; k < K; k++) if ((z === 0 && T[k].e[0]) || (x === n - 1 && T[k].e[1]) || (z === m - 1 && T[k].e[2]) || (x === 0 && T[k].e[3])) ban(c, k); }
  if (!flow()) return null;
  for (;;) { let best = -1, lo = 1e9; for (let c = 0; c < N; c++) if (left[c] > 1) { let s = 0, l = 0; for (let k = 0; k < K; k++) if (on[c][k]) { s += T[k].w; l += T[k].w * Math.log(T[k].w); } const h = Math.log(s) - l / s + r() * 1e-3; if (h < lo) { lo = h; best = c; } } if (best < 0) break; let s = 0; for (let k = 0; k < K; k++) if (on[best][k]) s += T[k].w; let p = r() * s, pick = -1; for (let k = 0; k < K; k++) if (on[best][k]) { pick = k; p -= T[k].w; if (p <= 0) break; } for (let k = 0; k < K; k++) if (k !== pick) ban(best, k); if (!flow()) return null; }
  return on.map((o) => o.indexOf(1));
}
const flood = (g, s) => { const D = new Int32Array(g.c.length).fill(-1), q = [s]; D[s] = 0; for (let i = 0; i < q.length; i++) { const c = q[i]; for (let d = 0; d < 4; d++) if (g.c[c].e[d]) { const k = c + DX[d] + DZ[d] * g.n; if (D[k] < 0) { D[k] = D[c] + 1; q.push(k); } } } return [D, q]; };
/** ผังที่เดินถึงกันทุกช่อง {n, m, c: [{e, room}], start, goal, path} · ผลเดิมเสมอเมื่อเลขสุ่มเดิม */
export function plan({ n = 12, m = 12, room = 1, seed = 1 } = {}) {
  n = Math.max(6, Math.min(20, n | 0)); m = Math.max(6, Math.min(20, m | 0)); room = Math.max(0.3, Math.min(3, +room || 1)); const T = tiles(room); let best = null;
  for (let t = 0; t < 60; t++) { const o = solve(n, m, T, rng((seed | 0) * 7919 + t * 104729 + 1)); if (!o) continue; const g = { n, m, c: o.map((k) => ({ e: [...T[k].e], room: T[k].room })) }, seen = new Uint8Array(n * m); let big = []; for (let c = 0; c < n * m; c++) if (!seen[c] && g.c[c].e.some(Boolean)) { const [, q] = flood(g, c); q.forEach((k) => { seen[k] = 1; }); if (q.length > big.length) big = q; } const rooms = big.filter((c) => g.c[c].room).length, s = big.length / (n * m) + Math.min(0.2, rooms / (n * m)); if (!best || s > best.s) best = { g, big, s }; if (big.length > n * m * 0.55 && rooms >= 8) break; }
  const { g, big } = best, keep = new Set(big); g.c.forEach((c, i) => { if (!keep.has(i)) { c.e = [0, 0, 0, 0]; c.room = false; } }); g.open = [...big].sort((a, b) => a - b);
  // จุดเริ่มกับประตูชัย = สองช่องที่เดินห่างกันที่สุด
  const far = (s) => { const [D, q] = flood(g, s); return [q[q.length - 1], D]; }; const e = far(far(big[0])[0])[0], [B, q] = flood(g, e), top = B[q[q.length - 1]];
  // จุดเริ่ม: ในกลุ่มช่องที่ไกลประตูพอ เลือกช่องที่ทางข้างหน้าตรงยาวสุด เปิดเกมมาจะได้เห็นทาง ไม่ใช่กำแพง
  const ahead = (c) => { let n = 0, way = -1; for (let d = 0; d < 4; d++) { let k = c, m = 0; while (g.c[k].e[d]) { const v = k + DX[d] + DZ[d] * g.n; if (B[v] !== B[k] - 1) break; k = v; m++; } if (m > n) { n = m; way = d; } } return [n, way]; };
  let hi = -1; for (const c of q) if (B[c] >= top * 0.7 && B[c] > 0) { const [m, d] = ahead(c), s = Math.min(m, 5) + B[c] / top; if (s > hi) { hi = s; g.start = c; g.face = d; } } g.goal = e; const D = flood(g, g.start)[0]; g.dist = D; g.path = [e]; for (let c = e; c !== g.start;) { for (let d = 0; d < 4; d++) { const k = c + DX[d] + DZ[d] * n; if (g.c[c].e[d] && D[k] === D[c] - 1) { c = k; break; } } g.path.unshift(c); } return g;
}
export const CELL = 4;
/** ผัง → ฉากเล่นได้ · foe ศัตรูต่อห้อง 0–1 · look 0 หิน 1 ไม้ */
export function mazeScene({ n = 12, m = 12, room = 1, seed = 1, foe = 0.5, look = 0, name } = {}) {
  const g = plan({ n, m, room, seed }), r = rng(seed * 31 + 5), W = g.n * CELL, H = g.m * CELL, size = Math.max(W, H) + 90, T = new Terrain(size, 129), Y = 3; for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - size / 2, z = k * T.cell - size / 2; T.h[k * T.res + i] = lerp(-5, Y - 0.1, smooth(size / 2 - 6, size / 2 - 24, Math.hypot(x, z) * 0.86)); if (Math.abs(x) < W / 2 + 1.5 && Math.abs(z) < H / 2 + 1.5) T.paint[(k * T.res + i) * 4] = 255; } T.touch();
  const E = [], X = (c) => ((c % g.n) + 0.5) * CELL - W / 2, Z = (c) => (((c / g.n) | 0) + 0.5) * CELL - H / 2, q = CELL / 3, at = (k, x, z, ry = 0, o = {}) => { const { dy = 0, ...p } = o; E.push({ k, p: [x, Y + dy, z], rot: [0, ry, 0], ...p }); }, st = g.start, to = st + DX[g.face] + DZ[g.face] * g.n;
  at('start', X(st) + Math.sign(X(to) - X(st)) * 1.3, Z(st) + Math.sign(Z(to) - Z(st)) * 1.3, Math.atan2(X(to) - X(st), Z(to) - Z(st)) * 180 / Math.PI);
  const wall = new Map(), key = (x, z) => x + ',' + z; for (const c of g.open) { at(look ? 'floor_wood_large' : 'floor_tile_large', X(c), Z(c), (c * 7 % 4) * 90, { s: [q, 1, q] }); const x = c % g.n, z = (c / g.n) | 0; for (let d = 0; d < 4; d++) { const t = g.c[c].e[d], nb = g.c[c + DX[d] + DZ[d] * g.n]; if (t && !(t === 1 && g.c[c].room !== nb.room)) continue; const a = d === 1 || d === 2 ? 1 : 0, p = d % 2 ? [x + a, z, x + a, z + 1] : [x, z + a, x + 1, z + a], k = p.join(); if (!wall.has(k)) wall.set(k, { p, arch: t === 1, c, d }); } }
  const ends = new Map(), gx = (v) => v * CELL - W / 2, gz = (v) => v * CELL - H / 2; let w = 0; for (const { p, arch, c, d } of wall.values()) { const v = p[0] === p[2]; at(arch ? 'doorway' : r() < 0.06 ? 'wall_broken' : 'wall', gx((p[0] + p[2]) / 2), gz((p[1] + p[3]) / 2), v ? 90 : 0, { s: [q, 1, 1] }); for (const k of [key(p[0], p[1]), key(p[2], p[3])]) ends.set(k, (ends.get(k) || 0) | (v ? 1 : 2) | (arch ? 4 : 0)); if (!arch && w++ % 5 === 0) at('torch_lit', X(c) + DX[d] * (CELL / 2 - 0.55), Z(c) + DZ[d] * (CELL / 2 - 0.55), [0, 270, 180, 90][d], { dy: 1.5, s: [1.3, 1.3, 1.3] }); }
  for (const [k, v] of ends) if ((v & 3) === 3 || v & 4) { const [a, b] = k.split(',').map(Number); at('pillar', gx(a), gz(b), 0, { s: [0.86, 1.03, 0.86] }); }
  // ประตูชัยหันหาทางที่เดินมา
  const e = g.goal, pv = g.path[g.path.length - 2] ?? e, rooms = g.open.filter((c) => g.c[c].room && c !== e && g.dist[c] > 3), used = new Set([st, e]), take = (l) => { for (let i = 0; i < 40 && l.length; i++) { const c = l[Math.floor(r() * l.length)]; if (!used.has(c)) { used.add(c); return c; } } return -1; }; at('gate', X(e), Z(e), Math.atan2(X(pv) - X(e), Z(pv) - Z(e)) * 180 / Math.PI, { s: [0.75, 0.85, 1] });
  for (let i = 0, k = Math.max(3, Math.round(g.open.length / 14)); i < k; i++) { const c = take(g.open.filter((v) => g.dist[v] > 2)); if (c >= 0) at('gem', X(c), Z(c), 0, { dy: 0.3 }); } for (let i = 0, k = Math.round(rooms.length * 0.28 * foe); i < k; i++) { const c = take(rooms); if (c >= 0) at('skeleton', X(c), Z(c), r() * 360, { hp: 3 }); } for (let i = 0; i < Math.round(rooms.length / 9); i++) { const c = take(rooms); if (c >= 0) at(['chest', 'crates_stacked', 'barrel_large'][i % 3], X(c) + 0.9, Z(c) + 0.9, r() * 360); }
  return { naka: 1, name: name || 'เขาวงกต ' + seed, env: { hour: 17.9, clouds: 0.4, fog: 0.8, wind: 0.6, exposure: 1.3, cycle: 0, dof: 0.2, tone: 1 }, ents: E, terrain: T.save() };
}
