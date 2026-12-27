// มุมมองพิกเซล 2:1 และแผนที่ฉากสำหรับงานภาพพิกเซล (ไม่แตะ WebGL ใช้ในเทสต์ได้)
// รูปแบบแผนที่ (depth16, walk_nav, water_map, scene_meta) ตาม nb3-pixel-scene-craft โดย cayden970207 (MIT ดู web/licenses.txt) เขียนใหม่เป็น JavaScript
import { norm, cross, dot, mad, add, sub, clamp } from './math.js';
/** พิกเซลต่อเมตรตอนเล่น · ระยะตาถึงจุดมอง */
export const PPM = 24, EYE = 22;
/** เงย 30 องศาพอดี: sin 30 = 0.5 พื้น 1 ช่องจึงกว้างเป็นสองเท่าของสูง */
export const isoDir = (yaw = Math.PI / 4) => [-Math.sin(yaw) * Math.cos(Math.PI / 6), -0.5, -Math.cos(yaw) * Math.cos(Math.PI / 6)];
/** กล้องขนานรอบจุด at · to(p) = พิกเซลบนภาพ [x, y, ลึก] · ray(x, y) = จุดเริ่มของเส้นที่ผ่านกลางพิกเซล */
export function isoCam(at, w, h, ppm, yaw = Math.PI / 4) {
  const d = isoDir(yaw), r = norm(cross(d, [0, 1, 0])), u = cross(r, d);
  return { d, r, u, to(p) { const v = sub(p, at); return [w / 2 + dot(v, r) * ppm, h / 2 - dot(v, u) * ppm, dot(v, d)]; }, ray: (x, y, back = 70) => mad(mad(mad(at, r, (x + 0.5 - w / 2) / ppm), u, (h / 2 - y - 0.5) / ppm), d, -back) };
}
/** ระยะห่างถึงจุดที่ใกล้ที่สุดซึ่ง on = 1 (Felzenszwalb สองรอบ แม่นตรง) */
export function edt(on, w, h) {
  const INF = 1e9, g = new Float64Array(w * h), n = Math.max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), f = new Float64Array(n), o = new Float64Array(n);
  const line = (m) => { let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity; for (let q = 1; q < m; q++) { let s; for (;;) { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p)); if (s > z[k] || !k) break; k--; } if (s <= z[k]) { v[k] = q; z[k + 1] = Infinity; } else { v[++k] = q; z[k] = s; z[k + 1] = Infinity; } } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; o[q] = (q - v[k]) ** 2 + f[v[k]]; } };
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = on[y * w + x] ? 0 : INF; line(w); for (let x = 0; x < w; x++) g[y * w + x] = o[x]; }
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; line(h); for (let y = 0; y < h; y++) g[y * w + x] = o[y]; }
  return g.map(Math.sqrt);
}
/** ต้นไม้: ไม่อยู่ในภาพฐาน ส่งเป็นจุดยึดให้วางสไปรต์ทีหลัง */
export const isTree = (e) => /^(tree|trees|oak|pine|birch|wc_|coconut|banana|banyan|bodhi|mango|poinciana|palash|canepalm|mangrove)/.test(e.k) && !/bush/.test(e.k);
const SURF = { grass: 20, wood: 40, sand: 80, dirt: 160, stone: 200 };
/** ยิงเส้นทีละพิกเซลเข้าฟิสิกส์ของฉาก คืนแผนที่ RGBA สี่แผ่นกับข้อมูลฉาก */
export function isoMaps(W, at, { w = 640, h = 360, ppm = 24, yaw = Math.PI / 4 } = {}) {
  const C = isoCam(at, w, h, ppm, yaw), T = W.terrain, N = w * h, hard = new Uint8ClampedArray(N * 4), depth = new Uint8ClampedArray(N * 4), nav = new Uint8ClampedArray(N * 4), wat = new Uint8ClampedArray(N * 4), walk = new Uint8Array(N), block = new Uint8Array(N), el = new Float32Array(N), id = new Uint8Array(N), up = C.u[1] * ppm;
  const see = { filter: (c) => !c.ent || (!c.ent.char && !isTree(c.ent)) };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, j = i * 4, o = C.ray(x, y), q = W.phys.ray(o, C.d, 160, see), t0 = o[1] / -C.d[1], sea = !q || q.t > t0; hard[j + 3] = nav[j + 3] = wat[j + 3] = 255;
    if (sea) { const p = mad(o, C.d, t0), d = q ? -T.height(p[0], p[2]) : 8; wat[j] = 128; wat[j + 1] = clamp(d * 64, 0, 255); continue; }
    const g = T.height(q.p[0], q.p[2]), rise = q.p[1] - g, solid = !!q.col && rise > 0.12;
    if (q.col) hard[j] = hard[j + 1] = hard[j + 2] = 255;
    // ความลึก = แถวบนภาพของจุดนั้นเมื่อหย่อนลงพื้น ตัวละครที่เท้าอยู่แถวน้อยกว่านี้ยืนอยู่ข้างหลัง
    if (solid) { const D = clamp(Math.floor(y + rise * up) + 1, 1, 65535); depth[j] = D >> 8; depth[j + 2] = D & 255; depth[j + 3] = 255; }
    walk[i] = q.n[1] > 0.72 && rise < 1.2 && (!q.col || q.n[1] > 0.85) ? 1 : 0; el[i] = q.p[1]; id[i] = q.col ? SURF.wood : T.paintAt(q.p[0], q.p[2], 1) > 0.4 ? SURF.stone : T.paintAt(q.p[0], q.p[2], 2) > 0.4 ? SURF.sand : T.paintAt(q.p[0], q.p[2], 0) > 0.4 ? SURF.dirt : SURF.grass;
  }
  let base = Infinity; for (let i = 0; i < N; i++) { block[i] = walk[i] ? 0 : 1; if (walk[i]) base = Math.min(base, el[i]); } const a = edt(block, w, h), b = edt(walk, w, h);
  for (let i = 0; i < N; i++) { const j = i * 4; nav[j] = Math.round(128 + (walk[i] ? a[i] : -b[i]) * 2); if (walk[i]) { nav[j + 1] = Math.round((el[i] - base) * up * 4); nav[j + 2] = id[i]; } }
  const R1 = (v) => Math.round(v * 100) / 100, spot = (e) => { const s = C.to(e.p); return { id: e.name, world: e.p.map(R1), screen: { u: R1(s[0]), v: R1(s[1]) } }; }, inside = (s) => s.screen.u >= 0 && s.screen.u < w && s.screen.v >= 0 && s.screen.v < h;
  const p0 = C.to(at), ax = [[1, 0, 0], [0, 0, 1]].map((v) => { const s = C.to(add(at, v)); return Math.abs(Math.abs(s[0] - p0[0]) - 2 * Math.abs(s[1] - p0[1])); }), err = Math.max(...ax);
  const meta = { logical_width: w, logical_height: h, ortho_px_per_m: ppm, camera: { type: 'ortho_2to1_dimetric', azimuth_deg: R1(yaw * 180 / Math.PI), elevation_deg: 30, target: at.map(R1) }, sanity_gates: { ortho_axis_error_px: err, pass: err < 0.001 }, elevation_base_m: base < 1e9 ? R1(base) : 0, surface_id: SURF, depth16: 'D = R * 256 + B, screen row of the point dropped to the ground, alpha 0 = ground', trees: W.ents.filter(isTree).map((e) => ({ ...spot(e), kind: e.k, scale: e.s[0] })).filter(inside), interacts: W.ents.filter((e) => e.role === 'npc').map(spot).filter(inside) };
  return { w, h, '02_hard_mask': hard, '05_depth16': depth, '05_walk_nav': nav, '06_water_map': wat, meta };
}
/** รวมไฟล์เป็น .zip แบบไม่บีบ (PNG บีบมาแล้ว) · files = [[ชื่อ, Uint8Array]] */
export function zip(files) {
  const tab = zip.t || (zip.t = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; })), crc = (b) => { let c = -1; for (const v of b) c = tab[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }, out = [], cen = []; let at = 0;
  const put = (l, b) => { l.push(b); return b.length; }, rec = (sig, f) => { const b = new Uint8Array(f.reduce((s, [n]) => s + n, 4)), v = new DataView(b.buffer); v.setUint32(0, sig, true); let o = 4; for (const [n, x] of f) { if (n === 2) v.setUint16(o, x, true); else v.setUint32(o, x, true); o += n; } return b; }; let size = 0;
  for (const [name, b] of files) { const nm = new TextEncoder().encode(name), c = crc(b), h = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, c], [4, b.length], [4, b.length], [2, nm.length], [2, 0]], at0 = at; at += put(out, rec(0x04034b50, h)) + put(out, nm) + put(out, b); size += put(cen, rec(0x02014b50, [[2, 20], ...h, [2, 0], [2, 0], [2, 0], [4, 0], [4, at0]])) + put(cen, nm); }
  const end = rec(0x06054b50, [[2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]]), all = [...out, ...cen, end], z = new Uint8Array(all.reduce((s, b) => s + b.length, 0)); let o = 0; for (const b of all) { z.set(b, o); o += b.length; } return z;
}
