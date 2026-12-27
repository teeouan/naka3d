// โหมดยิง: คลัง แผนที่ ตารางเดิน กติกา และบอท 5 ต่อ 5 เล่นจบทั้งเกม   node qa/fps.test.mjs
import fs from 'fs';
import assert from 'assert';
import { World } from '../src/engine/world.js';
import { loadLibrary } from '../src/game/library.js';
import { dockScene } from '../src/fps/dock.js';
import { Match } from '../src/fps/match.js';
import { rayLimb } from '../src/fps/shoot.js';
import { Particles } from '../src/engine/fx.js';
import { GUNS, harm, cleanRules, yawTo, EYE } from '../src/fps/data.js';
import { rng } from '../src/engine/math.js';
// ล็อกเลขสุ่มให้ผลซ้ำเดิมทุกครั้ง เปลี่ยนชุดด้วย SEED=<เลข>
Math.random = rng(+process.env.SEED || 1);

const read = async (f) => { const b = fs.readFileSync(`web/assets/${f.includes('.') ? f : f + '.glb'}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const W = new World(), { guns } = await loadLibrary(W, null, read), src = dockScene(), J = JSON.stringify(src), fx = new Particles(), snd = {};

// ---------- ฉากและข้อมูล ----------
for (const e of src.ents) assert(W.defs.has(e.k), 'ไม่มีของ ' + e.k);
W.load(JSON.parse(J)); assert.equal(W.ents.length, src.ents.length);
const s1 = JSON.stringify(W.save()); W.load(JSON.parse(s1)); assert.equal(JSON.stringify(W.save()), s1); assert.equal(W.rules.mode, 'bomb');
assert.equal(cleanRules({ mode: 'x' }), null); assert.equal(cleanRules({ mode: 'constructor' }), null); assert.equal(cleanRules({ mode: 'tdm', limit: 9e9 }).limit, 100);
for (const id in GUNS) assert(guns.get(id), 'ไม่มีโมเดล ' + id);
assert.deepEqual(harm(31, 'head', GUNS.rifle, 0, false), [124, 0]); assert(harm(31, 'body', GUNS.rifle, 100, true)[0] < 31);
assert(rayLimb([0, 0, 0], [0, 0, -1], [0, -1, -5], [0, 1, -5], 0.2) > 4.7); assert.equal(rayLimb([0, 0, 0], [0, 0, -1], [1, -1, -5], [1, 1, -5], 0.2), null);
console.log('ผ่าน ฉาก', W.ents.length, 'ชิ้น', (s1.length / 1024) | 0, 'KB');

const make = () => new Match({ world: W, guns, fx, sound: { shot(n) { snd[n] = (snd[n] || 0) + 1; } }, hole: guns.get('hole') }), idle = { x: 0, y: 0, hit: {} };
let G = make(); const t0 = Date.now(); G.begin();
console.log('ตารางเดิน', G.grid.n, 'ช่อง', Date.now() - t0, 'ms จุดวาง', G.sites.map((s) => `${s.n} คุม ${s.holds.length} เฝ้า ${s.guard.length}`).join(' · '));
assert(G.grid.n > 4000); assert.equal(G.sites.length, 2);
for (const h of G.home) {
  assert.equal(new Set(h.spots.map(String)).size, 5);
  for (const s of G.sites) { const p = G.grid.path(h.p, s.c); assert(p, 'ไปจุดวางไม่ได้'); const L = p.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - p[i - 1][0], q[2] - p[i - 1][2]) : 0), 0); console.log('  ทางไป', s.n, L.toFixed(0), 'ม.'); assert(L < 110); }
}

// ---------- ผู้เล่นคนเดียว ----------
{
  G.start({ side: 1, skill: 0 }); const a = G.me; assert.equal(a.side, 1); assert.equal(G.live(0).length, 5);
  assert.equal(G.why(a, 'rifle'), 'ขายเฉพาะหน่วยจู่โจม'); assert.equal(G.why(a, 'ak'), 'เงินไม่พอ');
  a.cash = 9000; for (const id of ['ak', 'helm', 'nade', 'can']) assert(G.buy(a, id), id); assert.equal(a.cash, 9000 - 2700 - 1000 - 600); assert(!G.buy(a, 'nade'));
  const p0 = [...a.ch.p]; for (let i = 0; i < 20; i++) G.update(1 / 60, { ...idle, y: 1 }); assert(Math.hypot(a.ch.p[0] - p0[0], a.ch.p[2] - p0[2]) < 0.05, 'ช่วงพักเดินได้');

  // เหลือคู่ซ้อมหนึ่งคนยืนนิ่ง ปิดการตัดสินไว้ก่อน
  const v = G.list.find((q) => q.side === 0), judge = G.judge; for (const q of G.list) if (q !== a && q !== v) q.alive = false;
  G.judge = () => { }; G.phase = 'live'; G.clock = 100; G.t += 5;
  const put = (q, x, z) => { q.ch.p = [x, G.home[0].p[1], z]; q.ch.v = [0, 0, 0]; };
  const step = (o, n = 1) => { for (let i = 0; i < n; i++) { v.ai = { at: 1e9, wait: 1e9, calm: 1e9, goal: null }; G.update(1 / 60, { ...idle, ...o, hit: i ? {} : o?.hit || {} }); } };
  const aim = (y, q = v.ch.p) => { const e = G.eye(a); a.yaw = yawTo(e, q); a.pitch = Math.atan2(y - e[1], Math.hypot(q[0] - e[0], q[2] - e[2])); a.rp = a.ry = 0; };
  put(v, 0, -8); put(a, 0, 4); step({}, 30); assert(G.sees(G.eye(a), G.eye(v)), 'มีของบังแนวยิงกลาง');

  v.armor = 0; v.helm = false; aim(v.ch.p[1] + 1.15); step({ hit: { attack: 1 }, atk: true }); assert(v.hp < 100 && v.hp > 40, 'ยิงตัว เลือด ' + v.hp);
  v.hp = 100; step({}, 40); aim(v.head[1] + 0.06, v.head); step({ hit: { attack: 1 }, atk: true }); assert(!v.alive, 'ยิงหัวไม่ตาย ' + v.hp); assert.equal(a.k, 1); assert.equal(a.am.ak[0], 28);
  step({}, 40); a.pitch = 0.3; step({ atk: true }, 40); assert(a.rp > 0.05, 'ไม่มีแรงถีบ'); const n = a.am.ak[0]; assert(n < 25 && n > 18, 'กระสุนเหลือ ' + n);
  step({ hit: { reload: 1 } }); assert(a.rel); step({}, 160); assert.equal(a.am.ak[0], 30); assert(a.rp < 0.01);

  const y0 = a.ch.p[1]; let top = 0; step({ hit: { jump: 1 } }); for (let i = 0; i < 60; i++) { step({}); top = Math.max(top, a.ch.p[1] - y0); } assert(top > 0.9 && top < 1.5, 'กระโดด ' + top);
  step({ crouch: true }, 30); assert(a.crouch && Math.abs(a.eye - EYE[1]) < 0.05); step({}, 30); assert(!a.crouch);

  step({ hit: { slot: 4 } }); assert.equal(G.cur(a), 'nade'); step({}, 40); step({ hit: { attack: 1 } }); assert.equal(G.shots.length, 1); step({}, 120); assert.equal(G.shots.length, 0); assert(snd.explode);
  step({ hit: { slot: 4 } }); step({}, 40); a.pitch = 0.1; a.yaw = 0; step({ hit: { attack: 1 } }); step({}, 260); assert.equal(G.smokes.length, 1);
  const s = G.smokes[0].p, far = (x, y) => [s[0] + x, s[1] + y, s[2]]; assert(G.smoky(far(-8, 0), far(8, 0))); assert(!G.smoky(far(-8, 9), far(8, 9)));

  for (const q of G.list) q.bomb = q === a; G.bomb.st = 'carry'; a.hp = 100; assert(a.alive); assert.equal(G.useable(a), ''); a.ch.p = [...G.sites[0].c]; step({}, 10); assert.equal(G.useable(a), 'plant');
  step({ use: true }, 100); step({}); assert.equal(a.use, 0); step({ use: true }, 185); assert.equal(G.phase, 'planted'); assert.equal(G.bomb.site, 0);
  G.judge = judge; for (let i = 0; i < 60 * 41 && G.phase === 'planted'; i++) { v.alive = true; v.hp = 100; put(v, 0, 28); step({}); } assert.equal(G.phase, 'over'); assert.equal(G.score[0], 1);
  G.end(); console.log('ผ่าน ซื้อ เดิน ยิง ถีบ รีโหลด กระโดด ย่อ ขว้าง ควัน วางระเบิด ระเบิดทำงาน');
}

// ---------- บอทล้วนเล่นจนจบ ----------
let total = 0;
for (const [mode, skill] of [['bomb', 0], ['bomb', 1], ['bomb', 2], ['tdm', 1]]) {
  W.load(JSON.parse(J)); W.rules = cleanRules({ mode, team: 5, win: 4, limit: 25 }); G = make(); G.begin(); G.start({ side: 0, skill, watch: true });
  const why = {}, over = G.over; let plants = 0, off = 0, n = 0, ph = ''; G.over = function (s, w, p) { if (this.phase !== 'over') why[w] = (why[w] || 0) + 1; over.call(this, s, w, p); };
  const ms = Date.now();
  while (G.phase !== 'end' && n < 60 * 60 * 25) {
    n++; G.update(1 / 60, idle); if (G.phase === 'planted' && ph !== 'planted') plants++; ph = G.phase;
    if (n % 30 === 0) for (const a of G.live()) { assert(a.ch.p.every(Number.isFinite)); if (G.grid.near(a.ch.p, 3) < 0) off++; }
  }
  console.log(mode, 'ฝีมือ', skill, 'คะแนน', G.score.join(':'), 'วาง', plants, JSON.stringify(why), 'เวลาเกม', (n / 60) | 0, 'วิ', ((Date.now() - ms) / n).toFixed(2), 'ms/เฟรม หลุดตาราง', off, 'ปราบ', G.list.map((a) => a.k).join(','));
  assert.equal(G.phase, 'end', 'ไม่จบเกม'); assert(off < 20); assert(G.list.reduce((s, a) => s + a.k, 0) > 15); total += plants; G.end();
}
assert(total > 0, 'บอทไม่เคยวางระเบิด'); console.log('ผ่านทั้งหมด');
