// พรรณไม้เมืองร้อนและฉากสวนริมน้ำ   node qa/flora.test.mjs
import fs from 'fs'; import assert from 'assert'; import { World } from '../src/engine/world.js'; import { loadLibrary } from '../src/game/library.js'; import { FLORA, loadFlora, needsFlora } from '../src/game/flora.js'; import { gardenScene } from '../src/game/garden.js'; import { villageScene } from '../src/game/village.js'; import { rng } from '../src/engine/math.js';
Math.random = rng(5); const ok = (t) => console.log('ผ่าน', t), read = async (f) => { const b = fs.readFileSync(`web/assets/${f.includes('.') ? f : f + '.glb'}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const W = new World(); await loadLibrary(W, null, read); for (const k in FLORA) assert(!W.defs.has(k), k + ' ชื่อชนกับคลังหลัก'); await loadFlora(W, await read('flora'), (m) => m);
for (const k in FLORA) {
  const d = W.defs.get(k), g = d.model.geo, n = g.pos.length / 3, tri = [0, 0, 0]; assert(d, k);
  for (const p of g.parts) p.lods.forEach(([s, c], i) => { assert(c % 3 === 0 && s + c <= g.idx.length, k + ' ช่วงดัชนี'); tri[i] += c / 3; });
  for (const i of g.idx) assert(i < n, k + ' ดัชนีเกิน'); assert(tri[0] >= tri[1] && tri[1] >= tri[2] && tri[2] > 0, k + ' ไกลต้องเบากว่าใกล้ ' + tri); assert(tri[0] < 20000, k + ' หนัก ' + tri[0]);
  assert(Math.abs(d.model.bounds.min[1]) < 0.3, k + ' โคนต้องแตะพื้น'); assert(g.pos.every(Number.isFinite) && g.nrm.every(Number.isFinite), k);
}
ok(Object.keys(FLORA).length + ' พันธุ์ ครบสามระยะ');
const S = gardenScene(); assert(needsFlora(S) && !needsFlora(villageScene()) && !needsFlora(null)); assert.deepEqual(gardenScene().ents, S.ents, 'สร้างซ้ำต้องเหมือนเดิม'); W.load(S); assert.equal(W.ents.length, S.ents.length, 'ของในฉากไม่ครบ');
const lotus = S.ents.filter((e) => e.k === 'lotus'); assert(lotus.length > 15); for (const e of lotus) assert(W.terrain.height(e.p[0], e.p[2]) < -0.3, 'บัวต้องอยู่ในน้ำ'); for (const e of S.ents) if (e.k !== 'lotus') assert(W.terrain.height(e.p[0], e.p[2]) > -0.4, e.k + ' จมน้ำ ' + e.p);
const st = S.ents[0]; assert(!S.ents.some((e) => e !== st && Math.hypot(e.p[0] - st.p[0], e.p[2] - st.p[2]) < 2), 'จุดเริ่มโดนบัง'); ok(`สวนริมน้ำ ${S.ents.length} ชิ้น บัว ${lotus.length} กอ`);
