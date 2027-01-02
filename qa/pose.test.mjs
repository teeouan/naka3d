// ตรวจทุกชุดท่าที่อบ 120 เฟรม/วินาที: ไม่กระตุก เท้าไม่ลอย มือไม่หลุดจากอาวุธ   node qa/pose.test.mjs [ชุด]
import fs from 'fs';
import { Kit } from '../src/engine/kit.js';
import { Animator } from '../src/engine/anim.js';
import { bake } from '../src/engine/pose.js';
import { SETS } from '../src/show/sets.js';
const load = (n) => { const b = fs.readFileSync('web/assets/' + n + '.kit'); return new Kit(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const M = load('sup_m'), F = load('sup_f'); F.borrow(M); let bad = 0;
const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const JN = ['Head', 'hand_r', 'hand_l', 'lowerarm_r', 'lowerarm_l', 'calf_l', 'calf_r', 'foot_l', 'foot_r'];
for (const [k, D] of Object.entries(SETS)) {
  if (process.argv[2] && process.argv[2] !== k) continue;
  const h = D.who.hero, K = h === 'rrang' ? F : M, m = K.build([K.j.who[h], 'x.' + h], {}), B = bake(m, D.K.KEYS, D.K.OPT), N = m.skin.names, P = B.J3;
  ok(B.fps === 120 && B.frames === Math.round(B.dur * 120) + 1, `${k}: ${B.frames} เฟรม ที่ 120 เฟรม/วินาที`);
  ok(P.every((f) => f.every((q) => !q || q.every(Number.isFinite))), `${k}: ไม่มีค่าเสีย`);
  let w = 0, at = ''; const shots = D.K.SHOTS || [];
  for (const n of JN) {
    const i = N.get(n);
    for (let f = 1; f < B.frames - 1; f++) {
      if (n.endsWith('arm_l') || n === 'hand_l') if (shots.some(([t]) => Math.abs(f / 120 - t) < 0.12)) continue;
      const v = Math.hypot(...[0, 1, 2].map((c) => P[f + 1][i][c] - 2 * P[f][i][c] + P[f - 1][i][c])); if (v > w) { w = v; at = n + ' ' + (f / 120).toFixed(2); }
    }
  }
  ok(w < 0.27, `${k}: ข้อต่อไม่กระโดดข้ามเฟรม (มากสุด ${w.toFixed(3)} ม. ${at})`);
  ok(B.info.slide < 0.02, `${k}: เท้าถึงพื้นทุกเฟรมที่ยืน (พลาด ${B.info.slide.toFixed(3)} ม.)`);
  const A = new Animator(m, { ...m.clips, c: B.clip }); A.play('c', { loop: false }); let off = 0, ot = 0;
  for (let t = 0.05; t < B.dur; t += 1 / 60) {
    A.cur.t = t; A.cur.done = false; A.update(0); if (k === 'spear' && t > 5.15 && t < 6.3) continue;
    const s = B.spear(t), Q = A.mat('handslot.r'), d = [0, 1, 2].map((i) => Q[12 + i] - s.p[i]), u = d.reduce((a, v, i) => a + v * s.dir[i], 0), o = Math.hypot(...d.map((v, i) => v - s.dir[i] * u)); if (o > off) { off = o; ot = t; }
  }
  if (D.twin) {
    let o2 = 0, t2 = 0, low = 9; for (let t = 0.05; t < B.dur; t += 1 / 60) { A.cur.t = t; A.cur.done = false; A.update(0); const s = B.spear2(t), Q = A.mat('handslot.l'), d = [0, 1, 2].map((i) => Q[12 + i] - s.p[i]), u = d.reduce((a, v, i) => a + v * s.dir[i], 0), o = Math.hypot(...d.map((v, i) => v - s.dir[i] * u)); if (o > o2) { o2 = o; t2 = t; } for (const q of [s, B.spear(t)]) low = Math.min(low, q.p[1] + q.dir[1] * D.reach); }
    ok(o2 < 0.07, `${k}: มือซ้ายอยู่บนอาวุธ (ห่างสุด ${o2.toFixed(3)} ม. ที่ ${t2.toFixed(2)})`); ok(low > -0.01, `${k}: ปลายดาบไม่จมพื้น (ต่ำสุด ${low.toFixed(3)} ม.)`);
    ok(D.hits.length === 16 && D.hits.every(([t], i, l) => !i || t > l[i - 1][0]), `${k}: ครบ 16 จังหวะเรียงตามเวลา`);
  } else ok(!B.spear2, `${k}: ท่ามือเดียวไม่มีอาวุธชิ้นที่สอง`);
  ok(off < 0.07, `${k}: มือขวาอยู่บนอาวุธ (ห่างสุด ${off.toFixed(3)} ม. ที่ ${ot.toFixed(2)})`);
}
process.exit(bad ? 1 : 0);
