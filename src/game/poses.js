// คลังท่านิ่ง 1,972 แบบ จาก Karada Pose (github.com/hanageruge/karada-pose, CC0) แปลงด้วย tools/poses.mjs · โหลดครั้งเดียวเมื่อใช้ · ไม่แตะ WebGL
// ref = 'lib:k:<รหัส>' ใช้เป็นท่ายืน ท่านั่ง ท่าเต้นค้าง หรือเป็นคีย์ในห้องจัดท่า
import { rigOf, bakeClip, fromCan, lows, settle } from '../engine/rig.js';
import { qAxis, qMul, qNorm } from '../engine/math.js';
export const KREF = /^lib:k:([a-z0-9-]{1,40})$/, PGROUP = { fight: 'ต่อสู้', action: 'แอ็กชัน', sports: 'กีฬา', dance: 'เต้น', gesture: 'ท่าทาง', scene: 'ชีวิตประจำวัน', basic: 'พื้นฐาน', yoga: 'โยคะ', stretch: 'ยืดเหยียด', strength: 'ออกกำลังกาย' };
export const poseRefs = (o) => [...new Set([...JSON.stringify(o?.ents || []).matchAll(/"lib:k:([a-z0-9-]{1,40})"/g)].map((m) => m[1]))];
/** ข้อที่เก็บในไฟล์ (ข้ออาวุธใช้ค่าของมือ) */
export const KEEP = ['hips', 's1', 's2', 's3', 'neck', 'head', ...['L', 'R'].flatMap((s) => ['cl', 'up', 'lo', 'ha', 'th', 'ca', 'fo', 'to'].map((k) => k + s))];
/** จุดของรูปย่อ และเส้นที่ลากระหว่างจุด */
export const DOTS = ['Head', 'Neck', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'], LINKS = [[1, 8], [1, 12], [8, 12], [2, 5], [2, 8], [5, 12], [1, 0], [2, 3], [3, 4], [5, 6], [6, 7], [8, 9], [9, 10], [10, 11], [12, 13], [13, 14], [14, 15]];
const SIZE = KEEP.length * 6 + 18 + 3 + DOTS.length * 2;
const pq = (d, o, q) => { let m = 0; for (let a = 1; a < 4; a++) if (Math.abs(q[a]) > Math.abs(q[m])) m = a; const s = q[m] < 0 ? -1 : 1, l = [0, 1, 2, 3].filter((a) => a !== m).map((a) => Math.round(Math.max(-1, Math.min(1, q[a] * s * Math.SQRT2)) * 16383) + 16384); d.setUint16(o, l[0] | ((m & 1) << 15), true); d.setUint16(o + 2, l[1] | ((m >> 1) << 15), true); d.setUint16(o + 4, l[2], true); };
const rq = (d, o) => { const r = [0, 2, 4].map((x) => d.getUint16(o + x, true)), m = (r[0] >> 15) | ((r[1] >> 15) << 1), v = r.map((x) => ((x & 32767) - 16384) / 16383 / Math.SQRT2), q = []; let c = 0; for (let a = 0; a < 4; a++) q[a] = a === m ? 0 : v[c++]; q[m] = Math.sqrt(Math.max(0, 1 - v[0] ** 2 - v[1] ** 2 - v[2] ** 2)); return q; };
/** [{ can, grip: [ซ้าย, ขวา], dots: [[x, y]], air }] → ไบต์ ท่าละขนาดเท่ากัน */
export function packPoses(l) { const u = new Uint8Array(l.length * SIZE), d = new DataView(u.buffer); l.forEach((p, i) => { let o = i * SIZE; for (const k of KEEP) { pq(d, o, p.can.q[k]); o += 6; } for (const v of [p.can.h, p.can.a.L, p.can.a.R]) for (const x of v) { d.setInt16(o, Math.round(Math.max(-8, Math.min(8, x)) * 4000), true); o += 2; } u[o++] = Math.round(p.grip[0] * 255); u[o++] = Math.round(p.grip[1] * 255); u[o++] = p.air ? 1 : 0; const X = p.dots.map((q) => q[0]), Y = p.dots.map((q) => q[1]), x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.max(...Y) - y0, s = 255 / Math.max(w, h, 1e-3); for (const q of p.dots) { u[o++] = Math.round((q[0] - x0) * s + (255 - w * s) / 2); u[o++] = Math.round(255 - (q[1] - y0) * s - (255 - h * s) / 2); } }); return u; }
const fist = (v) => [0.9 * v, v, v, v, v, 0.2 * (1 - v)];
export class Poses {
  /** get(ชื่อไฟล์) → ArrayBuffer */
  constructor(get) { this.get = get; this.by = new Map(); this.list = null; this.u = null; }
  /** โหลดรายชื่อและท่าทั้งหมด (ราว 0.5 MB) ครั้งเดียว */
  index() { return (this.ix ||= Promise.all([this.get('index.json'), this.get('poses.bin')]).then(([a, b]) => { const l = JSON.parse(new TextDecoder().decode(a)).poses; if (b.byteLength !== l.length * SIZE) throw new Error('ไฟล์ท่าไม่ครบ'); this.u = new Uint8Array(b); this.d = new DataView(b); this.list = l.map(([id, g, en, th, w, miss, air], i) => { const x = { id, i, ref: 'lib:k:' + id, group: g, label: th || en, en, miss, air: !!air, find: `${th} ${en} ${w}`.toLowerCase() }; this.by.set(id, x); return x; }); return this; }).catch((e) => { this.ix = null; throw e; })); }
  has(id) { return this.by.has(id); }
  /** ท่ากลาง ใส่ให้โครงไหนก็ได้ */
  can(id) { const x = this.by.get(id); if (!x) return null; let o = x.i * SIZE; const q = {}; for (const k of KEEP) { q[k] = rq(this.d, o); o += 6; } for (const s of ['L', 'R']) q['sl' + s] = [...q['ha' + s]]; const v = () => { const r = [0, 2, 4].map((c) => this.d.getInt16(o + c, true) / 4000); o += 6; return r; }, h = v(), L = v(), R = v(); return { h, f: 0, q, a: { L, R }, g: { L: fist(this.u[o] / 255), R: fist(this.u[o + 1] / 255) }, air: !!this.u[o + 2] }; }
  /** จุดของรูปย่อ 0–255 */
  dots(id) { const x = this.by.get(id), o = x.i * SIZE + KEEP.length * 6 + 21; return DOTS.map((_, i) => [this.u[o + i * 2], this.u[o + i * 2 + 1]]); }
  /** ท่ากลางที่วางบนพื้นพอดีสำหรับโครงนี้ ตัวอ้วนผอมต่างจากต้นทางจึงต้องเลื่อนขึ้นลง */
  fit(R, id) { const c = this.can(id); if (!c || c.air) return c; const move = (k, d) => ({ ...k, h: [k.h[0], k.h[1] - d, k.h[2]], a: { L: [k.a.L[0], k.a.L[1] - d, k.a.L[2]], R: [k.a.R[0], k.a.R[1] - d, k.a.R[2]] } }), gap = (k) => { const o = settle(R, k); return Math.min(...Object.values(lows(R, o.P, o.G))); }; let b = c, g = gap(c), k = c, l = g; for (let n = 0; n < 6 && l > 0.004 && l < 3; n++) { k = move(k, l); l = gap(k); if (Math.abs(l) < Math.abs(g)) { b = k; g = l; } } return b; }
  /** ท่านิ่งที่ยังหายใจอยู่ วนได้ */
  clip(model, id) { const R = rigOf(model), c = R && this.fit(R, id); if (!c) return null; const n = 32, dur = 3.2, tip = (q, a) => qNorm(qMul(q, qAxis([1, 0, 0], a))), K = Array.from({ length: n + 1 }, (_, i) => { const b = (1 - Math.cos(i / n * Math.PI * 2)) / 2 * 0.022; return { ...c, q: { ...c.q, s2: tip(c.q.s2, -b * 0.5), s3: tip(c.q.s3, -b), head: tip(c.q.head, b * 0.4) } }; }), o = bakeClip(R, K, n / dur, dur); o.loop = true; if (!/sword|spear|staff|\bbow\b|archer|\baxe|hammer|weapon|knife|naginata|kendo|\bgun|rifle/i.test(this.by.get(id).en)) o.bare = 1; /* ท่ามือเปล่า: เก็บอาวุธ */ return o; }
}
