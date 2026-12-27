// โหมดยิงฝูง: ตารางไหล โมเดลแมง กติกา และบอทเล่นจบทั้งเกม   node qa/horde.test.mjs
import fs from 'fs'; import assert from 'assert';
import { World } from '../src/engine/world.js'; import { Flow } from '../src/engine/flow.js'; import { Marks } from '../src/engine/marks.js'; import { Particles } from '../src/engine/fx.js'; import { rng } from '../src/engine/math.js';
import { loadLibrary } from '../src/game/library.js'; import { cleanRules } from '../src/fps/data.js';
import { baseScene } from '../src/horde/base.js'; import { HordeGame } from '../src/horde/play.js'; import { HordePilot } from '../src/horde/pilot.js'; import { waveOf } from '../src/horde/data.js';
const SEED = +process.env.SEED || 1, RUNS = +process.env.RUNS || 3; Math.random = rng(SEED);
const read = async (f) => { const b = fs.readFileSync(`web/assets/${f.includes('.') ? f : f + '.glb'}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const W = new World(), { guns, foes } = await loadLibrary(W, null, read), src = baseScene(), J = JSON.stringify(src);
// ฉากและไฟล์
for (const e of src.ents) assert(W.defs.has(e.k), 'ไม่มีของ ' + e.k); W.load(JSON.parse(J)); assert.equal(W.ents.length, src.ents.length); assert.deepEqual(W.save().rules, { mode: 'horde', waves: 5, mates: 2 });
assert.deepEqual(cleanRules({ mode: 'horde', waves: 99, mates: -3 }), { mode: 'horde', waves: 12, mates: 0 }); assert.deepEqual(cleanRules({ mode: 'horde' }), { mode: 'horde', waves: 5, mates: 2 }); console.log('ผ่าน ฉากและกติกา');
// โมเดล: ผิวหันออกและไม่มีค่าเสีย
for (const [k, m] of Object.entries(foes)) { const g = m.geo; assert(![...g.pos, ...g.nrm, ...g.col].some((v) => !Number.isFinite(v)), k + ' มีค่าเสีย'); assert.equal(g.parts.reduce((n, p) => n + p.count, 0), g.idx.length, k + ' กลุ่มผิวไม่ครบ'); let ok = 0, n = 0; for (let i = 0; i < g.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((j) => g.idx[i + j] * 3), P = (o) => [g.pos[o], g.pos[o + 1], g.pos[o + 2]], u = P(a), v = P(b).map((x, j) => x - u[j]), w = P(c).map((x, j) => x - u[j]), f = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]]; if (Math.hypot(...f) < 1e-7) continue; n++; if (f[0] * g.nrm[a] + f[1] * g.nrm[a + 1] + f[2] * g.nrm[a + 2] > 0) ok++; } assert(ok / n > 0.98, `${k} ผิวกลับด้าน ${ok}/${n}`); } console.log('ผ่าน โมเดลแมง');
const fx = new Particles(), G = new HordeGame({ world: W, guns, foes, fx, sound: {} });
G.begin(); assert.equal(G.nests.length, 4, 'รังต้องเดินถึงฐานได้ทุกจุด'); console.log('ช่องเดิน', G.grid.n);
// ตารางไหลเทียบกับ A*
{ const F = new Flow(G.grid); assert(F.aim([G.home.p])); assert(!F.aim([G.home.p]), 'เป้าเดิมไม่ต้องคำนวณใหม่'); let t = performance.now(); for (let i = 0; i < 20; i++) { F.key = ''; F.aim([G.grid.any()]); } console.log('ตารางไหลครั้งละ', ((performance.now() - t) / 20).toFixed(2), 'ms'); F.aim([G.home.p]);
  for (const n of G.nests) { let p = G.grid.p(G.grid.near(n, 6)), k = 0; const d = F.dist(p); while (F.dist(p) > 0.7 && k++ < 400) p = F.next(p); assert(F.dist(p) <= 0.7, 'เดินตามตารางแล้วไม่ถึง'); const a = G.grid.path(G.grid.p(G.grid.near(n, 6)), G.home.p); let l = 0; for (let i = 1; i < a.length; i++) l += Math.hypot(a[i][0] - a[i - 1][0], a[i][2] - a[i - 1][2]); assert(d < l * 1.25 && d > l * 0.75, `ระยะต่างจาก A* ${d} ${l}`); } console.log('ผ่าน ตารางไหล'); }
// เอฟเฟกต์แผ่น: ล้นบัฟเฟอร์แล้วไม่พัง
{ const M = new Marks(() => 0); for (let i = 0; i < 400; i++) { M.mark([i, 0, 0], 3, 1, [1, 0, 0]); M.lane([0, 0, i], [1, 0, 0], 9, 1, 1, [1, 0, 0]); M.bolt([0, 0, 0], [i, 1, 1], 0.1, 1, [1, 1, 1]); } M.update(0.1, [0, 5, 5]); assert(M.n > 0 && M.n * 7 <= M.data.length); assert(!M.data.subarray(0, M.n * 7).some(Number.isNaN)); M.update(5, [0, 5, 5]); assert.equal(M.n, 0); console.log('ผ่าน เอฟเฟกต์แผ่น'); }
assert.equal(waveOf(5, 5).boss, 1); assert.equal(waveOf(4, 5).boss, 0); assert.equal(waveOf(1, 1).boss, 1); G.end(); assert.equal(W.play, false);
// ผู้เล่นปีนหน้าผาหนีฝูงไม่ได้
{ G.begin(); G.start(); G.waves = () => {}; for (const yaw of [0, 0.8, 1.6, 2.4, 3.2, 4, 4.8, 5.6]) { const a = G.me; a.ch.p = [...G.home.p]; a.safe = null; for (let i = 0; i < 60 * 14; i++) { a.yaw = yaw; G.update(1 / 60, { x: Math.sin(i / 50) * 0.7, y: 1, sprint: true, hit: i % 40 ? {} : { jump: 1, dash: 1 } }); } for (let i = 0; i < 120; i++) G.update(1 / 60, { x: 0, y: 0, hit: {} }); /* รอให้ลงพื้นก่อนวัด */ const n = G.grid.near([a.ch.p[0], undefined, a.ch.p[2]], 6); assert(n >= 0 && Math.abs(G.grid.y[n] - a.ch.p[1]) < 4, `หลุดพื้นที่เดิน ${a.ch.p}`); } delete G.waves; G.end(); console.log('ผ่าน ขอบสนาม'); }
// บอทเล่นทั้งเกม
const res = []; for (const level of [0, 1, 2]) for (let r = 0; r < RUNS; r++) {
  G.begin(); G.opt.level = level; G.start(); const P = new HordePilot(G); let k = 0, peak = 0, ms = 0, stuck = 0; const at = new Map();
  while (G.phase !== 'end' && k++ < 60 * 900) { const t = performance.now(); G.update(1 / 60, P.think(1 / 60)); fx.update(1 / 60, G.cam.p); ms += performance.now() - t; peak = Math.max(peak, G.foes.length); if (k % 60 === 0) { const e = [], c = []; G.draw(e, c); for (const o of [...e, ...c]) assert(o.model && o.M && ![...o.M].some(Number.isNaN), 'เมทริกซ์เสีย'); assert(![...G.cam.p, ...G.cam.dir].some(Number.isNaN), 'กล้องเสีย'); } if (k % 600 === 0) for (const f of G.foes) if (f.alive && f.kind !== 'fly') { const o = at.get(f); if (o && Math.hypot(o[0] - f.p[0], o[2] - f.p[2]) < 0.4 && Math.hypot(f.p[0] - G.me.ch.p[0], f.p[2] - G.me.ch.p[2]) > 8) stuck++; at.set(f, [...f.p]); } }
  assert.equal(G.phase, 'end', `เกมไม่จบ ระลอก ${G.wave} เหลือ ${G.left}`); res.push({ level, won: G.won, wave: G.wave, t: Math.round(G.t), kills: G.kills, peak, ms: +(ms / k).toFixed(2), stuck, acc: Math.round(G.used.hits / G.used.shots * 100) }); console.log(JSON.stringify(res.at(-1))); G.end();
}
assert(res.every((r) => r.stuck <= 2), 'มีตัวค้างกับที่'); assert(res.filter((r) => r.level === 0 && r.won).length >= Math.ceil(RUNS / 2), 'ระดับง่ายบอทควรชนะเป็นส่วนใหญ่');
// เล่นจบแล้วฉากต้องกลับเหมือนเดิม
W.load(JSON.parse(J)); assert.equal(W.ents.length, src.ents.length); console.log('ALL OK');
