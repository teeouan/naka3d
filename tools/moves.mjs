// อบท่าต่อสู้จากคอมโบใน src/show → web/assets/moves.bin   node tools/moves.mjs [--force]
// ตัดช่วงตาม src/moves/arts.js, ย่อระยะพุ่งให้อยู่กับที่, จัดจังหวะโดนให้ตรงกับเซิร์ฟเวอร์, และเก็บแนวอาวุธไว้ที่ช่องมือขวา
import fs from 'fs'; import crypto from 'crypto';
import { Kit } from '../src/engine/kit.js';
import { Animator } from '../src/engine/anim.js';
import { bake, qBasis } from '../src/engine/pose.js';
import { cross, norm, mad, dot, qMul, qConj, qRot, qNorm, sub } from '../src/engine/math.js';
import { SETS } from '../src/show/sets.js';
import { ARTS, HIT, GRIP, clipsOf, runsOf } from '../src/moves/arts.js';
import * as FS from '../src/moves/forms/sword.js';
import * as FA from '../src/moves/forms/axe.js';
import * as FH from '../src/moves/forms/hammer.js';
import * as FP from '../src/moves/forms/spear.js';
import * as FB from '../src/moves/forms/bow.js';
import * as FAS from '../src/moves/forms/axesh.js';
import * as FHS from '../src/moves/forms/hamsh.js';
import * as FSS from '../src/moves/forms/swordsh.js';
import * as FF from '../src/moves/forms/fist.js';
/** ท่ารายสกิลที่ร่างแยก: อาวุธ → { FORMS, OPT } */
export const FORM = { sword: FS, axe: FA, hammer: FH, spear: FP, bow: FB, axesh: FAS, hamsh: FHS, swordsh: FSS, fist: FF };
const OUT = 'web/assets/moves.bin', DUR = 0.7, FPS = 40, src = ['src/engine/pose.js', 'src/moves/arts.js', 'tools/moves.mjs', ...['moves', 'sword', 'sword2', 'bow', 'bow2', 'axe', 'axe2', 'hammer', 'hammer2'].map((k) => `src/show/${k}.js`), ...fs.readdirSync('src/moves/forms').sort().map((k) => 'src/moves/forms/' + k), 'web/assets/sup_m.kit', 'web/assets/sup_f.kit'];
/** ลายนิ้วมือของต้นฉบับ ใช้ดูว่าไฟล์ที่อบไว้เก่าหรือยัง */
export const stamp = () => { const h = crypto.createHash('sha1'); for (const f of src) h.update(fs.readFileSync(f)); return h.digest('hex').slice(0, 12); };
export const read = (f = OUT) => { const b = fs.readFileSync(f), n = b.readUInt32LE(4); return JSON.parse(b.subarray(8, 8 + n).toString()); };
/** บีบแบบไม่เสียค่า: เก็บส่วนต่างของส่วนต่างทีละแกน แล้วแยกไบต์ล่างกับบน gzip จึงเล็กลงราว 40% */
function squeeze(head, V) { const r = Buffer.alloc(V.length * 2); let k = 0; for (const [at, n, d] of runsOf(head)) for (let e = 0; e < d; e++) for (let i = 0, p = 0, q = 0; i < n; i++) { const v = V[at + i * d + e], x = (v - (i > 1 ? 2 * p - q : p)) << 16 >> 16, z = ((x << 1) ^ (x >> 15)) & 65535; r[k] = z & 255; r[k++ + V.length] = z >> 8; q = p; p = v; } if (k !== V.length) throw new Error('บีบท่าไม่ครบ'); return r; }
const load = (n) => { const b = fs.readFileSync('web/assets/' + n + '.kit'); return new Kit(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
function main() {
  const v = stamp(); if (!process.argv.includes('--force') && fs.existsSync(OUT) && read().v === v) { console.log('ท่าอาวุธเป็นรุ่นล่าสุดแล้ว', v); return; }
  const M = load('sup_m'), F = load('sup_f'); F.borrow(M);
  const vals = [], head = { v, m: {}, f: {} }; let at = 0;
  const put = (a) => { const o = at; vals.push(a); at += a.length; return o; };
  for (const [sex, K, who] of [['m', M, 'rduel'], ['f', F, 'rrang']]) {
    const m = K.build([K.j.who[who], 'x.' + who], {}), cache = new Map();
    // คอมโบเดินหน้าไปทาง +x ตัวละครในเกมหันหน้า +z
    const get = (s, k) => { const id = s + k.toFixed(3); if (!cache.has(id)) { const D = SETS[s].K, B = bake(m, D.KEYS.map((q) => ({ ...q, ...(q.x !== undefined ? { x: 0, z: q.x * k } : {}), ...(q.yaw !== undefined ? { yaw: q.yaw - 90 } : {}) })), { ...D.OPT, fly: [] }); cache.set(id, { B, A: new Animator(m, { ...m.clips, c: B.clip }) }); } return cache.get(id); };
    for (const w in ARTS) for (const [name, d] of clipsOf(w)) {
      const fm = d.form && FORM[w].FORMS[name.split('.')[1]]; if (d.form && !fm) throw new Error('ไม่มีท่า ' + name); const hold = fm ? d.hold && [name, 0] : d.hold, idle = d.idle, [s, a, hit, b, h = HIT] = fm ? [name, 0, fm.hit, fm.end, d.h] : hold ? [hold[0], hold[1], hold[1], hold[1]] : idle ? [idle[0], idle[1], idle[1], idle[2]] : d;
      const xs = fm ? [{ t: 0, x: 0 }] : SETS[s].K.KEYS.filter((q) => q.x !== undefined), X = (t) => { let p = xs[0]; for (const q of xs) { if (q.t >= t) return p.t === q.t ? q.x : p.x + (q.x - p.x) * (t - p.t) / (q.t - p.t); p = q; } return p.x; };
      const far = Math.abs(X(b) - X(a)), k = h !== HIT ? 0.05 : Math.min(0.35, 0.4 / Math.max(far, 0.01)), { B, A } = fm ? (() => { const B = bake(m, fm.keys, { ...FORM[w].OPT, ...fm.opt }); return { B, A: new Animator(m, { ...m.clips, c: B.clip }) }; })() : get(s, k), T = [], S = [];
      if (hold) { T.push(0); S.push(a); } else if (idle) { const n = 24; for (let i = 0; i <= n; i++) { T.push(i / n * 2.6); S.push(a + (b - a) * (0.5 - 0.5 * Math.cos(i / n * Math.PI * 2))); } } else for (const [t0, t1, u0, u1] of d.loop ? [[0, b, 0, 1]] : [[a, hit, 0, h], [hit, b, h, 1]]) { const n = Math.max(3, Math.round((t1 - t0) * FPS)); for (let i = T.length ? 1 : 0; i <= n; i++) { T.push((u0 + (u1 - u0) * i / n) * (d.dur || DUR)); S.push(t0 + (t1 - t0) * i / n); } }
      if (!hold && !idle) {
        const N = m.skin.names, iR = N.get('hand_r'); A.play('c', { loop: false });
        const at = (t) => { A.cur.t = t; A.cur.done = false; A.update(0); const W = A.world, i = iR * 16, c = (q) => norm([W[i + q * 4], W[i + q * 4 + 1], W[i + q * 4 + 2]]); return [c(0), c(1), B.spear(t).dir]; }, wide = (p, q) => Math.min(...p.map((v, i) => dot(v, q[i])));
        for (let i = 0; i + 1 < S.length;) { if (S[i + 1] - S[i] > 1 / 200 && wide(at(S[i]), at(S[i + 1])) < 0.82) { S.splice(i + 1, 0, (S[i] + S[i + 1]) / 2); T.splice(i + 1, 0, (T[i] + T[i + 1]) / 2); } else i++; }
      }
      const ch = new Map(), dr = [], tr = [], z0 = fm ? 0 : B.hip(a)[2], J = m.skin.joints, iS = m.skin.names.get('handslot.r'), iH = J[iS].parent, g0 = qConj(J[0].r);
      A.play('c', { loop: false });
      S.forEach((t, i) => {
        A.cur.t = t; A.cur.done = false; A.update(0);
        for (let j = 0; j < J.length; j++) { if (/^cape/.test(J[j].name) || j === 0) continue; if (!ch.has(j)) ch.set(j, []); ch.get(j).push([A.r[j * 4], A.r[j * 4 + 1], A.r[j * 4 + 2], A.r[j * 4 + 3]]); }
        const p = m.skin.names.get('pelvis'), hip = [A.t[p * 3], A.t[p * 3 + 1], A.t[p * 3 + 2]], back = qRot(g0, [0, 0, z0]); if (!ch.has('hip')) ch.set('hip', []); ch.get('hip').push(sub(hip, back));
        // แนวอาวุธเทียบกับมือขวา: +y ตามด้าม +z คม (ธนู = ทิศลูก)
        const Q = B.spear(t), W = A.world, col = (c) => norm([W[iH * 16 + c * 4], W[iH * 16 + c * 4 + 1], W[iH * 16 + c * 4 + 2]]), hq = qBasis(col(0), col(1), col(2)), y = Q.dir, z = norm(mad(Q.z, y, -dot(Q.z, y))), q = qNorm(qMul(qConj(hq), qBasis(cross(y, z), y, z))), at0 = mad(Q.p, y, GRIP[w]), hp = [W[iH * 16 + 12], W[iH * 16 + 13], W[iH * 16 + 14]];
        // โล่หันออกจากอกตามตำแหน่งมือซ้าย ตั้งตรงเสมอ ไม่บิดตามข้อมือ
        if (/^(sword|axesh|hamsh)/.test(w)) { const iL = m.skin.names.get('handslot.l'), h = J[iL].parent, cl = (c) => norm([W[h * 16 + c * 4], W[h * 16 + c * 4 + 1], W[h * 16 + c * 4 + 2]]), b = A.bone('spine_03'), d = [W[h * 16 + 12] - b[0], W[h * 16 + 13] - b[1], W[h * 16 + 14] - b[2]], az = Math.min(1.15, Math.max(-0.2, Math.atan2(d[0], Math.max(0.12, d[2])) * 0.8)), el = Math.min(0.35, Math.max(-0.1, d[1] * 0.6)), f = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], u = norm(mad([0, 1, 0], f, -f[1])); ch.get(iL)[i] = qNorm(qMul(qConj(qBasis(cl(0), cl(1), cl(2))), qBasis(cross(u, f), u, f))); }
        ch.get(iS)[i] = q; if (!ch.has('slot')) ch.set('slot', []); ch.get('slot').push(qRot(qConj(hq), sub(at0, hp))); dr.push(Q.dr); tr.push([Q.p[0], Q.p[1], Q.p[2] - z0, ...y]);
      });
      const L = []; for (const [j, l] of ch) {
        const n = l[0].length; if (n === 4) for (let i = 1; i < l.length; i++) if (l[i].reduce((q, c, e) => q + c * l[i - 1][e], 0) < 0) l[i] = l[i].map((c) => -c);
        const flat = l.every((q) => q.every((c, e) => Math.abs(c - l[0][e]) < 0.0004)), o = put(Int16Array.from((flat ? [l[0]] : l).flat(), (c) => Math.round(c * (n === 4 ? 32767 : 8000)))); L.push([typeof j === 'number' ? J[j].name : j === 'hip' ? 'pelvis' : 'handslot.r', n === 4 ? 'r' : 't', flat ? 1 : l.length, o]);
      }
      const tk = hold ? 0 : put(Int16Array.from(tr.flat(), (c) => Math.round(c * 4000)));
      head[sex][name] = { dur: hold ? 1 : T.at(-1), t: T.map((t) => Math.round(t * 1e4) / 1e4), ch: L, ...(hold ? {} : { w: tk }), ...(w === 'bow' ? { dr: dr.map((c) => Math.round(c * 100) / 100) } : {}) };
    }
  }
  head.pk = 2; let js = Buffer.from(JSON.stringify(head)); if (js.length % 2) js = Buffer.concat([js, Buffer.from(' ')]);
  const raw = new Int16Array(at); let o = 0; for (const a of vals) { raw.set(a, o); o += a.length; } const body = squeeze(head, raw);
  const h = Buffer.alloc(8); h.write('NKMV', 0, 'latin1'); h.writeUInt32LE(js.length, 4); fs.writeFileSync(OUT, Buffer.concat([h, js, body]));
  console.log('อบท่าอาวุธ', Object.keys(head.m).length, 'ท่า x 2 ร่าง', (fs.statSync(OUT).size / 1024) | 0, 'KB', v);
}
if (process.argv[1]?.endsWith('moves.mjs')) main();
