// ปรับความคมชัดตามแรงเครื่อง   node qa/pace.test.mjs
import assert from 'assert'; import { Pace } from '../src/engine/pace.js';
/** เครื่องจำลอง: hz = จอ, cost = ms ที่สเกล 1 (โตตามจำนวนจุด) */
const run = (hz, cost, n = 80, o = { max: 1.7 }) => { const P = new Pace(o), v = 1000 / hz; let s = 1, moves = 0, bad = 0; for (let i = 0; i < n; i++) { const c = (typeof cost === 'function' ? cost(i) : cost) * (0.35 + 0.65 * s * s), m = Math.ceil(c / v - 1e-6) * v; if (i > n / 2 && m > 17.5) bad++; const q = P.feed(m, m * 1.05, s); if (q != null) { s = q; moves++; } } return { s, moves, bad }; }, ok = (t) => console.log('ผ่าน', t);
for (const hz of [60, 90, 120]) { const r = run(hz, 3); assert.equal(r.s, 1.7); assert(r.moves <= 6); } ok('เครื่องแรง ขึ้นถึงเพดานทั้งจอ 60 90 120 Hz');
{ const r = run(60, 11); assert(r.s > 1 && r.s < 1.7 && !r.bad, JSON.stringify(r)); assert(r.moves < 8, 'แกว่งขึ้นลง'); ok('เครื่องกลาง หยุดที่จุดที่ยังลื่น ไม่แกว่ง ' + r.s); }
{ const r = run(60, 40); assert.equal(r.s, 0.7); ok('เครื่องช้า ลดถึงขั้นต่ำ'); }
{ const r = run(60, (i) => (i < 40 ? 4 : 14), 160); assert(r.s < 1.7 && !r.bad, JSON.stringify(r)); ok('เครื่องร้อนแล้วช้าลง ถอยเอง ' + r.s); }
{ const P = new Pace({ max: 1.7 }); let s = 1; for (let i = 0; i < 30; i++) s = P.feed(11, 30, s) ?? s; assert.equal(s, 1); ok('ยังสะดุดอยู่ ไม่เพิ่ม'); }
