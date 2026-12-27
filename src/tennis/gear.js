// โมเดลของเทนนิส: ตาข่าย ไม้ ลูก วงบอกจุด และคนดูที่อบท่านั่งเป็นโมเดลนิ่ง
import { boundsOf } from '../engine/gltf.js';
import { coarse } from '../engine/kit.js';
import { Animator } from '../engine/anim.js';
import { cleanChar, PRESETS } from '../game/cast.js';
import { netAt } from './ball.js';
const TAU = Math.PI * 2;
/** g = ตัวช่วยปั้นรูปจาก library.js */
export async function loadTennis(W, up, { cube, lathe, join, triOf, shape }) {
  const box = (a, b, w) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return triOf(cube(), [w, l, w], [a[0], a[1], 0], -Math.atan2(d[0], d[1])); }, B = (s, p) => triOf(cube(), s, p), X = 6.36, net = [];
  for (let x = -X; x < X; x += 0.26) net.push(B([0.024, netAt(x) - 0.03, 0.02], [x, 0.02, 0])); for (let i = 0; i < 16; i++) { const a = -X + i * X / 8, b = a + X / 8; for (let y = 0.1; y < 0.86; y += 0.2) net.push(box([a, y * netAt(a) / 0.914], [b, y * netAt(b) / 0.914], 0.024)); }
  const tape = []; for (let i = 0; i < 16; i++) { const a = -X + i * X / 8, b = a + X / 8, h = (x) => netAt(x) - 0.035; tape.push(...triOf(cube(), [Math.hypot(b - a, h(b) - h(a)) + 0.01, 0.07, 0.035], [(a + b) / 2, (h(a) + h(b)) / 2 - 0.035, 0], Math.atan2(h(b) - h(a), b - a))); } tape.push(...B([0.055, 0.9, 0.03], [0, 0, 0]));
  const m = join(...net, tape), n = net.reduce((s, l) => s + l.length, 0) * 3, all = m.geo.idx.length, base = m.geo.parts[0].mat; m.geo.parts = [{ mat: { ...base, base: [0.03, 0.045, 0.04, 1], rough: 0.9, gl: null }, start: 0, count: n }, { mat: { ...base, base: [0.92, 0.93, 0.88, 1], rough: 0.8, gl: null }, start: n, count: all - n }]; W.def('net', { label: 'ตาข่ายเทนนิส', group: 'arena', model: await up(m), role: 'deco', col: 'none' });
  // ไม้: ด้ามอยู่ในมือ หัวไม้ชี้ +y หน้าไม้หัน z
  const P = (i, k = 1) => [Math.sin(i / 20 * TAU) * 0.128 * k, 0.5 + Math.cos(i / 20 * TAU) * 0.165 * k], fr = []; for (let i = 0; i < 20; i++) fr.push(box(P(i), P(i + 1), 0.024)); fr.push(box([0, 0.12], [-0.065, 0.36], 0.02), box([0, 0.12], [0.065, 0.36], 0.02)); const grip = [...B([0.034, 0.26, 0.03], [0, -0.11, 0])], str = []; for (let i = -4; i <= 4; i++) { const x = i * 0.026, y = Math.sqrt(1 - (x / 0.124) ** 2) * 0.16; str.push(...B([0.006, y * 2, 0.004], [x, 0.5 - y, 0])); } for (let i = -5; i <= 5; i++) { const y = i * 0.027, x = Math.sqrt(1 - (y / 0.16) ** 2) * 0.124; str.push(...B([x * 2, 0.006, 0.004], [0, 0.5 + y, 0])); }
  const racket = async (c) => { const f = fr.flat(), r = join(f, grip, str), a = f.length * 3, b = grip.length * 3, q = r.geo.parts[0].mat; r.geo.parts = [[c, 0, a, 0.25], [[0.05, 0.05, 0.06], a, b, 0.9], [[0.85, 0.87, 0.8], a + b, str.length * 3, 0.6]].map(([k, start, count, rough]) => ({ mat: { ...q, base: [...k, 1], rough, gl: null }, start, count })); return up(r); };
  const sph = (k) => lathe(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [i % 8 ? Math.sin(a) * k : 0, -Math.cos(a) * k]; }), 12, (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); });
  const o = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, b = (i + 1) / 36 * TAU, p = (t, r) => [Math.cos(t) * r, 0, -Math.sin(t) * r]; o.push([...p(a, 0.82), ...p(a, 1), ...p(b, 1)], [...p(a, 0.82), ...p(b, 1), ...p(b, 0.82)]); }
  return { rackets: [await racket([0.9, 0.42, 0.05]), await racket([0.06, 0.3, 0.75])], ball: await up(sph(0.085)), ring: await up(shape(o)) };
}
const FANS = [['villager', '#c8503c'], ['merchant', '#4a7fb5'], ['archer', '#e9a63a'], ['ninja', '#5f9e97'], ['wizard', '#8a5fa8'], ['villager', '#e4dcc8']];
/** คนดู: อบท่านั่งและท่าลุกเชียร์ของแต่ละแบบ คืน [[นั่ง, เชียร์], ...] */
export async function bakeFans(cast, up) {
  const bake = async (m, clip, at) => { const A = new Animator(m), g = m.geo, n = g.pos.length / 3; A.play(m.clips[clip] ? clip : 'Idle', { at }); A.update(0.001); const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { const w = g.we[i * 4 + c]; if (!w) continue; const o = g.jo[i * 4 + c] * 16, p = A.pal; for (let r = 0; r < 3; r++) { pos[i * 3 + r] += w * (p[o + r] * g.pos[i * 3] + p[o + 4 + r] * g.pos[i * 3 + 1] + p[o + 8 + r] * g.pos[i * 3 + 2] + p[o + 12 + r]); nrm[i * 3 + r] += w * (p[o + r] * g.nrm[i * 3] + p[o + 4 + r] * g.nrm[i * 3 + 1] + p[o + 8 + r] * g.nrm[i * 3 + 2]); } } const idx = [], parts = []; for (const q of g.parts) { const t = coarse(g.idx.subarray(q.start, q.start + q.count), pos, 0.055); if (t.length) parts.push({ mat: { ...q.mat, two: true }, start: idx.length, count: t.length }); for (const v of t) idx.push(v); } return up({ geo: { pos, nrm, uv: g.uv, jo: null, we: null, col: g.col, idx: Uint32Array.from(idx), parts }, bounds: boundsOf(pos), skin: null, clips: {} }); };
  const out = []; for (const [k, main] of FANS) { const c = PRESETS[k][2], m = cast.model(cleanChar({ ...c, r: '', l: '', cape: '', hat: '', c: { ...c.c, main } })); out.push([await bake(m, 'Sit_Floor_Idle', 0.3), await bake(m, 'Cheer', 0.45)]); } return out;
}
