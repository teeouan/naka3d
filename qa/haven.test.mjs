// ของสมจริงจาก Poly Haven: ไฟล์ครบ เครดิตครบ และฉากค่ายวางของไม่ไถล   node qa/haven.test.mjs
import fs from 'fs'; import assert from 'assert'; import { World } from '../src/engine/world.js'; import { loadLibrary } from '../src/game/library.js'; import { HAVEN, havenOf, loadHaven, holdHaven } from '../src/game/haven.js'; import { loadFlora } from '../src/game/flora.js'; import { yardScene } from '../src/game/yard.js'; import { Game } from '../src/game/game.js'; import { Particles, Trail } from '../src/engine/fx.js'; import { rng } from '../src/engine/math.js';
Math.random = rng(5); const ok = (...t) => console.log('ผ่าน', ...t), rd = (f) => { const b = fs.readFileSync('web/assets/' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const W = new World(); await loadLibrary(W, null, async (f) => rd(f.includes('.') ? f : f + '.glb'));
holdHaven(W, 'ph_cat'); assert.equal(W.defs.get('ph_cat').group, 'wait'); W.defs.delete('ph_cat'); ok('โหลดไม่ได้มีของแทน');
const doc = fs.readFileSync('ASSETS.md', 'utf8'); let all = 0;
for (const [k, o] of Object.entries(HAVEN)) {
  const b = rd(`haven/${k}.glb`); all += b.byteLength; assert(b.byteLength < 900e3, k + ' ใหญ่เกิน'); await loadHaven(W, k, b, (m) => m);
  const m = W.defs.get(k).model, g = m.geo; assert(g.pos.every(Number.isFinite) && g.nrm.every(Number.isFinite), k); assert(Math.abs(m.bounds.min[1]) < 0.02, k + ' ไม่อยู่ที่พื้น ' + m.bounds.min[1]);
  assert(doc.includes('`' + k + '`') && doc.includes('/a/' + o.src + ')') && doc.includes(o.by), 'ไม่มีเครดิต ' + k);
}
assert.equal(fs.readdirSync('web/assets/haven').filter((f) => f.endsWith('.glb')).length, Object.keys(HAVEN).length); ok(Object.keys(HAVEN).length, 'ชิ้น', (all / 1048576).toFixed(1), 'MB เครดิตครบ');
await loadFlora(W, rd('flora.glb'), (m) => m).catch((e) => console.log('พรรณไม้:', e.message)); const S = yardScene(); assert(havenOf(S).length > 25); W.load(S);
const lost = [...new Set(S.ents.filter((e) => !W.defs.has(e.k)).map((e) => e.k))]; assert.deepEqual(lost, [], 'มีของที่ไม่รู้จัก'); ok('ฉากค่าย', W.ents.length, 'ชิ้น');
const G = new Game({ world: W, fx: new Particles(), trail: new Trail(), sound: { fx() { } } }); G.begin(); for (let i = 0; i < 360; i++) G.update(1 / 60, { x: 0, y: 0, hit: {} });
for (const e of W.ents) if (e.body) { const q = e.body, h = Math.hypot(q.p[0] - q.home[0], q.p[2] - q.home[2]); assert(h < 0.6, `${e.name} ไถลไป ${h.toFixed(2)} ม.`); } ok('ของที่ดันได้ตั้งนิ่ง'); G.end();
