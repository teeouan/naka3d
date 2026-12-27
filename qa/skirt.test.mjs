// วัดผิวขาที่โผล่พ้นกระโปรงของโมเดล ก่อนและหลังลอกน้ำหนัก: node qa/skirt.test.mjs
// วิธี: จุดผิวขาที่ท่าตั้งต้นมีกระโปรงคลุมอยู่ด้านนอก ถ้าในท่าจริงล้ำออกนอกจุดกระโปรงคู่เดิมเกิน 5 มม. = ทะลุ
import fs from 'fs';
import { Kit } from '../src/engine/kit.js';
import { Animator } from '../src/engine/anim.js';
import { bake } from '../src/engine/pose.js';
import { SETS } from '../src/show/sets.js';
import { snugSkirt } from '../src/show/skirt.js';
const load = (n) => { const b = fs.readFileSync('web/assets/' + n + '.kit'); return new Kit(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const M = load('sup_m'), F = load('sup_f'); F.borrow(M); let bad = 0;
const skin = (g, P, i, src, w0) => { const o = [0, 0, 0]; for (let c = 0; c < 4; c++) { const w = g.we[i * 4 + c]; if (!w) continue; const q = g.jo[i * 4 + c] * 16; for (let r = 0; r < 3; r++) o[r] += w * (P[q + r] * src[i * 3] + P[q + 4 + r] * src[i * 3 + 1] + P[q + 8 + r] * src[i * 3 + 2] + P[q + 12 + r] * w0); } return o; };
for (const [k, D] of Object.entries(SETS)) {
  const h = D.who.hero, K = h === 'rrang' ? F : M, out = [];
  for (const fix of [0, 1]) {
    const m = K.build([K.j.who[h], 'x.' + h], {}), nb = K.part(K.j.who[h]).n, g = m.geo, n = g.pos.length / 3; if (fix) snugSkirt(m, nb);
    const pairs = []; for (let i = 0; i < nb; i += 2) { const p = [0, 1, 2].map((c) => g.pos[i * 3 + c]), N = [0, 1, 2].map((c) => g.nrm[i * 3 + c]); if (p[1] < 0.5 || p[1] > 0.92 || Math.abs(p[0]) > 0.34) continue; let best = 0.09, at = -1; for (let j = nb; j < n; j++) { const d = [0, 1, 2].map((c) => g.pos[j * 3 + c] - p[c]), l = Math.hypot(...d); if (l < best && d[0] * N[0] + d[1] * N[1] + d[2] * N[2] > l * 0.7) { best = l; at = j; } } if (at >= 0) pairs.push([i, at]); }
    const B = bake(m, D.K.KEYS, D.K.OPT), A = new Animator(m, { ...m.clips, c: B.clip }); A.play('c', { loop: false }); let sum = 0, cnt = 0, top = 0, tt = 0;
    for (let f = 0; f < B.frames; f += 10) { A.cur.t = f / 120; A.cur.done = false; A.update(0); let c = 0; for (const [i, j] of pairs) { const a = skin(g, A.pal, i, g.pos, 1), b = skin(g, A.pal, j, g.pos, 1), N = skin(g, A.pal, i, g.nrm, 0); if ((b[0] - a[0]) * N[0] + (b[1] - a[1]) * N[1] + (b[2] - a[2]) * N[2] < -0.005) c++; } const r = pairs.length ? c / pairs.length : 0; sum += r; cnt++; if (r > top) { top = r; tt = f / 120; } }
    out.push([sum / cnt, top, tt, pairs.length]);
  }
  const [a, b] = out, ok = b[0] < 0.03 && b[1] < 0.15; if (!ok) bad++;
  console.log(`${ok ? 'ok   ' : 'FAIL '}${k}: ขาทะลุกระโปรงเฉลี่ย ${(a[0] * 100).toFixed(1)}% → ${(b[0] * 100).toFixed(1)}% · หนักสุด ${(a[1] * 100).toFixed(0)}% → ${(b[1] * 100).toFixed(0)}% ที่ ${b[2].toFixed(2)} (${b[3]} จุด)`);
}
process.exit(bad ? 1 : 0);
