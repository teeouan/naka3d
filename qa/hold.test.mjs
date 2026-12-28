// อาวุธไม่ทะลุตัวตอนเดินและกระโดด และช่องท่าในเกมเล่นท่าชุดใหม่จริง   node qa/hold.test.mjs
import fs from 'fs'; import assert from 'assert';
import { World } from '../src/engine/world.js'; import { loadLibrary } from '../src/game/library.js'; import { rigOf, reader } from '../src/engine/rig.js'; import { SCULPT } from '../src/game/cast.js';
import { WALKS, JUMPS, walkAct, jumpActs } from '../src/moves/motion.js'; import { weaponOf, clearance, holdWalk, holdJump } from '../src/moves/hold.js';
const W = new World(); await loadLibrary(W, null, async (f) => { const b = fs.readFileSync('web/assets/' + (f.includes('.') ? f : f + '.glb')); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); });
let worst = [9], was = 9, n = 0; const low = [];
for (const k of Object.keys(SCULPT)) {
  const m = W.cast.model(W.sets.get('p_' + k).items[0].char), R = rigOf(m); if (!weaponOf(R)) continue; n++;
  const see = (id, a, b) => { const c = clearance(R, b); was = Math.min(was, clearance(R, a)); if (c < worst[0]) worst = [c, k, id]; if (c < 0) low.push(`${k} ${id} ${c.toFixed(2)}`); };
  for (const id in WALKS) { const a = walkAct(id, R); see(id, a, holdWalk(R, a)); } for (const id in JUMPS) { const a = jumpActs(id, R), b = holdJump(R, a); for (const s in a) see(id + '.' + s, a[s], b[s]); }
}
console.log(`ตัวที่ถืออาวุธ ${n} · ใกล้ตัวสุดเดิม ${was.toFixed(2)} ใหม่ ${worst[0].toFixed(2)} (${worst.slice(1).join(' ')}) · ต่ำกว่าศูนย์ ${low.length}/${n * 32}: ${low.join(', ')}`);
assert(n > 10 && worst[0] > -0.1 && low.length < n * 32 * 0.04, 'อาวุธทะลุตัว');
for (const k of ['kla', 'tonhom', 'phupha']) for (const w of Object.keys(WALKS)) for (const j of [Object.keys(JUMPS)[Object.keys(WALKS).indexOf(w)]]) {
  const c = structuredClone(W.sets.get('p_' + k).items[0].char); c.mv = { ...c.mv, walk: 'lib:w:' + w, jump: 'lib:j:' + j }; const m = W.cast.model(c), v = W.lib.moves(c, m), C = m.clips, R = rigOf(m);
  assert(v.walk.startsWith('~lib:w:') && C[v.walk].loop, 'ช่องเดิน'); assert(Math.abs(v.pace[0] - walkAct(w, R).speed * R.leg * (m.scale || 1)) < 1e-6, 'ความเร็วเดิน');
  assert(v.jump.includes(j) && v.fall.includes(j + '.air') && v.land.includes(j + '.land') && C[v.fall].loop && !C[v.land].loop && Math.abs(v.leap - C[v.land].dur) < 1e-9, 'ช่องกระโดด');
}
// ท่าที่ยืมมา (วิ่ง กระโดด กลิ้ง โดนตี): อาวุธไม่ผ่านตัวหรือพื้น ไม่พลิกกะทันหัน และความเร็วตรงกับเท้า
{ let min = [9], spin = [0]; for (const k of Object.keys(SCULPT)) { const ch = W.sets.get('p_' + k).items[0].char, m = W.cast.model(ch), R = rigOf(m), v = W.lib.moves(ch, m); assert(v.pace?.length === 3 && v.pace.every((x) => x > 0.4 && x < 7), k + ' ความเร็ว ' + v.pace); if (!weaponOf(R)) continue;
  for (const s of ['run', 'sprint', 'jump', 'fall', 'land', 'roll', 'hit']) { const c = m.clips[v[s]], r = reader(m, c), n = Math.round(c.dur * 30), K = Array.from({ length: n + 1 }, (_, i) => r(Math.min(c.dur - 1e-4, c.dur * i / n))), g = clearance(R, { keys: K }); if (g < min[0]) min = [g, k, s]; if (s !== 'roll') for (let i = 1; i <= n; i++) { const d = Math.abs(K[i].q.slR.reduce((a, x, j) => a + x * K[i - 1].q.slR[j], 0)), a = 2 * Math.acos(Math.min(1, d)) * 57.3; if (a > spin[0]) spin = [a, k, s]; } } }
  console.log('ท่ายืม ใกล้ตัวสุด', min[0].toFixed(2), ...min.slice(1), '· หมุนต่อเฟรมมากสุด', spin[0].toFixed(0) + '°', ...spin.slice(1)); assert(min[0] > -0.1, 'ท่ายืมอาวุธทะลุตัว'); assert(spin[0] < 60, 'อาวุธพลิก'); }
assert.equal(W.lib.clip(W.cast.model(W.sets.get('p_kla').items[0].char), 'lib:w:constructor'), null); console.log('ผ่านทั้งหมด');
