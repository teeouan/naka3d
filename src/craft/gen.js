// ปั้นแผนที่หกเหลี่ยมแบบขั้นบันไดจากเลขสุ่ม
// ลำดับการคิด (รูปเกาะ → ระยะห่างทะเล → ชั้นความสูงซ้อนกัน → ตัดเป็นขั้น) ดัดแปลงจาก BitCraft (land_shape_definition.rs, biome_definition.rs)
// Copyright Clockwork Laboratories, Inc. · Apache License 2.0 · แก้จากเดิม: เขียนใหม่เป็น JavaScript ค่าทั้งหมดและชนิดพื้นที่ตั้งใหม่
import { Terrain } from '../engine/terrain.js';
import { fbm, clamp, lerp, rng, smooth } from '../engine/math.js';
import { BIG, SMALL, center, at, near, key, unkey, disc, mid } from './hex.js';
import { ORE } from './data.js';
export const STEP = 0.9, BASE = 0.6, RAD = 11, SEA = -5;
export const levelY = (e) => BASE + e * STEP, levelOf = (y) => Math.round((y - BASE) / STEP);
const wob = (x, z, o) => (fbm(x * 0.22 + o, z * 0.22 - o, 2) - 0.5) * 0.9;
/** ความสูงที่จุดหนึ่งจากระดับของช่องรอบ ๆ: กลางช่องราบ ขอบไล่ระดับ */
export function heightAt(x, z, lv) {
  x += wob(x, z, 31); z += wob(x, z, 77); const h = at(x, z), l = [h, ...near(h)]; let m = 1e9; const d = l.map((q) => { const c = center(q), v = Math.hypot(x - c[0], z - c[1]); if (v < m) m = v; return v; }); let s = 0, w = 0; l.forEach((q, i) => { const k = Math.max(0, 1 - (d[i] - m) / 1.15); if (k) { s += k * levelY(lv(q)); w += k; } });
  return s / w + (fbm(x * 0.35, z * 0.35, 2) - 0.5) * 0.14;
}
/** เขียนความสูงลงพื้น ทั้งแผนที่หรือเฉพาะรอบช่องเดียว */
export function sculpt(T, lv, h) {
  const n = T.res - 1, H = T.size / 2, c = h ? center(h) : null, R = BIG + 1.8, lim = (v) => clamp(v, 0, n), a = h ? lim(Math.floor((c[0] - R + H) / T.cell)) : 0, b = h ? lim(Math.ceil((c[0] + R + H) / T.cell)) : n, d = h ? lim(Math.floor((c[1] - R + H) / T.cell)) : 0, e = h ? lim(Math.ceil((c[1] + R + H) / T.cell)) : n;
  for (let k = d; k <= e; k++) for (let i = a; i <= b; i++) { const x = i * T.cell - H, z = k * T.cell - H; if (h && Math.hypot(x - c[0], z - c[1]) > R) continue; T.h[k * T.res + i] = heightAt(x, z, lv); if (h && Math.hypot(x - c[0], z - c[1]) < BIG * 0.85) T.paint[(k * T.res + i) * 4] = 230; } T.touch(a, d, b, e);
}
/** ระดับของทุกช่อง + ชนิดพื้นที่ */
export function plan(seed) {
  const r = rng(seed), o = [r() * 400, r() * 400, r() * 400, r() * 400], all = disc([0, 0], RAD), L = new Map(), land = new Set(), D = new Map();
  for (const h of all) { const [x, z] = center(h), q = Math.hypot(x, z) / (RAD * BIG * 1.5); if (fbm(x * 0.03 + o[0], z * 0.03 + o[1], 4) - 0.62 * q * q > 0.1 && q < 1.02) land.add(key(h)); }
  for (const h of disc([0, 0], 3)) land.add(key(h));
  let q = all.filter((h) => !land.has(key(h))); q.push(...disc([0, 0], RAD + 1).slice(all.length)); for (const h of q) D.set(key(h), 0); for (let i = 0; i < q.length; i++) for (const n of near(q[i])) { const k = key(n); if (land.has(k) && !D.has(k)) { D.set(k, D.get(key(q[i])) + 1); q.push(n); } }
  for (const h of all) {
    const k = key(h), [x, z] = center(h); if (!land.has(k)) { L.set(k, { e: near(h).some((n) => land.has(key(n))) ? -2 : -4, b: 'sea' }); continue; }
    const s = D.get(k), a = fbm(x * 0.045 + o[2], z * 0.045 + o[3], 3), m = fbm(x * 0.028 + o[3], z * 0.028 + o[0], 3); let e = lerp(1, 4.4, smooth(0.3, 0.72, a)); if (m > 0.52) e = lerp(3, 12, smooth(0.52, 0.72, m)); e = Math.min(e, s * 1.25 - 1 + a * 1.5);
    const w = fbm(x * 0.05 - o[1], z * 0.05 + o[2], 2); L.set(k, { e: Math.max(0, Math.round(e)), b: s < 2 ? 'shore' : m > 0.55 ? 'high' : w > 0.56 ? 'wood' : w < 0.4 ? 'bloom' : 'meadow' });
  }
  for (const h of disc([0, 0], 2)) L.set(key(h), { e: 2, b: 'home' }); for (const h of disc([0, 0], 4).slice(19)) { const c = L.get(key(h)); if (c.e >= 0) c.e = clamp(c.e, 1, 3); }
  // ที่ดินที่ถูกหน้าผาตัดขาดถูกลดระดับทีละช่องจนมีทางขึ้น
  for (let g = 0; g < 60; g++) { const seen = walk(L); let best = null; for (const k of seen) for (const n of near(unkey(k))) { const c = L.get(key(n)); if (!c || c.e < 0 || seen.has(key(n))) continue; const v = c.e - L.get(k).e; if (!best || Math.abs(v) < Math.abs(best[1])) best = [c, v]; } if (!best || seen.size > 0.93 * land.size) break; best[0].e -= Math.sign(best[1]) * (Math.abs(best[1]) - 1); }
  return L;
}
/** ช่องที่เดินถึงจากกลางเกาะโดยขึ้นลงทีละขั้น */
export function walk(L) { const seen = new Set(['0,0']), q = [[0, 0]]; while (q.length) { const h = q.pop(), e = L.get(key(h)).e; for (const n of near(h)) { const k = key(n), c = L.get(k); if (c && c.e >= 0 && !seen.has(k) && Math.abs(c.e - e) < 2) { seen.add(k); q.push(n); } } } return seen; }
const PICK = { wood: ['oak_a', 'pine_a', 'oak_b', 'pine_b', 'birch'], meadow: ['oak_a', 'birch', 'willow'], bloom: ['sakura', 'maple', 'sakura'], high: ['pine_a', 'pine_b'], shore: ['willow'] };
export const HERO = { head: 'rogue', body: 'rogue', arms: 'rogue', legs: 'rogue', hat: '', cape: '', r: '', l: '', c: { main: '#4d7a5a', alt: '#e0c27a', hair: '#5b3a24', leather: '#7a4a30' } };
export function craftScene(seed = 42) {
  const T = new Terrain(168, 241), L = plan(seed), r = rng(seed + 9), E = [], used = new Set(); sculpt(T, (h) => L.get(key(h))?.e ?? SEA); T.paint.fill(0);
  const see = walk(L), put = (k, h, o = {}) => { used.add(key(h)); const c = center(h, SMALL), x = c[0] + (r() - 0.5) * 0.7, z = c[1] + (r() - 0.5) * 0.7; E.push({ k, p: [x, T.height(x, z) - (k[0] === 'r' ? 0.12 : 0), z], rot: [0, Math.round(r() * 360), 0], ...o }); }, one = (s) => [s, s, s];
  E.push({ k: 'start', p: [0, T.height(0, 3), 3], rot: [0, 180, 0], char: HERO }); let ores = 0; const cells = [...L].map(([k, c]) => [unkey(k), c]).filter(([h, c]) => c.e >= 0 && see.has(key(h)));
  for (const [h, c] of cells) {
    if (c.b === 'home' && Math.hypot(...center(h)) < 9) continue; const slots = disc(mid(h), 1).sort(() => r() - 0.5), n = { wood: 3, high: 2, meadow: 1.1, bloom: 1.3, shore: 0.35, home: 0.8 }[c.b];
    for (let i = 0, m = Math.floor(n + r()); i < m; i++) { const q = r(), s = slots.pop(), l = PICK[c.b] || PICK.meadow, sc = 0.75 + r() * 0.45; if (c.b === 'high' && q < 0.62) { const o = q < 0.3; if (o) ores++; put('rock_single_E', s, o ? { name: ORE, color: '#d98a5a', metal: 0.55, rough: 0.45, s: one(0.62) } : { s: one(0.5 + r() * 0.25) }); } else if (q > 0.86 || (c.b === 'shore' && q < 0.5)) put('rock_single_C', s, { s: one(0.7 + r() * 0.5) }); else if (q > 0.62 && c.b !== 'wood') put(['bush_a', 'bush_rose', 'fern'][(r() * 3) | 0], s); else put(l[(r() * l.length) | 0], s, { s: one(sc) }); }
    if (r() < 0.28) put(r() < 0.5 ? 'bush_a' : 'bush_rose', slots.pop());
  }
  // รอบจุดเริ่มต้องมีของครบทุกอย่าง และแร่ต้องพอทำเครื่องมือ
  for (const [i, k] of ['bush_a', 'rock_single_C', 'oak_a', 'bush_rose', 'rock_single_C', 'birch', 'fern', 'pine_b', 'bush_a', 'rock_single_C', 'oak_b', 'bush_a'].entries()) { const h = disc([0, 0], 6).slice(-36)[i * 3]; if (!used.has(key(h))) put(k, h, { s: one(0.85) }); }
  const hi = cells.filter(([h, c]) => c.e >= 2 && c.b !== 'home').sort((a, b) => b[1].e - a[1].e); for (let i = 0; ores < 10 && i < hi.length; i++) { const s = disc(mid(hi[i][0]), 1).find((x) => !used.has(key(x))); if (s) { ores++; put('rock_single_E', s, { name: ORE, color: '#d98a5a', metal: 0.55, rough: 0.45, s: one(0.62) }); } }
  for (const [h, c] of cells) if (c.b === 'high') { const p = center(h); T.brush('rock', p[0], p[1], 5, 1, 0.1); }
  return { naka: 1, name: 'เมืองหกเหลี่ยม', rules: { mode: 'craft', seed }, env: { hour: 9.5, clouds: 0.45, fog: 0.8, wind: 1, exposure: 1, cycle: 0.2 }, ents: E, terrain: T.save() };
}
