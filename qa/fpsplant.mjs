// วัดว่าบอทเล่นตามเป้าหมายแค่ไหน: อัตราวางระเบิด คนถือตายที่ไหน รอบจบยังไง   node qa/fpsplant.mjs [เกม] [ฝีมือ] [seed]
import fs from 'fs';
import { World } from '../src/engine/world.js';
import { loadLibrary } from '../src/game/library.js';
import { dockScene } from '../src/fps/dock.js';
import { Match } from '../src/fps/match.js';
import { Particles } from '../src/engine/fx.js';
import { cleanRules, SKILL } from '../src/fps/data.js';
import { rng } from '../src/engine/math.js';
const N = +process.argv[2] || 6, skill = +(process.argv[3] ?? 1); Math.random = rng(+process.argv[4] || 1); if (process.env.HOLD) SKILL[skill].hold = +process.env.HOLD; // ลองค่าปรับสมดุลโดยไม่แก้ไฟล์
const read = async (f) => { const b = fs.readFileSync(`web/assets/${f.includes('.') ? f : f + '.glb'}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const W = new World(), { guns } = await loadLibrary(W, null, read), J = JSON.stringify(dockScene()), D = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
let rounds = 0, plants = 0, ct = 0, live = 0, first = 0, fn = 0, near = 0, drops = 0, sweep = 0, boom = 0, def = 0; const why = {}, left = [], pt = [], score = [];
for (let g = 0; g < N; g++) {
  W.load(JSON.parse(J)); W.rules = cleanRules({ mode: 'bomb', team: 5, win: 7 }); const G = new Match({ world: W, guns, fx: new Particles(), sound: {} }); G.begin(); G.start({ side: g % 2, skill, watch: true });
  const over = G.over, kill = G.kill, loose = G.loose; let ph = '', t0 = 0, shot = 0, n = 0, best = 99;
  G.over = function (s, w, p) { if (this.phase !== 'over') { rounds++; ct += s === 0; why[w] = (why[w] || 0) + 1; live += this.t - t0; near += best < 8; left.push(this.live(s).length); if (/ระเบิดทำงาน/.test(w)) boom++; if (/กู้/.test(w)) def++; } over.call(this, s, w, p); };
  G.kill = function (v, ...x) { if (!shot) { shot = 1; first += this.t - t0; fn++; } kill.call(this, v, ...x); };
  G.loose = function (a, ...x) { if (this.phase === 'live') drops++; loose.call(this, a, ...x); };
  while (G.phase !== 'end' && n++ < 60 * 60 * 40) { G.update(1 / 60, { x: 0, y: 0, hit: {} }); if (G.phase === 'live' && ph !== 'live') { t0 = G.t; shot = 0; best = 99; } if (G.phase === 'live') { const c = G.live(1).find((a) => a.bomb); if (c) best = Math.min(best, D(c.ch.p, G.sites[G.plan.site].c)); } if (G.phase === 'planted' && ph !== 'planted') { plants++; pt.push(G.t - t0); } ph = G.phase; }
  score.push(G.score.join(':')); sweep += Math.min(...G.score) <= 2; G.end();
}
pt.sort((a, b) => a - b);
console.log(`ฝีมือ ${skill} · ${N} เกม ${rounds} รอบ · วาง ${(100 * plants / rounds).toFixed(0)}% (กลาง ${pt[pt.length >> 1]?.toFixed(0) ?? '-'} วิ) ระเบิดทำงาน ${boom} กู้ ${def} · หน่วยชนะ ${(100 * ct / rounds).toFixed(0)}% · รอบยาว ${(live / rounds).toFixed(0)} วิ ตายคนแรก ${(first / fn).toFixed(0)} วิ · คนถือถึงจุด ${(100 * near / rounds).toFixed(0)}% ทำหล่น ${drops} · ผู้รอด ${(left.reduce((a, b) => a + b, 0) / left.length).toFixed(1)} · เกมขาด ${sweep}/${N} ${score.join(' ')}`); console.log('  ', JSON.stringify(why));
