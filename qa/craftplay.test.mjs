// โหมดสร้างเมืองแบบไม่วาดภาพ: เดินด้วยตัวละครจริงบนแผนที่จริง แล้วเล่นจนตั้งเมือง ขุดพื้น บันทึก เปิดคืน   node qa/craftplay.test.mjs
import fs from 'fs'; import assert from 'assert';
import { World } from '../src/engine/world.js'; import { loadLibrary } from '../src/game/library.js'; import { Particles, Trail } from '../src/engine/fx.js'; import { Character } from '../src/engine/physics.js'; import { rng } from '../src/engine/math.js';
import { craftScene } from '../src/craft/gen.js'; import { CraftGame } from '../src/craft/play.js'; import { center, near, key, unkey, SMALL, disc, mid } from '../src/craft/hex.js'; import { BUILDS, NODES } from '../src/craft/data.js';
Math.random = rng(5); const mem = {}, ok = (t) => console.log('ผ่าน', t);
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
const read = async (f) => { const b = fs.readFileSync(`web/assets/${f.includes('.') ? f : f + '.glb'}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const W = new World(), M = await loadLibrary(W, null, read), sc = craftScene(42); W.load(JSON.parse(JSON.stringify(sc)));
assert.equal(W.ents.length, sc.ents.length, 'ของในฉากครบ'); const saved = JSON.stringify(W.save()); W.load(JSON.parse(saved)); assert.equal(JSON.stringify(W.save()), saved, 'เซฟฉากแล้วเปิดคืนเหมือนเดิม');
let said = ''; const hud = new Proxy({ note(t) { said = t; } }, { get: (o, k) => o[k] ?? (k === 'modal' ? null : () => { }), set: () => true });
const G = new CraftGame({ world: W, models: M, fx: new Particles(), trail: new Trail(), sound: { fx() { } }, hud }, M.craft), T = W.terrain, h0 = T.h.slice(); G.begin();

// ---------- ขึ้นลงขั้นบันได: ต่างหนึ่งขั้นต้องเดินขึ้นได้ ----------
{
  const S = G.S, n = [0, 0, 0, 0], P = { height: (x, z) => T.height(x, z), terrain: T, g: -22, bodies: [], sphere: () => null, ray: () => null };
  const climb = (a, b) => { const C = new Character(P, [a[0], T.height(...a), a[1]]); for (let i = 0; i < 260; i++) { const v = [b[0] - C.p[0], b[1] - C.p[2]], l = Math.hypot(...v) || 1; if (l < 0.6) return true; C.move(1 / 60, [v[0] / l * 5, 0, v[1] / l * 5]); } return Math.hypot(C.p[0] - b[0], C.p[2] - b[1]) < 1; };
  for (const [k, c] of S.lv) { if (c.e < 0) continue; const h = unkey(k); for (const q of near(h)) { const d = (S.lv.get(key(q))?.e ?? -9) - c.e; if (d === 1 || d === 2) n[d - 1 + (climb(center(h), center(q)) ? 0 : 2)]++; } }
  console.log('ขึ้นหนึ่งขั้น ได้/ติด', n[0], n[2], '· สองขั้น ได้/ติด', n[1], n[3]); assert(n[0] > 50 && n[2] <= n[0] * 0.02, 'หนึ่งขั้นต้องเดินขึ้นได้');
}
// ---------- มือของบอท ----------
const step = (o = {}) => { G.update(1 / 60, { x: 0, y: 0, hit: {}, ...o }); G.extra({ ents: [], sel: [] }); }, wait = (s) => { for (let i = 0; i < s * 60; i++) step(); }, P = () => G.P.ch.p, face = (x, z) => { G.yaw = Math.atan2(P()[0] - x, P()[2] - z); }, off = (p) => Math.hypot(p[0] - P()[0], p[2] - P()[2]);
/** เดินไปหาจุด ติดแล้วกระโดดและเบี่ยงข้าง */
const go = (x, z, r) => {
  let lp = [...P()], side = 0, dir = 1; for (let t = 1; t < 60 * 40; t++) {
    if (off([x, 0, z]) <= r) return true; face(x, z); if (side > 0) side--; step({ y: 1, x: side > 0 ? dir : 0, hit: side === 40 ? { jump: 1 } : {}, jump: side > 25 });
    if (t % 30 === 0) { if (off(lp) < 0.5) { side = 45; dir = -dir; } lp = [...P()]; }
  } return false;
};
const labor = (t) => {
  const p = t.e.p, over = () => (t.kind ? t.hp <= 0 : t.done); if (!go(p[0], p[2], t.kind ? (NODES[t.kind].tool === 'pick' ? 2.2 : 1.6) : 3.6)) return false;
  for (let n = 0; !over() && n < 90; n++) { if (G.S.sta < 8) wait(9); face(p[0], p[2]); step(); G.tg = t; if (!G.work) step({ hit: { act: 1 } }); wait(0.8); } return over();
};
const want = (c) => {
  let bad = 0; for (const k in c) while ((G.S.inv[k] || 0) < c[k]) {
    const kind = Object.keys(NODES).find((n) => NODES[n].out[0][0] === k), l = G.S.nodes.filter((n) => n.kind === kind && n.hp > 0 && !n.bad).sort((a, b) => off(a.p) - off(b.p))[0]; assert(l, 'หา ' + k); if (!labor(l)) { l.bad = 1; assert(++bad < 8, `ทำงานกับ ${kind} ไม่ได้ ${said}`); }
  }
};
want({ wood: 4, stone: 4, fiber: 4 }); wait(1.5); assert(G.S.nodes.some((n) => n.hp <= 0 && n.e.hidden)); ok('เดินไปเก็บไม้ หิน ใยพืช เวลา ' + G.time.toFixed(0) + ' วิ');
for (const id of ['axe1', 'hammer1']) { want({ wood: 4, stone: 3, fiber: 3 }); G.craftStart(id); assert(G.job, said); wait(2.2); } assert(G.S.tool.axe && G.S.tool.hammer); ok('ทำเครื่องมือ');
/** วางอาคารผ่านปุ่มจริง แล้วลงแรงจนเสร็จ */
const put = (k, cells) => {
  G.setMode('build', k); wait(0.2); const h = cells.find((h) => !G.S.placeErr(k, h)); assert(h, 'ที่วาง ' + k); const c = center(h, SMALL); go(c[0], c[1], 5); G.cell = h; G.press(); const b = G.S.B.at(-1); assert.equal(b?.k, k, said); assert(!b.e.col, 'ไซต์ยังไม่ชน');
  want(Object.fromEntries(Object.entries(BUILDS[k].cost).map(([i, n]) => [i, n - (b.mat[i] || 0)]))); assert(labor(b), `สร้าง ${k} ${said}`); assert(b.e.col || b.e.def.col === 'none', 'สร้างเสร็จแล้วต้องชน'); return b;
};
want(BUILDS.totem.cost); put('totem', disc([0, 0], 3)); assert.equal(G.S.claim.size, 7); ok('ตั้งเมือง เวลา ' + (G.time / 60).toFixed(1) + ' นาที');
const mine = () => [...G.S.claim].flatMap((k) => disc(mid(unkey(k)), 1)), cells = () => [...G.S.lv.keys()].map(unkey); want(BUILDS.bench.cost); const bench = put('bench', mine()); go(bench.e.p[0], bench.e.p[2], 4); assert(G.close().has('bench')); ok('โต๊ะช่าง');
G.S.inv.plank = 30; G.S.inv.brick = 30; const home = put('house', mine()); assert(home.npc && G.np.includes(home.npc)); assert.equal(G.S.count('house'), 1); wait(3); ok('บ้านและลูกบ้าน');

// ---------- เขตเมืองและพื้น ----------
G.S.inv.wood = 60; G.S.inv.stone = 60; G.setMode('land'); { const c = cells().find((h) => !G.S.claimErr(h)), tap = () => { G.cell = c; G.press(); return G.S.claim.has(key(c)); }; assert(tap(), said); assert(tap(), 'คืนช่องต้องกดสองครั้ง'); assert(!tap()); assert(tap()); }
G.S.tool.shovel = 2; let dug = null; const free = (h) => !G.S.claimErr(h) && !G.S.nodes.some((n) => n.hp > 0 && Math.hypot(n.p[0] - center(h)[0], n.p[2] - center(h)[1]) < 4.5);
for (let i = 0; i < 12 && !dug; i++) { dug = [...G.S.claim].map(unkey).find((h) => !G.S.digErr(h, -1)); if (!dug) G.S.claimAdd(cells().find(free) || cells().find((h) => !G.S.claimErr(h))); } assert(dug, 'ช่องให้ขุด');
{
  const c = center(dug), y = T.height(...c); go(c[0], c[1], 2.5); G.setMode('down'); wait(0.2); for (let i = 0; i < 30 && T.height(...c) > y - 0.5; i++) { G.S.sta = 100; G.cell = dug; if (!G.work) G.press(); wait(0.8); }
  assert(Math.abs(y - T.height(...c) - 0.9) < 0.05, 'พื้นลดหนึ่งขั้น ' + said); G.setMode('work'); go(c[0], c[1], 1); wait(0.5); assert(Math.abs(P()[1] - T.height(P()[0], P()[2])) < 0.25, 'ยืนบนพื้นที่ขุดแล้ว');
} ok('ขยายเขตและขุดพื้น');

// ---------- บันทึก เปิดคืน รื้อ ----------
const state = () => JSON.stringify({ ...G.S.save(), t: 0, sta: 0 }), now = state(), hd = T.h.slice(); G.end(); assert(T.h.every((v, i) => v === h0[i]), 'หยุดเล่นแล้วพื้นในฉากกลับเหมือนเดิม');
W.setEnts(JSON.parse(saved).ents); assert.equal(JSON.stringify(W.save()), saved, 'ฉากที่ผู้ใช้ทำไว้ไม่เปลี่ยน'); G.begin(); assert.equal(state(), now, 'เปิดเมืองเดิม'); assert(T.h.every((v, i) => Math.abs(v - hd[i]) < 1e-5), 'พื้นที่ขุดไว้กลับมา');
assert.equal(G.S.B.filter((b) => b.e).length, 3); assert(P()[1] > 0.3); wait(1); G.S.raze(G.S.B.find((b) => b.k === 'house')); G.events(); assert(!W.ents.some((e) => e.name === 'บ้านเล็ก')); wait(0.5); G.wipe(); G.end(); assert.equal(Object.keys(mem).length, 0); ok('บันทึก เปิดคืน รื้อ เริ่มใหม่');
